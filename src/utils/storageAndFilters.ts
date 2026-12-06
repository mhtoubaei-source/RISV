import {
  DEFAULT_COLUMNS,
  DEFAULT_FINANCE_OPTIONS,
  DEFAULT_INSTITUTION_OPTIONS,
  DEFAULT_RESEARCHER_OPTIONS,
  DEFAULT_SETTINGS,
  STORAGE_KEY,
  createInitialDatabase,
} from '../data/defaults';
import {
  AppDatabase,
  AppSettings,
  QuickFilterType,
  ResearchRecord,
  SortConfig,
  StatusOption,
  TableColumn,
} from '../types/research';
import {calculateDwellDays} from './dateAndFormat';

function normalizeStatusOptions(
  raw: unknown,
  fallback: StatusOption[],
): StatusOption[] {
  if (!Array.isArray(raw) || raw.length === 0) {
    return fallback;
  }
  const seenIds = new Set<string>();
  const valid: StatusOption[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const candidate = item as Partial<StatusOption>;
    const id = typeof candidate.id === 'string' ? candidate.id.trim() : '';
    const label = typeof candidate.label === 'string' ? candidate.label.trim() : '';
    if (!id || !label || seenIds.has(id)) continue;
    seenIds.add(id);
    valid.push({
      id,
      label,
      bgColor: typeof candidate.bgColor === 'string' && candidate.bgColor ? candidate.bgColor : '#E2E8F0',
      textColor:
        typeof candidate.textColor === 'string' && candidate.textColor ? candidate.textColor : '#1E293B',
    });
  }
  return valid.length > 0 ? valid : fallback;
}

export function loadDatabase(): AppDatabase {
  if (typeof window === 'undefined') {
    return createInitialDatabase();
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const initial = createInitialDatabase();
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
      return initial;
    }
    const parsed = JSON.parse(raw) as Partial<AppDatabase>;
    if (!parsed || !Array.isArray(parsed.records)) {
      return createInitialDatabase();
    }
    const fallback = createInitialDatabase();
    return {
      version: parsed.version ?? 1,
      records: parsed.records,
      columns: Array.isArray(parsed.columns) && parsed.columns.length > 0 ? parsed.columns : DEFAULT_COLUMNS,
      institutionOptions: normalizeStatusOptions(
        parsed.institutionOptions,
        DEFAULT_INSTITUTION_OPTIONS,
      ),
      researcherOptions: normalizeStatusOptions(
        parsed.researcherOptions,
        DEFAULT_RESEARCHER_OPTIONS,
      ),
      financeOptions: normalizeStatusOptions(
        parsed.financeOptions,
        DEFAULT_FINANCE_OPTIONS,
      ),
      nuclei: Array.isArray(parsed.nuclei) && parsed.nuclei.length > 0 ? parsed.nuclei : fallback.nuclei,
      activeNucleusId: parsed.activeNucleusId || fallback.activeNucleusId,
      settings: normalizeSettings(parsed.settings),
    };
  } catch {
    return createInitialDatabase();
  }
}

export function normalizeSettings(raw?: Partial<AppSettings>): AppSettings {
  return {
    ...DEFAULT_SETTINGS,
    ...(raw ?? {}),
  };
}

export function saveDatabase(db: AppDatabase): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  } catch (err) {
    console.error('Failed to persist database in localStorage:', err);
  }
}

export function getOptionById(options: StatusOption[], id: string): StatusOption | undefined {
  return options.find((opt) => opt.id === id);
}

export function getTotalPaid(record: ResearchRecord): number {
  return record.payments.reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
}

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

export function matchesSearchQuery(
  record: ResearchRecord,
  query: string,
): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  if (record.fullName.toLowerCase().includes(q)) return true;
  if (record.title.toLowerCase().includes(q)) return true;
  if (record.phone.toLowerCase().includes(q)) return true;
  if (record.notes.toLowerCase().includes(q)) return true;
  if (record.institutionAssignees.some((a) => a.toLowerCase().includes(q))) return true;
  if (record.researcherAssignees.some((a) => a.toLowerCase().includes(q))) return true;
  if (Object.values(record.customFields).some((v) => v.toLowerCase().includes(q))) return true;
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

function normalizePersianText(val: string): string {
  return val
    .replace(/ي/g, 'ی')
    .replace(/ك/g, 'ک')
    .trim();
}

function toAsciiDigits(val: string): string {
  return val
    .replace(/[۰-۹]/g, (ch) => String(ch.charCodeAt(0) - 0x06f0))
    .replace(/[٠-٩]/g, (ch) => String(ch.charCodeAt(0) - 0x0660));
}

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
    // Text columns: fullName, title, notes
    if (columnKey === 'fullName' || columnKey === 'title' || columnKey === 'notes') {
      const aVal = normalizePersianText(a[columnKey] ?? '');
      const bVal = normalizePersianText(b[columnKey] ?? '');
      if (!aVal && !bVal) return 0;
      if (!aVal) return 1; // Keep empty cells at bottom
      if (!bVal) return -1;
      return PERSIAN_COLLATOR.compare(aVal, bVal) * mult;
    }

    // Phone column
    if (columnKey === 'phone') {
      const aDigits = toAsciiDigits(a.phone ?? '').replace(/\D/g, '');
      const bDigits = toAsciiDigits(b.phone ?? '').replace(/\D/g, '');
      if (!aDigits && !bDigits) return 0;
      if (!aDigits) return 1;
      if (!bDigits) return -1;
      return PERSIAN_COLLATOR.compare(aDigits, bDigits) * mult;
    }

    // Status columns: institutionStatus, researcherStatus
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

      // Secondary tie-breaker: dwell days
      const aDays = calculateDwellDays(aChangedAt);
      const bDays = calculateDwellDays(bChangedAt);
      if (aDays !== bDays) return (aDays - bDays) * mult;

      const aLabel = options[aIdx]?.label ?? '';
      const bLabel = options[bIdx]?.label ?? '';
      return PERSIAN_COLLATOR.compare(normalizePersianText(aLabel), normalizePersianText(bLabel)) * mult;
    }

    // Finance column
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

    // Custom dynamically added columns (auto-detect number, date, text)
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
  const payload = JSON.stringify(db, null, 2);
  const blob = new Blob([payload], {type: 'application/json;charset=utf-8'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const today = new Date().toISOString().slice(0, 10);
  a.href = url;
  a.download = `scientific-nucleus-backup-${today}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function validateBackupJSON(rawText: string): AppDatabase {
  const parsed = JSON.parse(rawText) as Partial<AppDatabase>;
  if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.records)) {
    throw new Error('ساختار فایل پشتیبان معتبر نیست.');
  }
  const fallback = createInitialDatabase();
  return {
    version: parsed.version ?? 1,
    records: parsed.records,
    columns: Array.isArray(parsed.columns) && parsed.columns.length > 0 ? parsed.columns : DEFAULT_COLUMNS,
    institutionOptions: normalizeStatusOptions(
      parsed.institutionOptions,
      DEFAULT_INSTITUTION_OPTIONS,
    ),
    researcherOptions: normalizeStatusOptions(
      parsed.researcherOptions,
      DEFAULT_RESEARCHER_OPTIONS,
    ),
    financeOptions: normalizeStatusOptions(
      parsed.financeOptions,
      DEFAULT_FINANCE_OPTIONS,
    ),
    nuclei: Array.isArray(parsed.nuclei) && parsed.nuclei.length > 0 ? parsed.nuclei : fallback.nuclei,
    activeNucleusId: parsed.activeNucleusId || fallback.activeNucleusId,
    settings: normalizeSettings(parsed.settings),
  };
}
