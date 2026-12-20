import * as XLSX from 'xlsx';
import {
  AppDatabase,
  ImportPreviewResult,
  ImportPreviewRow,
  ImportRowIssue,
  ResearchRecord,
  StatusOption,
  TableColumn,
} from '../types/research';
import {
  formatPersianDate,
  formatPersianDateTime,
  generateId,
  getTodayLocalIso,
  normalizePersianText,
  toAsciiDigits,
} from './dateAndFormat';
import {getFinancialSummary, getTotalPaid, parseOptionalBudget} from './finance';
import {evaluateReminder} from './reminder';
import {getOptionById} from './storageAndFilters';

export const MAX_IMPORT_FILE_BYTES = 10 * 1024 * 1024; // 10 MB
export const MAX_IMPORT_ROWS = 5000;
const DANGEROUS_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

/**
 * Neutralizes spreadsheet formula injection for exported string cells.
 */
export function sanitizeSpreadsheetCell(value: string | number | undefined): string | number {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : 0;
  }
  const str = String(value ?? '');
  if (/^[=+\-@\t\r]/.test(str)) {
    return `'${str}`;
  }
  return str;
}

function escapeCsvCell(value: string | number): string {
  const safe = String(sanitizeSpreadsheetCell(value));
  if (/[",\r\n]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export function normalizePhoneString(raw: unknown): {phone: string; warning?: string} {
  if (raw === null || raw === undefined) return {phone: ''};
  let str = toAsciiDigits(String(raw)).trim();
  if (!str) return {phone: ''};

  // Handle Excel numeric scientific notation gracefully if encountered
  if (/^\d+(\.\d+)?e\+\d+$/i.test(str)) {
    const asNum = Number(str);
    if (Number.isFinite(asNum)) {
      str = Math.round(asNum).toString();
    }
  }

  // Keep digits and optional leading + only for Iranian phones
  const digitsOnly = str.replace(/[^\d+]/g, '');
  if (!digitsOnly) {
    return {phone: str, warning: `شماره تماس «${str}» فرمت استاندارد عددی ندارد.`};
  }

  // Restore missing leading 0 when Excel parsed an Iranian mobile as a number (9123456789)
  if (/^9\d{9}$/.test(digitsOnly)) {
    return {
      phone: `0${digitsOnly}`,
      warning: `صفر ابتدای شماره «${digitsOnly}» به صورت خودکار بازیابی شد.`,
    };
  }

  if (/^989\d{9}$/.test(digitsOnly)) {
    return {
      phone: `0${digitsOnly.slice(2)}`,
      warning: `کد کشور از شماره «${digitsOnly}» به فرمت محلی تبدیل شد.`,
    };
  }

  return {phone: digitsOnly};
}

function normalizeHeaderToken(val: string): string {
  return toAsciiDigits(normalizePersianText(val)).replace(/\s+/g, '');
}

function normalizeStatusToken(val: string): string {
  return toAsciiDigits(normalizePersianText(val)).toLowerCase();
}

function splitStatusAndAssignees(raw: string): {statusText: string; assignees: string[]} {
  const parts = raw.split('|');
  const statusText = (parts[0] ?? '').trim();
  const assigneesRaw = (parts[1] ?? '').trim();
  const assignees = assigneesRaw
    ? Array.from(
        new Set(
          assigneesRaw
            .split(/[،,]/)
            .map((s) => s.trim())
            .filter(Boolean),
        ),
      )
    : [];
  return {statusText, assignees};
}

/**
 * Exact normalized match ONLY — never fuzzily merges "ارزیابی 1" with "ارزیابی 2" or "تایید" with "عدم تایید".
 */
function findOrCreateOptionExact(
  label: string,
  options: StatusOption[],
  defaultFallbackId: string,
): {optionId: string; newOption?: StatusOption} {
  const cleaned = normalizePersianText(label);
  if (!cleaned) return {optionId: defaultFallbackId};
  const targetToken = normalizeStatusToken(cleaned);

  const exact = options.find((o) => normalizeStatusToken(o.label) === targetToken);
  if (exact) return {optionId: exact.id};

  const newOpt: StatusOption = {
    id: generateId('opt'),
    label: cleaned,
    bgColor: '#E2E8F0',
    textColor: '#1E293B',
  };
  return {optionId: newOpt.id, newOption: newOpt};
}

function buildRecordExportRows(
  db: AppDatabase,
  recordsToExport: ResearchRecord[],
): {headers: string[]; rows: Array<Record<string, string | number>>} {
  const orderedCols = db.columns.filter((c) => c.visible);
  const customCols = orderedCols.filter((c) => c.isCustom);

  const rows = recordsToExport.map((rec) => {
    const finSummary = getFinancialSummary(rec, db.financeOptions);
    const instLabel = getOptionById(db.institutionOptions, rec.institutionStatusId)?.label ?? '';
    const resLabel = getOptionById(db.researcherOptions, rec.researcherStatusId)?.label ?? '';
    const finLabel = getOptionById(db.financeOptions, rec.financialStatusId)?.label ?? '';

    const rowObj: Record<string, string | number> = {
      'شناسه پرونده': sanitizeSpreadsheetCell(rec.id),
    };

    for (const col of orderedCols) {
      if (col.key === 'fullName') {
        rowObj[col.label] = sanitizeSpreadsheetCell(rec.fullName);
      } else if (col.key === 'phone') {
        // Explicit string value preserves leading 0
        rowObj[col.label] = sanitizeSpreadsheetCell(String(rec.phone ?? ''));
      } else if (col.key === 'title') {
        rowObj[col.label] = sanitizeSpreadsheetCell(rec.title);
      } else if (col.key === 'institutionStatus') {
        rowObj[col.label] = sanitizeSpreadsheetCell(instLabel);
        rowObj['مسئولان / ارزیابان (مؤسسه)'] = sanitizeSpreadsheetCell(
          rec.institutionAssignees.join('، '),
        );
      } else if (col.key === 'researcherStatus') {
        rowObj[col.label] = sanitizeSpreadsheetCell(resLabel);
        rowObj['افراد مرتبط (پژوهشگر)'] = sanitizeSpreadsheetCell(
          rec.researcherAssignees.join('، '),
        );
      } else if (col.key === 'finance') {
        rowObj[col.label] = sanitizeSpreadsheetCell(finLabel);
        rowObj['مبلغ مصوب (تومان)'] = finSummary.approvedBudget ?? '';
        rowObj['جمع پرداخت‌شده (تومان)'] = finSummary.totalPaid;
        rowObj['مانده (تومان)'] =
          finSummary.remainingAmount !== undefined ? finSummary.remainingAmount : '';
      } else if (col.key === 'notes') {
        rowObj[col.label] = sanitizeSpreadsheetCell(rec.notes);
      } else if (col.isCustom) {
        rowObj[col.label] = sanitizeSpreadsheetCell(rec.customFields[col.key] ?? '');
      }
    }

    // Reminder & timestamps in Jalali
    const remEval = evaluateReminder(rec.reminder);
    rowObj['وضعیت یادآور'] = sanitizeSpreadsheetCell(remEval.label);
    rowObj['تاریخ یادآور (شمسی)'] = rec.reminder?.dueDate
      ? formatPersianDate(rec.reminder.dueDate)
      : '—';
    rowObj['تاریخ ثبت'] = formatPersianDateTime(rec.createdAt);
    rowObj['آخرین ویرایش'] = formatPersianDateTime(rec.updatedAt ?? rec.createdAt);
    rowObj['تعداد تراکنش'] = finSummary.transactionCount;
    rowObj['تعداد سوابق'] = rec.history.length;

    // Ensure hidden custom cols are not silently dropped from complete audit view
    for (const c of customCols) {
      if (!(c.label in rowObj)) {
        rowObj[c.label] = sanitizeSpreadsheetCell(rec.customFields[c.key] ?? '');
      }
    }

    return rowObj;
  });

  const headers = rows.length > 0 ? Object.keys(rows[0]) : orderedCols.map((c) => c.label);
  return {headers, rows};
}

function buildPaymentExportRows(
  recordsToExport: ResearchRecord[],
): Array<Record<string, string | number>> {
  const rows: Array<Record<string, string | number>> = [];
  for (const rec of recordsToExport) {
    for (const pay of rec.payments) {
      rows.push({
        'شناسه پرونده': sanitizeSpreadsheetCell(rec.id),
        'نام پژوهشگر': sanitizeSpreadsheetCell(rec.fullName),
        'عنوان پژوهش': sanitizeSpreadsheetCell(rec.title),
        'شناسه تراکنش': sanitizeSpreadsheetCell(pay.id),
        'مبلغ (تومان)': pay.amount,
        'تاریخ پرداخت': formatPersianDate(pay.date),
        'تاریخ میلادی (ISO)': pay.date,
        'دریافت‌کننده وجه': sanitizeSpreadsheetCell(pay.paidTo),
        'بابت / شرح': sanitizeSpreadsheetCell(pay.description),
        'تاریخ ثبت': formatPersianDateTime(pay.createdAt),
        'آخرین ویرایش': pay.updatedAt ? formatPersianDateTime(pay.updatedAt) : '—',
      });
    }
  }
  return rows;
}

function buildDeliveryExportRows(
  recordsToExport: ResearchRecord[],
): Array<Record<string, string | number>> {
  const statusLabels = {
    assigned: 'ارجاع‌شده',
    delivered: 'تحویل‌شده',
    corrected: 'اصلاح‌شده',
  };
  const rows: Array<Record<string, string | number>> = [];
  for (const rec of recordsToExport) {
    for (const ev of rec.deliveryEvents ?? []) {
      rows.push({
        'شناسه پرونده': sanitizeSpreadsheetCell(rec.id),
        'نام پژوهشگر': sanitizeSpreadsheetCell(rec.fullName),
        'شناسه رویداد': sanitizeSpreadsheetCell(ev.id),
        'عنوان/شماره ارزیابی': sanitizeSpreadsheetCell(ev.evaluationTitle),
        'استاد / مسئول': sanitizeSpreadsheetCell(ev.assigneeName),
        'وضعیت تحویل': statusLabels[ev.status] ?? ev.status,
        'تاریخ واقعی تحویل (شمسی)': formatPersianDate(ev.actualDeliveryDate),
        'تاریخ واقعی (ISO)': ev.actualDeliveryDate,
        'زمان ثبت در سیستم (شمسی)': formatPersianDateTime(ev.recordedAt),
        'ثبت‌کننده': sanitizeSpreadsheetCell(ev.recordedBy ?? 'کاربر محلی'),
        'مرجع اصلاح': sanitizeSpreadsheetCell(ev.relatedEventId ?? '—'),
        'توضیحات': sanitizeSpreadsheetCell(ev.notes ?? ''),
      });
    }
  }
  return rows;
}

function buildHistoryExportRows(
  recordsToExport: ResearchRecord[],
): Array<Record<string, string | number>> {
  const rows: Array<Record<string, string | number>> = [];
  for (const rec of recordsToExport) {
    for (const h of rec.history) {
      rows.push({
        'شناسه پرونده': sanitizeSpreadsheetCell(rec.id),
        'نام پژوهشگر': sanitizeSpreadsheetCell(rec.fullName),
        'زمان تغییر': formatPersianDateTime(h.timestamp),
        'بخش / فیلد': sanitizeSpreadsheetCell(h.fieldLabel),
        'مقدار قبلی': sanitizeSpreadsheetCell(h.previousValue),
        'مقدار جدید': sanitizeSpreadsheetCell(h.newValue),
        'جزئیات': sanitizeSpreadsheetCell(h.detail ?? ''),
        'انجام‌دهنده': sanitizeSpreadsheetCell(h.actorName ?? 'کاربر محلی'),
      });
    }
  }
  return rows;
}

function downloadUtf8Csv(filename: string, rows: Array<Record<string, string | number>>): void {
  if (rows.length === 0) {
    throw new Error('داده‌ای برای خروجی CSV وجود ندارد.');
  }
  const headers = Object.keys(rows[0]);
  const lines = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((row) => headers.map((h) => escapeCsvCell(row[h] ?? '')).join(',')),
  ];
  // UTF-8 BOM guarantees Excel opens Persian characters correctly
  const csvContent = `\uFEFF${lines.join('\r\n')}`;
  const blob = new Blob([csvContent], {type: 'text/csv;charset=utf-8;'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function exportResearchToExcel(
  db: AppDatabase,
  recordsToExport: ResearchRecord[] = db.records,
): void {
  const workbook = XLSX.utils.book_new();
  if (!workbook.Workbook) workbook.Workbook = {};
  workbook.Workbook.Views = [{RTL: true}];

  // Sheet 1: Records
  const {headers, rows: recordRows} = buildRecordExportRows(db, recordsToExport);
  const recordsSheet = XLSX.utils.json_to_sheet(recordRows, {header: headers});
  recordsSheet['!cols'] = headers.map((h) => ({
    wch: h.includes('عنوان') || h.includes('توضیحات') ? 38 : h.includes('شناسه') ? 18 : 22,
  }));

  // Force phone column cells to text type ('s') so Excel keeps leading zeros
  const phoneCol = db.columns.find((c) => c.key === 'phone');
  if (phoneCol) {
    const phoneColIdx = headers.indexOf(phoneCol.label);
    if (phoneColIdx >= 0) {
      for (let r = 1; r <= recordRows.length; r++) {
        const addr = XLSX.utils.encode_cell({r, c: phoneColIdx});
        const cell = recordsSheet[addr];
        if (cell) {
          cell.t = 's';
          cell.z = '@';
          cell.v = String(cell.v ?? '');
        }
      }
    }
  }
  XLSX.utils.book_append_sheet(workbook, recordsSheet, 'پژوهش‌ها');

  // Sheet 2: Payments
  const paymentRows = buildPaymentExportRows(recordsToExport);
  const paymentsSheet = XLSX.utils.json_to_sheet(
    paymentRows.length > 0
      ? paymentRows
      : [{'پیام': 'هیچ تراکنش مالی ثبت نشده است'}],
  );
  paymentsSheet['!cols'] = Array.from({length: 11}, (_, i) => ({wch: i === 2 || i === 8 ? 34 : 18}));
  XLSX.utils.book_append_sheet(workbook, paymentsSheet, 'پرداخت‌ها');

  // Sheet 3: Delivery & Evaluation Audit Events
  const deliveryRows = buildDeliveryExportRows(recordsToExport);
  const deliveriesSheet = XLSX.utils.json_to_sheet(
    deliveryRows.length > 0
      ? deliveryRows
      : [{'پیام': 'هیچ رویداد تحویل ارزیابی ثبت نشده است'}],
  );
  deliveriesSheet['!cols'] = Array.from({length: 12}, (_, i) => ({
    wch: i === 3 || i === 11 ? 30 : 20,
  }));
  XLSX.utils.book_append_sheet(workbook, deliveriesSheet, 'تحویل ارزیابی‌ها');

  // Sheet 4: History
  const historyRows = buildHistoryExportRows(recordsToExport);
  const historySheet = XLSX.utils.json_to_sheet(
    historyRows.length > 0
      ? historyRows
      : [{'پیام': 'هیچ سابقه تغییری ثبت نشده است'}],
  );
  historySheet['!cols'] = Array.from({length: 8}, (_, i) => ({wch: i === 6 ? 32 : 20}));
  XLSX.utils.book_append_sheet(workbook, historySheet, 'تاریخچه تغییرات');

  const today = getTodayLocalIso();
  XLSX.writeFile(workbook, `risv-research-${today}.xlsx`);
}

export function exportSectionToCsv(
  section: 'records' | 'payments' | 'history' | 'deliveries',
  db: AppDatabase,
  recordsToExport: ResearchRecord[] = db.records,
): void {
  const today = getTodayLocalIso();
  if (section === 'records') {
    const {rows} = buildRecordExportRows(db, recordsToExport);
    downloadUtf8Csv(`risv-records-${today}.csv`, rows);
    return;
  }
  if (section === 'payments') {
    const rows = buildPaymentExportRows(recordsToExport);
    downloadUtf8Csv(`risv-payments-${today}.csv`, rows);
    return;
  }
  if (section === 'deliveries') {
    const rows = buildDeliveryExportRows(recordsToExport);
    downloadUtf8Csv(`risv-deliveries-${today}.csv`, rows);
    return;
  }
  const rows = buildHistoryExportRows(recordsToExport);
  downloadUtf8Csv(`risv-history-${today}.csv`, rows);
}

/**
 * Exact synonym matching for core columns — NEVER matches substrings like "نام نشریه" as fullName!
 */
const EXACT_CORE_SYNONYMS: Record<string, string[]> = {
  fullName: ['نام و نام خانوادگی', 'نام پژوهشگر', 'نام خانوادگی و نام', 'پژوهشگر', 'نام'],
  phone: ['شماره تماس', 'تلفن', 'شماره تلفن', 'موبایل', 'شماره موبایل', 'تلفن همراه'],
  title: ['عنوان پژوهش', 'عنوان مقاله', 'عنوان', 'موضوع پژوهش', 'موضوع'],
  institutionStatus: ['وضعیت مؤسسه', 'وضعیت موسسه'],
  institutionAssignees: ['مسئولان / ارزیابان (مؤسسه)', 'ارزیابان مؤسسه', 'اساتید مؤسسه'],
  researcherStatus: ['وضعیت پژوهشگر'],
  researcherAssignees: ['افراد مرتبط (پژوهشگر)', 'اساتید پژوهشگر'],
  finance: ['وضعیت مالی', 'مالی'],
  approvedBudget: ['مبلغ مصوب (تومان)', 'مبلغ مصوب', 'بودجه'],
  notes: ['توضیحات', 'یادداشت', 'نکات'],
};

const SKIPPED_METADATA_HEADERS = new Set([
  'شناسه پرونده',
  'جمع پرداخت‌شده (تومان)',
  'مانده (تومان)',
  'وضعیت یادآور',
  'تاریخ یادآور (شمسی)',
  'تاریخ ثبت',
  'آخرین ویرایش',
  'تعداد تراکنش',
  'تعداد سوابق',
].map(normalizeHeaderToken));

function matchCoreFieldByExactHeader(header: string): string | null {
  const norm = normalizeHeaderToken(header);
  for (const [key, synonyms] of Object.entries(EXACT_CORE_SYNONYMS)) {
    if (synonyms.some((syn) => normalizeHeaderToken(syn) === norm)) {
      return key;
    }
  }
  return null;
}

function buildDuplicateKey(fullName: string, title: string): string {
  return `${normalizeStatusToken(fullName)}||${normalizeStatusToken(title)}`;
}

function buildPhoneTitleKey(phone: string, title: string): string | null {
  const digits = toAsciiDigits(phone).replace(/\D/g, '');
  const t = normalizeStatusToken(title);
  if (digits.length < 7 || !t) return null;
  return `${digits}||${t}`;
}

export function parseSpreadsheetBufferForPreview(
  buffer: ArrayBuffer,
  fileName: string,
  currentDb: AppDatabase,
): ImportPreviewResult {
  if (buffer.byteLength > MAX_IMPORT_FILE_BYTES) {
    throw new Error('حجم فایل بیش از سقف مجاز (۱۰ مگابایت) است.');
  }

  const workbook = XLSX.read(buffer, {type: 'array', raw: false, cellDates: false});
  const sheetName = workbook.SheetNames[0];
  if (!sheetName) {
    throw new Error('فایل اکسل/CSV خالی است.');
  }
  const sheet = workbook.Sheets[sheetName];
  const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
    defval: '',
    raw: false,
  });

  if (rawRows.length === 0) {
    throw new Error('هیچ ردیف داده‌ای در فایل یافت نشد.');
  }

  if (rawRows.length > MAX_IMPORT_ROWS) {
    throw new Error(
      `تعداد ردیف‌های فایل (${rawRows.length}) بیش از سقف مجاز (${MAX_IMPORT_ROWS}) است.`,
    );
  }

  const instPool = [...currentDb.institutionOptions];
  const resPool = [...currentDb.researcherOptions];
  const addedInstitutionOptions: StatusOption[] = [];
  const addedResearcherOptions: StatusOption[] = [];
  const addedColumns: TableColumn[] = [];

  const knownColByNormLabel = new Map<string, TableColumn>();
  for (const col of currentDb.columns) {
    knownColByNormLabel.set(normalizeHeaderToken(col.label), col);
  }

  // Collect all headers across first row safely (ignoring prototype-pollution keys)
  const firstRowKeys = Object.keys(rawRows[0]).filter((k) => !DANGEROUS_KEYS.has(k));
  const headerToMeta = new Map<string, {kind: 'core' | 'custom' | 'skip'; key: string}>();

  for (const header of firstRowKeys) {
    const trimmed = header.trim();
    if (!trimmed) continue;
    const norm = normalizeHeaderToken(trimmed);
    if (SKIPPED_METADATA_HEADERS.has(norm)) {
      headerToMeta.set(header, {kind: 'skip', key: trimmed});
      continue;
    }

    const existingCol = knownColByNormLabel.get(norm);
    if (existingCol) {
      headerToMeta.set(header, {
        kind: existingCol.isCustom ? 'custom' : 'core',
        key: existingCol.key,
      });
      continue;
    }

    const exactCoreKey = matchCoreFieldByExactHeader(trimmed);
    if (exactCoreKey) {
      headerToMeta.set(header, {kind: 'core', key: exactCoreKey});
      continue;
    }

    // Create dedicated custom column — never silently merge into fullName or title!
    const newCol: TableColumn = {
      id: generateId('col'),
      key: `custom_${generateId('k')}`,
      label: trimmed,
      isCore: false,
      isCustom: true,
      dataType: 'auto',
      visible: true,
    };
    knownColByNormLabel.set(norm, newCol);
    addedColumns.push(newCol);
    headerToMeta.set(header, {kind: 'custom', key: newCol.key});
  }

  const existingNameTitleKeys = new Set<string>();
  const existingPhoneTitleKeys = new Set<string>();
  for (const rec of currentDb.records) {
    existingNameTitleKeys.add(buildDuplicateKey(rec.fullName, rec.title));
    const pt = buildPhoneTitleKey(rec.phone, rec.title);
    if (pt) existingPhoneTitleKeys.add(pt);
  }

  const seenInFileNameTitle = new Set<string>();
  const seenInFilePhoneTitle = new Set<string>();

  const validRows: ImportPreviewRow[] = [];
  const errorRows: ImportRowIssue[] = [];
  const warnings: ImportRowIssue[] = [];
  const now = new Date().toISOString();

  rawRows.forEach((rawRow, idx) => {
    const rowNumber = idx + 2; // Excel row number (header is row 1)
    let fullName = '';
    let phoneRaw: unknown = '';
    let title = '';
    let instRaw = '';
    let instAssigneesRaw = '';
    let resRaw = '';
    let resAssigneesRaw = '';
    let finRaw = '';
    let budgetRaw = '';
    let notes = '';
    const customFields: Record<string, string> = {};

    for (const [rawKey, rawVal] of Object.entries(rawRow)) {
      if (DANGEROUS_KEYS.has(rawKey)) continue;
      const meta = headerToMeta.get(rawKey);
      if (!meta || meta.kind === 'skip') continue;
      const strVal = String(rawVal ?? '').trim();

      if (meta.kind === 'custom') {
        customFields[meta.key] = strVal;
        continue;
      }

      switch (meta.key) {
        case 'fullName':
          fullName = strVal;
          break;
        case 'phone':
          phoneRaw = rawVal;
          break;
        case 'title':
          title = strVal;
          break;
        case 'institutionStatus':
          instRaw = strVal;
          break;
        case 'institutionAssignees':
          instAssigneesRaw = strVal;
          break;
        case 'researcherStatus':
          resRaw = strVal;
          break;
        case 'researcherAssignees':
          resAssigneesRaw = strVal;
          break;
        case 'finance':
          finRaw = strVal;
          break;
        case 'approvedBudget':
          budgetRaw = strVal;
          break;
        case 'notes':
          notes = strVal;
          break;
      }
    }

    // Skip completely empty spreadsheet trailing rows silently
    const hasAnyValue =
      fullName ||
      String(phoneRaw ?? '').trim() ||
      title ||
      instRaw ||
      resRaw ||
      notes ||
      Object.values(customFields).some(Boolean);
    if (!hasAnyValue) {
      return;
    }

    const rowWarnings: string[] = [];

    if (!fullName && !title) {
      errorRows.push({
        rowNumber,
        severity: 'error',
        message: 'هر دو فیلد «نام پژوهشگر» و «عنوان پژوهش» خالی هستند.',
      });
      return;
    }
    if (!fullName) {
      errorRows.push({
        rowNumber,
        severity: 'error',
        message: 'فیلد «نام پژوهشگر» خالی است.',
        rawName: title,
      });
      return;
    }

    const phoneParsed = normalizePhoneString(phoneRaw);
    if (phoneParsed.warning) {
      rowWarnings.push(phoneParsed.warning);
      warnings.push({
        rowNumber,
        severity: 'warning',
        message: phoneParsed.warning,
        rawName: fullName,
      });
    }

    let approvedBudget: number | undefined;
    if (budgetRaw) {
      const budgetRes = parseOptionalBudget(budgetRaw);
      if (!budgetRes.ok) {
        rowWarnings.push(`مبلغ مصوب نامعتبر نادیده گرفته شد (${budgetRaw}).`);
        warnings.push({
          rowNumber,
          severity: 'warning',
          message: `مبلغ مصوب «${budgetRaw}» نامعتبر بود و وارد نشد.`,
          rawName: fullName,
        });
      } else {
        approvedBudget = budgetRes.value;
      }
    }

    const instParsed = splitStatusAndAssignees(instRaw);
    const instExtraAssignees = instAssigneesRaw
      ? instAssigneesRaw.split(/[،,]/).map((s) => s.trim()).filter(Boolean)
      : [];
    const instAssignees = Array.from(new Set([...instParsed.assignees, ...instExtraAssignees]));

    const instMatch = findOrCreateOptionExact(
      instParsed.statusText,
      instPool,
      currentDb.institutionOptions[0]?.id ?? 'inst_awaiting_paper',
    );
    if (instMatch.newOption) {
      instPool.push(instMatch.newOption);
      addedInstitutionOptions.push(instMatch.newOption);
      rowWarnings.push(`وضعیت جدید مؤسسه ایجاد می‌شود: «${instMatch.newOption.label}»`);
    }

    const resParsed = splitStatusAndAssignees(resRaw);
    const resExtraAssignees = resAssigneesRaw
      ? resAssigneesRaw.split(/[،,]/).map((s) => s.trim()).filter(Boolean)
      : [];
    const resAssignees = Array.from(new Set([...resParsed.assignees, ...resExtraAssignees]));

    const resMatch = findOrCreateOptionExact(
      resParsed.statusText,
      resPool,
      currentDb.researcherOptions[0]?.id ?? 'res_delivered',
    );
    if (resMatch.newOption) {
      resPool.push(resMatch.newOption);
      addedResearcherOptions.push(resMatch.newOption);
      rowWarnings.push(`وضعیت جدید پژوهشگر ایجاد می‌شود: «${resMatch.newOption.label}»`);
    }

    // Exact finance option matching first (never conflate arbitrary text)
    let financialStatusId = currentDb.financeOptions[0]?.id ?? 'fin_unpaid';
    if (finRaw) {
      const finToken = normalizeStatusToken(finRaw);
      const exactFin = currentDb.financeOptions.find(
        (o) => normalizeStatusToken(o.label) === finToken,
      );
      if (exactFin) {
        financialStatusId = exactFin.id;
      } else {
        rowWarnings.push(
          `وضعیت مالی «${finRaw}» دقیقاً مطابق گزینه‌ها نبود و روی پیش‌فرض قرار گرفت.`,
        );
      }
    }

    const ntKey = buildDuplicateKey(fullName, title);
    const ptKey = buildPhoneTitleKey(phoneParsed.phone, title);

    let isDuplicate = false;
    let duplicateReason: string | undefined;
    if (
      existingNameTitleKeys.has(ntKey) ||
      (ptKey && existingPhoneTitleKeys.has(ptKey))
    ) {
      isDuplicate = true;
      duplicateReason = 'مشابه پرونده موجود در سامانه';
    } else if (
      seenInFileNameTitle.has(ntKey) ||
      (ptKey && seenInFilePhoneTitle.has(ptKey))
    ) {
      isDuplicate = true;
      duplicateReason = 'تکراری در همین فایل اکسل';
    }

    seenInFileNameTitle.add(ntKey);
    if (ptKey) seenInFilePhoneTitle.add(ptKey);

    const record: ResearchRecord = {
      id: generateId('rec'),
      fullName,
      phone: phoneParsed.phone,
      title: title || 'بدون عنوان',
      institutionStatusId: instMatch.optionId,
      institutionAssignees: instAssignees,
      institutionStatusChangedAt: now,
      researcherStatusId: resMatch.optionId,
      researcherAssignees: resAssignees,
      researcherStatusChangedAt: now,
      financialStatusId,
      ...(approvedBudget !== undefined ? {approvedBudget} : {}),
      payments: [],
      notes,
      customFields,
      createdAt: now,
      updatedAt: now,
      history: [
        {
          id: generateId('h'),
          timestamp: now,
          fieldLabel: 'ورود از فایل اکسل/CSV',
          previousValue: '—',
          newValue: instParsed.statusText || 'ثبت اولیه',
          detail: `فایل: ${fileName} (ردیف ${rowNumber})`,
        },
      ],
    };

    validRows.push({
      rowNumber,
      record,
      isDuplicate,
      duplicateReason,
      warnings: rowWarnings,
    });
  });

  return {
    fileName,
    totalRows: rawRows.length,
    validRows,
    errorRows,
    warnings,
    addedInstitutionOptions,
    addedResearcherOptions,
    addedColumns,
  };
}

export async function parseExcelFileForPreview(
  file: File,
  currentDb: AppDatabase,
): Promise<ImportPreviewResult> {
  if (file.size > MAX_IMPORT_FILE_BYTES) {
    throw new Error('حجم فایل بیش از سقف مجاز (۱۰ مگابایت) است.');
  }
  const buffer = await file.arrayBuffer();
  return parseSpreadsheetBufferForPreview(buffer, file.name, currentDb);
}

/**
 * Pure helper to build the non-destructive delta when applying a confirmed ImportPreviewResult.
 */
export function buildImportCommitResult(
  preview: ImportPreviewResult,
  currentDb: AppDatabase,
  options: {includeDuplicates: boolean},
): {
  recordsToAdd: ResearchRecord[];
  addedInstitutionOptions: StatusOption[];
  addedResearcherOptions: StatusOption[];
  addedColumns: TableColumn[];
} {
  const rowsToImport = options.includeDuplicates
    ? preview.validRows
    : preview.validRows.filter((r) => !r.isDuplicate);

  const usedInstIds = new Set(rowsToImport.map((r) => r.record.institutionStatusId));
  const usedResIds = new Set(rowsToImport.map((r) => r.record.researcherStatusId));
  const existingColKeys = new Set(currentDb.columns.map((c) => c.key));

  return {
    recordsToAdd: rowsToImport.map((r) => r.record),
    addedInstitutionOptions: preview.addedInstitutionOptions.filter((o) =>
      usedInstIds.has(o.id),
    ),
    addedResearcherOptions: preview.addedResearcherOptions.filter((o) =>
      usedResIds.has(o.id),
    ),
    addedColumns: preview.addedColumns.filter((c) => !existingColKeys.has(c.key)),
  };
}

/**
 * Helper used in tests and verification scripts to verify round-trip export data cleanly.
 */
export function getExportTotalPaidCheck(records: ResearchRecord[]): number {
  return records.reduce((sum, r) => sum + getTotalPaid(r), 0);
}
