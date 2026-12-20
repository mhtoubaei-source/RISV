import {
  STORAGE_KEY,
  createInitialDatabase,
} from '../data/defaults';
import {
  AppDatabase,
  AppSettings,
  AuditLogEntry,
  QuickFilterType,
  ResearchRecord,
  SortConfig,
  StatusOption,
  TableColumn,
} from '../types/research';
import {
  calculateDwellDays,
  generateId,
  normalizePersianText,
  toAsciiDigits,
} from './dateAndFormat';
import {getTotalPaid} from './finance';
import {
  normalizeSettingsStrict,
  validateAndNormalizeDatabase,
} from './validation';

export const RECOVERY_SNAPSHOT_KEY = `${STORAGE_KEY}_recovery_snapshot`;
export const CORRUPT_BACKUP_KEY = `${STORAGE_KEY}_corrupt_raw_backup`;

export interface LoadDatabaseResult {
  db: AppDatabase;
  warnings: string[];
  recoveredFromCorrupt: boolean;
}

export interface SaveDatabaseResult {
  ok: boolean;
  savedAt?: string;
  error?: string;
  quotaExceeded?: boolean;
}

export function loadDatabaseWithStatus(): LoadDatabaseResult {
  if (typeof window === 'undefined') {
    return {db: createInitialDatabase(), warnings: [], recoveredFromCorrupt: false};
  }
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return {
      db: createInitialDatabase(),
      warnings: ['دسترسی به حافظه مرورگر (localStorage) محدود یا غیرفعال است.'],
      recoveredFromCorrupt: false,
    };
  }

  if (!raw) {
    const initial = createInitialDatabase();
    const saveRes = saveDatabase(initial);
    return {
      db: initial,
      warnings: saveRes.ok ? [] : [saveRes.error || 'خطا در ذخیره‌سازی اولیه اطلاعات.'],
      recoveredFromCorrupt: false,
    };
  }

  try {
    const parsed: unknown = JSON.parse(raw);
    const {db, warnings} = validateAndNormalizeDatabase(parsed);
    return {db, warnings, recoveredFromCorrupt: false};
  } catch {
    // Preserve raw corrupt payload so the user never permanently loses recoverable data
    try {
      window.localStorage.setItem(CORRUPT_BACKUP_KEY, raw);
    } catch {
      // Ignore quota error when copying corrupt string
    }
    return {
      db: createInitialDatabase(),
      warnings: [
        'داده‌های ذخیره‌شده قبلی در مرورگر آسیب‌دیده بودند؛ نسخه خام آن برای بازیابی در کلید پشتیبان حفظ شد و سامانه با ساختار سالم بالا آمد.',
      ],
      recoveredFromCorrupt: true,
    };
  }
}

export function loadDatabase(): AppDatabase {
  return loadDatabaseWithStatus().db;
}

export function normalizeSettings(raw?: Partial<AppSettings>): AppSettings {
  return normalizeSettingsStrict(raw);
}

export function saveDatabase(db: AppDatabase): SaveDatabaseResult {
  if (typeof window === 'undefined') {
    return {ok: true, savedAt: new Date().toISOString()};
  }
  const savedAt = new Date().toISOString();
  try {
    const payload = JSON.stringify({
      ...db,
      lastSavedAt: savedAt,
    });
    window.localStorage.setItem(STORAGE_KEY, payload);
    return {ok: true, savedAt};
  } catch (err) {
    const isQuota =
      err instanceof DOMException &&
      (err.name === 'QuotaExceededError' || err.code === 22);
    const message = isQuota
      ? 'فضای ذخیره‌سازی مرورگر پر شده است. لطفاً یک پشتیبان JSON بگیرید و فایل‌های قدیمی را بررسی کنید.'
      : 'ذخیره‌سازی اطلاعات در حافظه مرورگر با خطا مواجه شد.';
    return {ok: false, error: message, quotaExceeded: isQuota};
  }
}

export function saveRecoverySnapshot(db: AppDatabase, reason: string): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const payload = JSON.stringify({
      reason,
      createdAt: new Date().toISOString(),
      db,
    });
    window.localStorage.setItem(RECOVERY_SNAPSHOT_KEY, payload);
    return true;
  } catch {
    return false;
  }
}

export function loadRecoverySnapshot(): {
  reason: string;
  createdAt: string;
  db: AppDatabase;
} | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(RECOVERY_SNAPSHOT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as {
      reason?: string;
      createdAt?: string;
      db?: unknown;
    };
    if (!parsed?.db) return null;
    const {db} = validateAndNormalizeDatabase(parsed.db);
    return {
      reason: typeof parsed.reason === 'string' ? parsed.reason : 'پشتیبان پیش از تغییر',
      createdAt:
        typeof parsed.createdAt === 'string' ? parsed.createdAt : new Date().toISOString(),
      db,
    };
  } catch {
    return null;
  }
}

export function appendAuditLog(
  logs: AuditLogEntry[] | undefined,
  action: AuditLogEntry['action'],
  summary: string,
  detail?: string,
  actorName?: string,
): AuditLogEntry[] {
  const entry: AuditLogEntry = {
    id: generateId('aud'),
    timestamp: new Date().toISOString(),
    action,
    summary,
    ...(detail ? {detail} : {}),
    ...(actorName ? {actorName} : {}),
  };
  return [entry, ...(Array.isArray(logs) ? logs : [])].slice(0, 500);
}

export function getOptionById(options: StatusOption[], id: string): StatusOption | undefined {
  return options.find((opt) => opt.id === id);
}

export {getTotalPaid} from './finance';

export function isDelayedRecord(record: ResearchRecord, thresholdDays = 10): boolean {
  return (
    calculateDwellDays(record.institutionStatusChangedAt) > thresholdDays ||
    calculateDwellDays(record.researcherStatusChangedAt) > thresholdDays
  );
}

export function isMyActionRequired(
  record: ResearchRecord,
  institutionOptions: StatusOption[],
  researcherOptions: StatusOption[],
): boolean {
  const instLabel = getOptionById(institutionOptions, record.institutionStatusId)?.label ?? '';
  const resLabel = getOptionById(researcherOptions, record.researcherStatusId)?.label ?? '';
  const actionInstIds = new Set([
    'inst_awaiting_paper',
    'inst_eval_revision',
    'inst_chair_followup',
    'inst_print_cert',
  ]);
  if (actionInstIds.has(record.institutionStatusId)) return true;
  if (record.researcherStatusId === 'res_delivered') return true;
  if (
    instLabel.includes('اصلاح') ||
    instLabel.includes('کرسی') ||
    instLabel.includes('گواهی') ||
    resLabel.includes('تحویل مقاله')
  ) {
    return true;
  }
  return false;
}

export function isAwaitingReviewers(
  record: ResearchRecord,
  institutionOptions: StatusOption[],
  researcherOptions: StatusOption[],
): boolean {
  const instLabel = getOptionById(institutionOptions, record.institutionStatusId)?.label ?? '';
  const resLabel = getOptionById(researcherOptions, record.researcherStatusId)?.label ?? '';
  if (
    record.institutionStatusId === 'inst_eval_1' ||
    record.institutionStatusId === 'inst_eval_2' ||
    record.institutionStatusId === 'inst_eval_3'
  ) {
    return true;
  }
  if (record.researcherStatusId === 'res_awaiting_eval') return true;
  return instLabel.includes('دریافت ارزیابی') || resLabel.includes('انتظار ارزیابی');
}

export function isReadyForChair(
  record: ResearchRecord,
  institutionOptions: StatusOption[],
  researcherOptions: StatusOption[],
): boolean {
  const instLabel = getOptionById(institutionOptions, record.institutionStatusId)?.label ?? '';
  const resLabel = getOptionById(researcherOptions, record.researcherStatusId)?.label ?? '';
  if (
    record.institutionStatusId === 'inst_chair_followup' ||
    record.researcherStatusId === 'res_chair_form' ||
    record.researcherStatusId === 'res_awaiting_chair'
  ) {
    return true;
  }
  return instLabel.includes('کرسی') || resLabel.includes('کرسی');
}

export function isOpenFinanceRecord(
  record: ResearchRecord,
  financeOptions: StatusOption[],
): boolean {
  const finLabel = getOptionById(financeOptions, record.financialStatusId)?.label ?? '';
  if (record.financialStatusId === 'fin_settled' || finLabel.includes('تسویه کامل')) {
    return false;
  }
  return true;
}

function normalizeSearchToken(val: string): string {
  return toAsciiDigits(normalizePersianText(val)).toLowerCase();
}

export function matchesSearchQuery(record: ResearchRecord, query: string): boolean {
  const q = normalizeSearchToken(query);
  if (!q) return true;
  const qDigits = q.replace(/\D/g, '');
  if (normalizeSearchToken(record.fullName).includes(q)) return true;
  if (normalizeSearchToken(record.title).includes(q)) return true;
  const phoneNorm = normalizeSearchToken(record.phone);
  if (phoneNorm.includes(q)) return true;
  if (qDigits && qDigits.length >= 3 && phoneNorm.replace(/\D/g, '').includes(qDigits)) {
    return true;
  }
  if (normalizeSearchToken(record.notes).includes(q)) return true;
  if (record.institutionAssignees.some((a) => normalizeSearchToken(a).includes(q))) return true;
  if (record.researcherAssignees.some((a) => normalizeSearchToken(a).includes(q))) return true;
  if (Object.values(record.customFields).some((v) => normalizeSearchToken(v).includes(q))) {
    return true;
  }
  return false;
}

export function filterRecords(
  records: ResearchRecord[],
  filter: QuickFilterType,
  searchQuery: string,
  institutionOptions: StatusOption[],
  researcherOptions: StatusOption[],
  financeOptions: StatusOption[],
  delayThresholdDays = 10,
): ResearchRecord[] {
  return records.filter((record) => {
    if (!matchesSearchQuery(record, searchQuery)) return false;
    switch (filter) {
      case 'my_action':
        return isMyActionRequired(record, institutionOptions, researcherOptions);
      case 'awaiting_reviewers':
        return isAwaitingReviewers(record, institutionOptions, researcherOptions);
      case 'delayed':
        return isDelayedRecord(record, delayThresholdDays);
      case 'open_finance':
        return isOpenFinanceRecord(record, financeOptions);
      case 'all':
      default:
        return true;
    }
  });
}

const PERSIAN_COLLATOR = new Intl.Collator('fa', {
  numeric: true,
  sensitivity: 'base',
});

function tryParseNumber(val: string): number | null {
  const cleaned = toAsciiDigits(val)
    .replace(/[,،\s]/g, '')
    .replace(/(تومان|ریال)/g, '')
    .trim();
  if (!cleaned) return null;
  if (!/^-?\d+(\.\d+)?$/.test(cleaned)) return null;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : null;
}

function tryNormalizeDateKey(val: string): string | null {
  const ascii = toAsciiDigits(val).trim();
  const match = ascii.match(/^(\d{4})[/-](\d{1,2})[/-](\d{1,2})$/);
  if (!match) return null;
  const [, y, m, d] = match;
  return `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
}

function detectCustomColumnType(
  records: ResearchRecord[],
  columnKey: string,
): 'number' | 'date' | 'text' {
  const nonEmpty = records
    .map((r) => (r.customFields[columnKey] ?? '').trim())
    .filter(Boolean);
  if (nonEmpty.length === 0) return 'text';
  if (nonEmpty.every((v) => tryParseNumber(v) !== null)) return 'number';
  if (nonEmpty.every((v) => tryNormalizeDateKey(v) !== null)) return 'date';
  return 'text';
}

export function sortRecords(
  records: ResearchRecord[],
  sortConfig: SortConfig | null,
  columns: TableColumn[],
  institutionOptions: StatusOption[],
  researcherOptions: StatusOption[],
  financeOptions: StatusOption[],
): ResearchRecord[] {
  if (!sortConfig) return records;

  const {columnKey, direction, statusSortBy = 'stage'} = sortConfig;
  const mult = direction === 'asc' ? 1 : -1;
  const col = columns.find((c) => c.key === columnKey);
  const customType = col?.isCustom
    ? col.dataType && col.dataType !== 'auto'
      ? col.dataType
      : detectCustomColumnType(records, columnKey)
    : 'text';

  const copy = [...records];
  copy.sort((a, b) => {
    if (columnKey === 'fullName' || columnKey === 'title' || columnKey === 'notes') {
      const aVal = normalizePersianText(a[columnKey] ?? '');
      const bVal = normalizePersianText(b[columnKey] ?? '');
      if (!aVal && !bVal) return 0;
      if (!aVal) return 1;
      if (!bVal) return -1;
      return PERSIAN_COLLATOR.compare(aVal, bVal) * mult;
    }

    if (columnKey === 'phone') {
      const aDigits = toAsciiDigits(a.phone ?? '').replace(/\D/g, '');
      const bDigits = toAsciiDigits(b.phone ?? '').replace(/\D/g, '');
      if (!aDigits && !bDigits) return 0;
      if (!aDigits) return 1;
      if (!bDigits) return -1;
      return PERSIAN_COLLATOR.compare(aDigits, bDigits) * mult;
    }

    if (columnKey === 'institutionStatus' || columnKey === 'researcherStatus') {
      const isInst = columnKey === 'institutionStatus';
      const options = isInst ? institutionOptions : researcherOptions;
      const aId = isInst ? a.institutionStatusId : a.researcherStatusId;
      const bId = isInst ? b.institutionStatusId : b.researcherStatusId;
      const aChangedAt = isInst ? a.institutionStatusChangedAt : a.researcherStatusChangedAt;
      const bChangedAt = isInst ? b.institutionStatusChangedAt : b.researcherStatusChangedAt;

      if (statusSortBy === 'dwell') {
        const aDays = calculateDwellDays(aChangedAt);
        const bDays = calculateDwellDays(bChangedAt);
        if (aDays !== bDays) return (aDays - bDays) * mult;
      }

      const aIdx = options.findIndex((o) => o.id === aId);
      const bIdx = options.findIndex((o) => o.id === bId);
      const normA = aIdx === -1 ? Number.MAX_SAFE_INTEGER : aIdx;
      const normB = bIdx === -1 ? Number.MAX_SAFE_INTEGER : bIdx;
      if (normA !== normB) return (normA - normB) * mult;

      const aDays = calculateDwellDays(aChangedAt);
      const bDays = calculateDwellDays(bChangedAt);
      if (aDays !== bDays) return (aDays - bDays) * mult;

      const aLabel = options[aIdx]?.label ?? '';
      const bLabel = options[bIdx]?.label ?? '';
      return (
        PERSIAN_COLLATOR.compare(normalizePersianText(aLabel), normalizePersianText(bLabel)) *
        mult
      );
    }

    if (columnKey === 'finance') {
      const aPaid = getTotalPaid(a);
      const bPaid = getTotalPaid(b);
      if (aPaid !== bPaid) return (aPaid - bPaid) * mult;

      const aFinIdx = financeOptions.findIndex((o) => o.id === a.financialStatusId);
      const bFinIdx = financeOptions.findIndex((o) => o.id === b.financialStatusId);
      const normA = aFinIdx === -1 ? Number.MAX_SAFE_INTEGER : aFinIdx;
      const normB = bFinIdx === -1 ? Number.MAX_SAFE_INTEGER : bFinIdx;
      return (normA - normB) * mult;
    }

    const aRaw = (a.customFields[columnKey] ?? '').trim();
    const bRaw = (b.customFields[columnKey] ?? '').trim();
    if (!aRaw && !bRaw) return 0;
    if (!aRaw) return 1;
    if (!bRaw) return -1;

    if (customType === 'number') {
      const aNum = tryParseNumber(aRaw) ?? 0;
      const bNum = tryParseNumber(bRaw) ?? 0;
      return (aNum - bNum) * mult;
    }

    if (customType === 'date') {
      const aDate = tryNormalizeDateKey(aRaw) ?? aRaw;
      const bDate = tryNormalizeDateKey(bRaw) ?? bRaw;
      return aDate.localeCompare(bDate) * mult;
    }

    return (
      PERSIAN_COLLATOR.compare(
        normalizePersianText(aRaw),
        normalizePersianText(bRaw),
      ) * mult
    );
  });

  return copy;
}

export function exportFullBackupJSON(db: AppDatabase): void {
  const payload = JSON.stringify(
    {
      ...db,
      exportedAt: new Date().toISOString(),
    },
    null,
    2,
  );
  const blob = new Blob([payload], {type: 'application/json;charset=utf-8'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const today = new Date().toISOString().slice(0, 10);
  a.href = url;
  a.download = `risv-backup-${today}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function validateBackupJSON(rawText: string): AppDatabase {
  const parsed: unknown = JSON.parse(rawText);
  return validateAndNormalizeDatabase(parsed).db;
}
