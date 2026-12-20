import assert from 'node:assert/strict';
import test from 'node:test';
import * as XLSX from 'xlsx';
import {createInitialDatabase} from '../src/data/defaults';
import {
  buildImportCommitResult,
  normalizePhoneString,
  parseSpreadsheetBufferForPreview,
  sanitizeSpreadsheetCell,
} from '../src/utils/excelHelper';
import {
  getFinancialSummary,
  parseOptionalBudget,
  parsePositiveAmount,
  validatePaymentInput,
} from '../src/utils/finance';
import {
  filterRecords,
  matchesSearchQuery,
  sortRecords,
} from '../src/utils/storageAndFilters';
import {
  formatPersianDate,
  formatPersianDateTime,
  setActiveNumeralSystem,
} from '../src/utils/dateAndFormat';
import {
  buildDeliveryCorrectionEvent,
  buildDeliveryEvent,
} from '../src/utils/delivery';
import {
  addCalendarDays,
  diffCalendarDays,
  getJalaliMonthLength,
  gregorianToJalali,
  isLeapJalaliYear,
  jalaliDateToIso,
  jalaliToGregorian,
  parseJalaliInputToIso,
} from '../src/utils/jalali';
import {
  createReminderFromDays,
  evaluateReminder,
  isRecordReminderOverdue,
  parseReminderDays,
} from '../src/utils/reminder';
import {
  ROLE_PERMISSIONS,
  compareDatabaseSnapshots,
  validateAndNormalizeDatabase,
} from '../src/utils/validation';

test('finance: parses Persian/Arabic/English digits and rejects invalid amounts', () => {
  const persian = parsePositiveAmount('۲,۵۰۰,۰۰۰', 'toman');
  assert.equal(persian.ok, true);
  assert.equal(persian.amountToman, 2500000);
  assert.equal(persian.roundedFromRial, false);

  const arabic = parsePositiveAmount('١٢٣٤٥', 'toman');
  assert.equal(arabic.ok, true);
  assert.equal(arabic.amountToman, 12345);

  const rialExact = parsePositiveAmount('25000000', 'rial');
  assert.equal(rialExact.ok, true);
  assert.equal(rialExact.amountToman, 2500000);
  assert.equal(rialExact.roundedFromRial, false);

  const rialRounded = parsePositiveAmount('255', 'rial');
  assert.equal(rialRounded.ok, true);
  assert.equal(rialRounded.amountToman, 26);
  assert.equal(rialRounded.roundedFromRial, true);

  // Must reject negative, zero, NaN, empty, non-numeric
  assert.equal(parsePositiveAmount('-500000', 'toman').ok, false);
  assert.equal(parsePositiveAmount('−۵۰۰۰۰۰', 'toman').ok, false);
  assert.equal(parsePositiveAmount('0', 'toman').ok, false);
  assert.equal(parsePositiveAmount('abc', 'toman').ok, false);
  assert.equal(parsePositiveAmount('', 'toman').ok, false);
  assert.equal(parsePositiveAmount('99999999999999999', 'toman').ok, false);
});

test('finance: validates optional budget and payment input', () => {
  const emptyBudget = parseOptionalBudget('');
  assert.equal(emptyBudget.ok, true);
  assert.equal(emptyBudget.value, undefined);

  const validBudget = parseOptionalBudget('۵,۰۰۰,۰۰۰');
  assert.equal(validBudget.ok, true);
  assert.equal(validBudget.value, 5000000);

  const negativeBudget = parseOptionalBudget('-100');
  assert.equal(negativeBudget.ok, false);

  const badDate = validatePaymentInput({
    amount: '100000',
    unit: 'toman',
    date: '2026-99-99',
    paidTo: 'ارزیاب ۱',
    description: 'حق‌الزحمه',
  });
  assert.equal(badDate.ok, false);

  const emptyRecipient = validatePaymentInput({
    amount: '100000',
    unit: 'toman',
    date: '2026-05-10',
    paidTo: '   ',
    description: 'حق‌الزحمه',
  });
  assert.equal(emptyRecipient.ok, false);

  const okPay = validatePaymentInput({
    amount: '۱,۲۰۰,۰۰۰',
    unit: 'toman',
    date: '2026-05-10',
    paidTo: 'ارزیاب ۱',
    description: 'قسط اول',
  });
  assert.equal(okPay.ok, true);
  assert.equal(okPay.amountToman, 1200000);
});

test('finance: computes budget remaining, overpaid, and mismatch warnings accurately', () => {
  const db = createInitialDatabase();
  const base = db.records[0];

  // Unpaid status with positive payment -> mismatch warning
  const mismatch1 = getFinancialSummary(
    {
      ...base,
      financialStatusId: 'fin_unpaid',
      approvedBudget: 5000000,
      payments: [
        {
          id: 'p1',
          amount: 1000000,
          date: '2026-01-01',
          paidTo: 'پژوهشگر',
          description: 'پیش‌پرداخت',
          createdAt: '2026-01-01T00:00:00.000Z',
        },
      ],
    },
    db.financeOptions,
  );
  assert.equal(mismatch1.totalPaid, 1000000);
  assert.equal(mismatch1.remainingAmount, 4000000);
  assert.equal(mismatch1.overpaidAmount, 0);
  assert.ok(mismatch1.statusMismatchWarning);

  // Settled status with zero payment -> mismatch warning
  const mismatch2 = getFinancialSummary(
    {
      ...base,
      financialStatusId: 'fin_settled',
      approvedBudget: 2000000,
      payments: [],
    },
    db.financeOptions,
  );
  assert.equal(mismatch2.totalPaid, 0);
  assert.equal(mismatch2.remainingAmount, 2000000);
  assert.ok(mismatch2.statusMismatchWarning);

  // Overpaid calculation
  const overpaid = getFinancialSummary(
    {
      ...base,
      financialStatusId: 'fin_settled',
      approvedBudget: 1000000,
      payments: [
        {
          id: 'p2',
          amount: 1500000,
          date: '2026-01-01',
          paidTo: 'پژوهشگر',
          description: 'تسویه',
          createdAt: '2026-01-01T00:00:00.000Z',
        },
      ],
    },
    db.financeOptions,
  );
  assert.equal(overpaid.remainingAmount, 0);
  assert.equal(overpaid.overpaidAmount, 500000);
});

test('validation: normalizes malformed records, strips prototype keys, clamps settings, anchors fullName', () => {
  const initial = createInitialDatabase();
  const payload = JSON.parse(`{
    "version": 2,
    "records": [
      {
        "id": "dup_1",
        "fullName": "پژوهشگر الف",
        "title": "عنوان تست",
        "customFields": {"safeKey": "ok", "__proto__": "evil", "constructor": "bad"},
        "payments": [
          {"id": "pay1", "amount": -500, "date": "2026-01-01", "paidTo": "الف"},
          {"id": "pay2", "amount": 250000, "date": "2026-01-02", "paidTo": "ب"}
        ]
      },
      {
        "id": "dup_1",
        "fullName": "پژوهشگر ب",
        "title": "عنوان دوم"
      },
      "not-an-object"
    ],
    "columns": [
      {"id": "c_phone", "key": "phone", "label": "تلفن", "isCore": true, "visible": true},
      {"id": "c_name", "key": "fullName", "label": "نام", "isCore": true, "visible": false}
    ],
    "settings": {
      "fontSizePx": 99,
      "delayThresholdDays": -5,
      "themeMode": "dark"
    }
  }`);

  const {db, warnings} = validateAndNormalizeDatabase(payload);
  assert.equal(db.records.length, 2);
  assert.notEqual(db.records[0].id, db.records[1].id);
  assert.equal(db.records[0].payments.length, 1); // negative payment rejected
  assert.equal(db.records[0].payments[0].amount, 250000);
  assert.equal(Object.prototype.hasOwnProperty.call(db.records[0].customFields, 'constructor'), false);
  assert.equal(db.records[0].customFields.safeKey, 'ok');
  assert.equal(db.columns[0].key, 'fullName');
  assert.equal(db.columns[0].visible, true);
  assert.ok(db.settings);
  assert.equal(db.settings.fontSizePx, 20); // clamped
  assert.equal(db.settings.delayThresholdDays, 1); // clamped
  assert.equal(db.settings.themeMode, 'dark');
  assert.ok(warnings.length >= 2);

  // Compare snapshots detects record loss
  const comparison = compareDatabaseSnapshots(initial, db);
  assert.equal(comparison.isLossless, false);
  assert.ok(comparison.warnings.length > 0);
});

test('excel: neutralizes formula injection and preserves/restores phone leading zeros', () => {
  assert.equal(sanitizeSpreadsheetCell('=CMD|"/C calc"!A0'), `'=CMD|"/C calc"!A0`);
  assert.equal(sanitizeSpreadsheetCell('+1+1'), `'+1+1`);
  assert.equal(sanitizeSpreadsheetCell('-100'), `'-100`);
  assert.equal(sanitizeSpreadsheetCell('@SUM(A1:A2)'), `'@SUM(A1:A2)`);
  assert.equal(sanitizeSpreadsheetCell('سلام'), 'سلام');
  assert.equal(sanitizeSpreadsheetCell(1500), 1500);

  assert.equal(normalizePhoneString('9123456789').phone, '09123456789');
  assert.equal(normalizePhoneString('989123456789').phone, '09123456789');
  assert.equal(normalizePhoneString('۰۹۱۲۳۴۵۶۷۸۹').phone, '09123456789');
});

test('excel: preview keeps exact statuses/custom headers separate, detects duplicates & errors', () => {
  const db = createInitialDatabase();
  const existing = db.records[0];

  const rows = [
    {
      'نام و نام خانوادگی': 'سارا محمدی',
      'شماره تماس': 9121112233,
      'عنوان پژوهش': 'پژوهش یک',
      'وضعیت مؤسسه': 'ارزیابی ویژه 1',
      'نام نشریه': 'فصلنامه الف',
    },
    {
      'نام و نام خانوادگی': 'رضا کریمی',
      'شماره تماس': '09129998877',
      'عنوان پژوهش': 'پژوهش دو',
      'وضعیت مؤسسه': 'ارزیابی ویژه 2',
      'نام نشریه': 'فصلنامه ب',
    },
    {
      'نام و نام خانوادگی': existing.fullName,
      'شماره تماس': existing.phone,
      'عنوان پژوهش': existing.title,
      'وضعیت مؤسسه': '',
      'نام نشریه': 'تکراری',
    },
    {
      'نام و نام خانوادگی': '',
      'شماره تماس': '09120000000',
      'عنوان پژوهش': 'بدون نام',
      'وضعیت مؤسسه': '',
      'نام نشریه': 'خطا',
    },
  ];

  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(rows);
  XLSX.utils.book_append_sheet(wb, ws, 'Sheet1');
  const buf = XLSX.write(wb, {type: 'array', bookType: 'xlsx'}) as ArrayBuffer;

  const preview = parseSpreadsheetBufferForPreview(buf, 'test.xlsx', db);
  assert.equal(preview.totalRows, 4);
  assert.equal(preview.validRows.length, 3);
  assert.equal(preview.errorRows.length, 1);

  // "نام نشریه" MUST become a custom column, NOT overwrite fullName!
  assert.equal(preview.addedColumns.length, 1);
  assert.equal(preview.addedColumns[0].label, 'نام نشریه');
  assert.equal(preview.validRows[0].record.fullName, 'سارا محمدی');
  assert.equal(preview.validRows[0].record.phone, '09121112233');

  // "ارزیابی ویژه 1" and "ارزیابی ویژه 2" MUST stay distinct options!
  assert.equal(preview.addedInstitutionOptions.length, 2);
  assert.notEqual(
    preview.validRows[0].record.institutionStatusId,
    preview.validRows[1].record.institutionStatusId,
  );

  // Duplicate against existing DB record flagged
  assert.equal(preview.validRows[2].isDuplicate, true);

  // Skip duplicates mode keeps existing DB safe and skips duplicate row
  const skipDelta = buildImportCommitResult(preview, db, {includeDuplicates: false});
  assert.equal(skipDelta.recordsToAdd.length, 2);

  const includeDelta = buildImportCommitResult(preview, db, {includeDuplicates: true});
  assert.equal(includeDelta.recordsToAdd.length, 3);
});

test('search, filter, and sort handle Persian/Arabic normalization and digits', () => {
  const db = createInitialDatabase();
  const sample = {
    ...db.records[0],
    fullName: 'مهدی کریمی',
    phone: '09123456789',
    title: 'بررسی يادگيری ماشين',
  };

  assert.equal(matchesSearchQuery(sample, 'یادگیری ماشین'), true);
  assert.equal(matchesSearchQuery(sample, '۰۹۱۲۳۴۵'), true);
  assert.equal(matchesSearchQuery(sample, 'غيرمرتبط'), false);

  const delayedOnly = filterRecords(
    db.records,
    'delayed',
    '',
    db.institutionOptions,
    db.researcherOptions,
    db.financeOptions,
    10,
  );
  assert.ok(Array.isArray(delayedOnly));

  const sorted = sortRecords(
    db.records,
    {columnKey: 'fullName', direction: 'asc'},
    db.columns,
    db.institutionOptions,
    db.researcherOptions,
    db.financeOptions,
  );
  assert.equal(sorted.length, db.records.length);
});

test('rbac: permission matrix enforces least privilege across roles', () => {
  assert.equal(ROLE_PERMISSIONS.super_admin.canManageSettingsAndUsers, true);
  assert.equal(ROLE_PERMISSIONS.manager.canManageSettingsAndUsers, false);
  assert.equal(ROLE_PERMISSIONS.manager.canDeletePayments, true);
  assert.equal(ROLE_PERMISSIONS.specialist.canDeleteRecord, false);
  assert.equal(ROLE_PERMISSIONS.specialist.canDeletePayments, false);
  assert.equal(ROLE_PERMISSIONS.specialist.canManagePayments, true);
  assert.equal(ROLE_PERMISSIONS.viewer.canViewRecords, true);
  assert.equal(ROLE_PERMISSIONS.viewer.canEditRecord, false);
  assert.equal(ROLE_PERMISSIONS.viewer.canCreateRecord, false);
});

test('jalali: exact round-trip conversion, leap years, input parsing, and zero-shift arithmetic', () => {
  // Known anchors: Nowruz 1403 = 2024-03-20, Nowruz 1404 = 2025-03-21 (1403 is leap!)
  assert.equal(isLeapJalaliYear(1403), true);
  assert.equal(getJalaliMonthLength(1403, 12), 30);
  assert.equal(isLeapJalaliYear(1404), false);
  assert.equal(getJalaliMonthLength(1404, 12), 29);

  assert.deepEqual(gregorianToJalali(2024, 3, 20), {year: 1403, month: 1, day: 1});
  assert.deepEqual(jalaliToGregorian(1403, 1, 1), {year: 2024, month: 3, day: 20});
  assert.deepEqual(gregorianToJalali(2025, 3, 20), {year: 1403, month: 12, day: 30});
  assert.deepEqual(jalaliToGregorian(1403, 12, 30), {year: 2025, month: 3, day: 20});
  assert.deepEqual(gregorianToJalali(2025, 3, 21), {year: 1404, month: 1, day: 1});

  // Invalid Esfand 30 in non-leap year 1404 must be rejected
  assert.equal(jalaliDateToIso(1404, 12, 30), null);
  assert.equal(parseJalaliInputToIso('۱۴۰۴/۱۲/۳۰'), null);

  // Persian/Arabic/English Jalali inputs normalize to canonical YYYY-MM-DD
  assert.equal(parseJalaliInputToIso('۱۴۰۳/۰۱/۰۱'), '2024-03-20');
  assert.equal(parseJalaliInputToIso('١٤٠٤/٠١/٠١'), '2025-03-21');
  assert.equal(parseJalaliInputToIso('1405-09-29'), '2026-12-20');

  // Pure calendar arithmetic has zero timezone/DST drift
  const plus10 = addCalendarDays('2026-12-20', 10);
  assert.equal(plus10, '2026-12-30');
  assert.equal(diffCalendarDays('2026-12-20', plus10), 10);
  assert.equal(diffCalendarDays(plus10, '2026-12-20'), -10);

  // UI formatters produce Jalali dates consistently (no Gregorian 2026 leaked)
  setActiveNumeralSystem('en');
  assert.equal(formatPersianDate('2026-12-20'), '1405/09/29');
  const dtFormatted = formatPersianDateTime('2026-12-20T10:30:00');
  assert.ok(dtFormatted.includes('29 آذر 1405'));
  assert.ok(dtFormatted.includes('10:30'));
  assert.equal(dtFormatted.includes('2026'), false);
  setActiveNumeralSystem('fa');
});

test('reminder: computes due dates, overdue highlights, completed/disabled suppression, and filter', () => {
  assert.equal(parseReminderDays('۱۰').days, 10);
  assert.equal(parseReminderDays('-3').ok, false);
  assert.equal(parseReminderDays('abc').ok, false);
  assert.equal(parseReminderDays('').ok, false);

  const rem = createReminderFromDays({
    days: 10,
    startDate: '2026-12-01',
    note: 'پیگیری ارزیابی ۲',
  });
  assert.equal(rem.dueDate, '2026-12-11');
  assert.equal(rem.enabled, true);
  assert.equal(rem.completed, false);

  // Before due date -> upcoming (NOT overdue)
  const upcoming = evaluateReminder(rem, '2026-12-05');
  assert.equal(upcoming.state, 'upcoming');
  assert.equal(upcoming.isOverdue, false);
  assert.equal(upcoming.daysRemaining, 6);

  // On due date -> due_today (OVERDUE highlight triggers)
  const dueToday = evaluateReminder(rem, '2026-12-11');
  assert.equal(dueToday.state, 'due_today');
  assert.equal(dueToday.isOverdue, true);

  // After due date -> overdue
  const pastDue = evaluateReminder(rem, '2026-12-14');
  assert.equal(pastDue.state, 'overdue');
  assert.equal(pastDue.isOverdue, true);
  assert.equal(pastDue.daysOverdue, 3);

  // Completed removes overdue highlight even after due date
  const completedRem = {...rem, completed: true, completedAt: '2026-12-12T08:00:00.000Z'};
  assert.equal(evaluateReminder(completedRem, '2026-12-20').isOverdue, false);
  assert.equal(isRecordReminderOverdue({reminder: completedRem}, '2026-12-20'), false);

  // Disabled removes overdue highlight even after due date
  const disabledRem = {...rem, enabled: false};
  assert.equal(evaluateReminder(disabledRem, '2026-12-20').isOverdue, false);

  // Overdue quick filter ("delayed") matches ONLY active, incomplete overdue reminders
  const db = createInitialDatabase();
  const base = db.records[0];
  const pastRem = createReminderFromDays({days: 2, startDate: '2020-01-01'});
  const futureRem = createReminderFromDays({days: 30, startDate: '2099-01-01'});
  const records = [
    {...base, id: 'r_overdue', reminder: pastRem},
    {...base, id: 'r_completed', reminder: {...pastRem, completed: true}},
    {...base, id: 'r_disabled', reminder: {...pastRem, enabled: false}},
    {...base, id: 'r_future', reminder: futureRem},
    {...base, id: 'r_none', reminder: undefined},
  ];
  const overdueList = filterRecords(
    records,
    'delayed',
    '',
    db.institutionOptions,
    db.researcherOptions,
    db.financeOptions,
  );
  assert.deepEqual(
    overdueList.map((r) => r.id),
    ['r_overdue'],
  );
});

test('delivery: enforces explicit actual date, prevents duplicates, and keeps immutable corrections', () => {
  // Missing / invalid actual delivery date must be rejected
  assert.equal(
    buildDeliveryEvent({
      recordId: 'rec_1',
      evaluationTitle: 'ارزیابی 3',
      assigneeName: 'استاد محمدی',
      actualDeliveryDate: '',
    }).ok,
    false,
  );

  // Valid creation keeps actualDeliveryDate distinct from system recordedAt timestamp
  const first = buildDeliveryEvent({
    recordId: 'rec_1',
    evaluationTitle: 'ارزیابی 3',
    assigneeName: 'استاد محمدی',
    actualDeliveryDate: '2026-11-10',
    notes: 'دریافت از طریق ایمیل',
    sourceKind: 'institution',
  });
  assert.equal(first.ok, true);
  assert.ok(first.event);
  assert.equal(first.event.status, 'delivered');
  assert.equal(first.event.actualDeliveryDate, '2026-11-10');
  assert.notEqual(first.event.recordedAt.slice(0, 10), first.event.actualDeliveryDate);

  // Duplicate event detection (including Arabic/Persian normalization & digits)
  const dup = buildDeliveryEvent({
    recordId: 'rec_1',
    evaluationTitle: 'ارزيابی ۳',
    assigneeName: 'استاد محمدی',
    actualDeliveryDate: '2026-11-10',
    existingEvents: [first.event],
  });
  assert.equal(dup.ok, false);
  assert.equal(dup.isDuplicate, true);

  // Correction without reason note must fail
  assert.equal(
    buildDeliveryCorrectionEvent({
      originalEvent: first.event,
      newActualDeliveryDate: '2026-11-08',
      reasonNote: '   ',
    }).ok,
    false,
  );

  // Valid traceable correction creates a NEW linked event without altering original
  const origSnapshot = {...first.event};
  const corrected = buildDeliveryCorrectionEvent({
    originalEvent: first.event,
    newActualDeliveryDate: '2026-11-08',
    reasonNote: 'تاریخ واقعی طبق نامه دبیرخانه دو روز قبل‌تر بوده است',
  });
  assert.equal(corrected.ok, true);
  assert.ok(corrected.event);
  assert.equal(corrected.event.status, 'corrected');
  assert.equal(corrected.event.relatedEventId, first.event.id);
  assert.equal(corrected.event.actualDeliveryDate, '2026-11-08');
  assert.deepEqual(first.event, origSnapshot);
});

test('validation: backward-compatible migration preserves legacy records and new reminder/delivery fields', () => {
  const legacyPayload = {
    version: 1,
    records: [
      {
        id: 'legacy_1',
        fullName: 'دکتر احمدی',
        phone: '09120001122',
        title: 'پژوهش قدیمی بدون یادآور و تحویل',
      },
      {
        id: 'modern_1',
        fullName: 'دکتر رضایی',
        phone: '09123334455',
        title: 'پژوهش جدید با یادآور و تاریخچه تحویل',
        reminder: {
          enabled: true,
          days: 10,
          startDate: '2026-12-01',
          dueDate: '2026-12-11',
          completed: false,
          note: 'پیگیری داور اول',
        },
        deliveryEvents: [
          {
            id: 'del_1',
            recordId: 'modern_1',
            evaluationTitle: 'ارزیابی 3',
            assigneeName: 'استاد محمدی',
            status: 'delivered',
            actualDeliveryDate: '2026-11-10',
            recordedAt: '2026-12-20T08:00:00.000Z',
          },
        ],
      },
    ],
  };

  const {db} = validateAndNormalizeDatabase(legacyPayload);
  const legacy = db.records.find((r) => r.id === 'legacy_1');
  const modern = db.records.find((r) => r.id === 'modern_1');

  assert.ok(legacy);
  assert.equal(legacy.reminder, undefined);
  assert.equal(legacy.fullName, 'دکتر احمدی');

  assert.ok(modern);
  assert.equal(modern.reminder?.dueDate, '2026-12-11');
  assert.equal(modern.reminder?.days, 10);
  assert.equal(modern.deliveryEvents?.length, 1);
  assert.equal(modern.deliveryEvents?.[0].actualDeliveryDate, '2026-11-10');
});
