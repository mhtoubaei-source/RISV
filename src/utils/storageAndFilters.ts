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
  StatusOption,
} from '../types/research';
import {calculateDwellDays} from './dateAndFormat';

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
      institutionOptions:
        Array.isArray(parsed.institutionOptions) && parsed.institutionOptions.length > 0
          ? parsed.institutionOptions
          : DEFAULT_INSTITUTION_OPTIONS,
      researcherOptions:
        Array.isArray(parsed.researcherOptions) && parsed.researcherOptions.length > 0
          ? parsed.researcherOptions
          : DEFAULT_RESEARCHER_OPTIONS,
      financeOptions:
        Array.isArray(parsed.financeOptions) && parsed.financeOptions.length > 0
          ? parsed.financeOptions
          : DEFAULT_FINANCE_OPTIONS,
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
    institutionOptions:
      Array.isArray(parsed.institutionOptions) && parsed.institutionOptions.length > 0
        ? parsed.institutionOptions
        : DEFAULT_INSTITUTION_OPTIONS,
    researcherOptions:
      Array.isArray(parsed.researcherOptions) && parsed.researcherOptions.length > 0
        ? parsed.researcherOptions
        : DEFAULT_RESEARCHER_OPTIONS,
    financeOptions:
      Array.isArray(parsed.financeOptions) && parsed.financeOptions.length > 0
        ? parsed.financeOptions
        : DEFAULT_FINANCE_OPTIONS,
    nuclei: Array.isArray(parsed.nuclei) && parsed.nuclei.length > 0 ? parsed.nuclei : fallback.nuclei,
    activeNucleusId: parsed.activeNucleusId || fallback.activeNucleusId,
    settings: normalizeSettings(parsed.settings),
  };
}
