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
