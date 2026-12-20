import {
  DEFAULT_COLUMNS,
  DEFAULT_FINANCE_OPTIONS,
  DEFAULT_INSTITUTION_OPTIONS,
  DEFAULT_RESEARCHER_OPTIONS,
  DEFAULT_SETTINGS,
  THEME_SKINS,
  createInitialDatabase,
} from '../data/defaults';
import {
  AppDatabase,
  AppSettings,
  AuditLogEntry,
  ColumnDataType,
  DatabaseSnapshotComparison,
  DatabaseSnapshotStats,
  EvaluationDeliveryEvent,
  HistoryEntry,
  NucleusMember,
  NucleusProfile,
  NucleusReport,
  PaymentTransaction,
  PersianFontFamily,
  ResearchRecord,
  StatusOption,
  TableColumn,
  UserRole,
} from '../types/research';
import {generateId, getTodayLocalIso, normalizeDateOnlyInput} from './dateAndFormat';
import {normalizeDeliveryEvent} from './delivery';
import {getTotalPaid} from './finance';
import {normalizeReminder} from './reminder';

const DANGEROUS_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

const VALID_FONTS = new Set<PersianFontFamily>([
  'Vazirmatn',
  'IBM Plex Sans Arabic',
  'Noto Sans Arabic',
  'Readex Pro',
  'Noto Naskh Arabic',
]);

const VALID_DATA_TYPES = new Set<ColumnDataType>(['auto', 'text', 'number', 'date']);

const VALID_AUDIT_ACTIONS = new Set<AuditLogEntry['action']>([
  'settings_change',
  'columns_change',
  'status_options_change',
  'import_excel',
  'import_backup',
  'export_backup',
  'clear_tables',
  'reset_sample',
  'delete_record',
  'nucleus_change',
  'recovery_restore',
]);

export function sanitizeStringRecord(raw: unknown): Record<string, string> {
  const clean: Record<string, string> = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return clean;
  for (const [key, val] of Object.entries(raw as Record<string, unknown>)) {
    if (!key || DANGEROUS_KEYS.has(key)) continue;
    clean[key] = typeof val === 'string' ? val : val == null ? '' : String(val);
  }
  return clean;
}

export function sanitizeStringArray(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return Array.from(
    new Set(
      raw
        .filter((item): item is string => typeof item === 'string')
        .map((s) => s.trim())
        .filter(Boolean),
    ),
  );
}

export function normalizeHexColor(value: unknown, fallback: string): string {
  if (typeof value !== 'string') return fallback;
  const trimmed = value.trim();
  if (/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/.test(trimmed)) {
    return trimmed;
  }
  return fallback;
}

export function normalizeStatusOptions(
  raw: unknown,
  fallback: StatusOption[],
): StatusOption[] {
  if (!Array.isArray(raw) || raw.length === 0) {
    return fallback.map((o) => ({...o}));
  }
  const seenIds = new Set<string>();
  const valid: StatusOption[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const candidate = item as Partial<StatusOption>;
    const id = typeof candidate.id === 'string' ? candidate.id.trim() : '';
    const label = typeof candidate.label === 'string' ? candidate.label.trim() : '';
    if (!id || !label || seenIds.has(id) || DANGEROUS_KEYS.has(id)) continue;
    seenIds.add(id);
    valid.push({
      id,
      label,
      bgColor: normalizeHexColor(candidate.bgColor, '#E2E8F0'),
      textColor: normalizeHexColor(candidate.textColor, '#1E293B'),
    });
  }
  return valid.length > 0 ? valid : fallback.map((o) => ({...o}));
}

export function normalizeColumns(raw: unknown): TableColumn[] {
  if (!Array.isArray(raw) || raw.length === 0) {
    return DEFAULT_COLUMNS.map((c) => ({...c}));
  }
  const seenIds = new Set<string>();
  const seenKeys = new Set<string>();
  const valid: TableColumn[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const c = item as Partial<TableColumn>;
    const id = typeof c.id === 'string' ? c.id.trim() : '';
    const key = typeof c.key === 'string' ? c.key.trim() : '';
    const label = typeof c.label === 'string' ? c.label.trim() : '';
    if (
      !id ||
      !key ||
      !label ||
      seenIds.has(id) ||
      seenKeys.has(key) ||
      DANGEROUS_KEYS.has(key)
    ) {
      continue;
    }
    seenIds.add(id);
    seenKeys.add(key);
    valid.push({
      id,
      key,
      label,
      isCore: Boolean(c.isCore),
      isCustom: Boolean(c.isCustom),
      dataType: c.dataType && VALID_DATA_TYPES.has(c.dataType) ? c.dataType : undefined,
      visible: key === 'fullName' ? true : Boolean(c.visible),
    });
  }

  if (valid.length === 0) return DEFAULT_COLUMNS.map((c) => ({...c}));

  // Ensure fullName stays anchored at index 0 for sticky horizontal freeze
  const fullNameIdx = valid.findIndex((c) => c.key === 'fullName');
  if (fullNameIdx === -1) {
    valid.unshift({...DEFAULT_COLUMNS[0]});
  } else if (fullNameIdx > 0) {
    const [fn] = valid.splice(fullNameIdx, 1);
    valid.unshift({...fn, visible: true});
  }

  return valid;
}

export function normalizePayment(raw: unknown): PaymentTransaction | null {
  if (!raw || typeof raw !== 'object') return null;
  const p = raw as Partial<PaymentTransaction>;
  const amount = Number(p.amount);
  if (!Number.isFinite(amount) || amount <= 0) return null;
  const id = typeof p.id === 'string' && p.id.trim() ? p.id.trim() : generateId('pay');
  const date = normalizeDateOnlyInput(typeof p.date === 'string' ? p.date : undefined);
  return {
    id,
    amount: Math.round(amount),
    date: date || getTodayLocalIso(),
    paidTo: typeof p.paidTo === 'string' && p.paidTo.trim() ? p.paidTo.trim() : 'پژوهشگر',
    description: typeof p.description === 'string' ? p.description.trim() : '',
    createdAt:
      typeof p.createdAt === 'string' && !Number.isNaN(Date.parse(p.createdAt))
        ? p.createdAt
        : new Date().toISOString(),
    ...(typeof p.updatedAt === 'string' && !Number.isNaN(Date.parse(p.updatedAt))
      ? {updatedAt: p.updatedAt}
      : {}),
    ...(typeof p.createdBy === 'string' && p.createdBy.trim()
      ? {createdBy: p.createdBy.trim()}
      : {}),
  };
}

export function normalizeHistoryEntry(raw: unknown): HistoryEntry | null {
  if (!raw || typeof raw !== 'object') return null;
  const h = raw as Partial<HistoryEntry>;
  const fieldLabel = typeof h.fieldLabel === 'string' ? h.fieldLabel.trim() : '';
  if (!fieldLabel) return null;
  return {
    id: typeof h.id === 'string' && h.id.trim() ? h.id.trim() : generateId('h'),
    timestamp:
      typeof h.timestamp === 'string' && !Number.isNaN(Date.parse(h.timestamp))
        ? h.timestamp
        : new Date().toISOString(),
    fieldLabel,
    previousValue: typeof h.previousValue === 'string' ? h.previousValue : '—',
    newValue: typeof h.newValue === 'string' ? h.newValue : '—',
    ...(typeof h.detail === 'string' && h.detail.trim() ? {detail: h.detail.trim()} : {}),
    ...(typeof h.actorName === 'string' && h.actorName.trim()
      ? {actorName: h.actorName.trim()}
      : {}),
    ...(typeof h.actorRole === 'string' && h.actorRole.trim()
      ? {actorRole: h.actorRole.trim()}
      : {}),
  };
}

export function normalizeAuditLogEntry(raw: unknown): AuditLogEntry | null {
  if (!raw || typeof raw !== 'object') return null;
  const a = raw as Partial<AuditLogEntry>;
  if (!a.action || !VALID_AUDIT_ACTIONS.has(a.action)) return null;
  const summary = typeof a.summary === 'string' ? a.summary.trim() : '';
  if (!summary) return null;
  return {
    id: typeof a.id === 'string' && a.id.trim() ? a.id.trim() : generateId('aud'),
    timestamp:
      typeof a.timestamp === 'string' && !Number.isNaN(Date.parse(a.timestamp))
        ? a.timestamp
        : new Date().toISOString(),
    action: a.action,
    summary,
    ...(typeof a.detail === 'string' && a.detail.trim() ? {detail: a.detail.trim()} : {}),
    ...(typeof a.actorName === 'string' && a.actorName.trim()
      ? {actorName: a.actorName.trim()}
      : {}),
  };
}

export function normalizeRecord(
  raw: unknown,
  institutionOptions: StatusOption[],
  researcherOptions: StatusOption[],
  financeOptions: StatusOption[],
): ResearchRecord | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Partial<ResearchRecord>;
  const now = new Date().toISOString();

  const validInst = new Set(institutionOptions.map((o) => o.id));
  const validRes = new Set(researcherOptions.map((o) => o.id));
  const validFin = new Set(financeOptions.map((o) => o.id));

  const instId =
    typeof r.institutionStatusId === 'string' && validInst.has(r.institutionStatusId)
      ? r.institutionStatusId
      : (institutionOptions[0]?.id ?? 'inst_awaiting_paper');
  const resId =
    typeof r.researcherStatusId === 'string' && validRes.has(r.researcherStatusId)
      ? r.researcherStatusId
      : (researcherOptions[0]?.id ?? 'res_delivered');
  const finId =
    typeof r.financialStatusId === 'string' && validFin.has(r.financialStatusId)
      ? r.financialStatusId
      : (financeOptions[0]?.id ?? 'fin_unpaid');

  const payments = Array.isArray(r.payments)
    ? r.payments
        .map(normalizePayment)
        .filter((p): p is PaymentTransaction => p !== null)
    : [];

  const history = Array.isArray(r.history)
    ? r.history.map(normalizeHistoryEntry).filter((h): h is HistoryEntry => h !== null)
    : [];

  const budgetNum = Number(r.approvedBudget);
  const approvedBudget =
    r.approvedBudget !== undefined && Number.isFinite(budgetNum) && budgetNum > 0
      ? Math.round(budgetNum)
      : undefined;

  const fullName =
    typeof r.fullName === 'string' && r.fullName.trim()
      ? r.fullName.trim()
      : 'پژوهشگر بدون نام';

  const reminder = normalizeReminder(r.reminder);
  const recordId =
    typeof r.id === 'string' && r.id.trim() ? r.id.trim() : generateId('rec');
  const deliveryEvents = Array.isArray(r.deliveryEvents)
    ? r.deliveryEvents
        .map((ev) => normalizeDeliveryEvent(ev, recordId))
        .filter((ev): ev is EvaluationDeliveryEvent => ev !== null)
    : undefined;

  return {
    id: recordId,
    fullName,
    phone: typeof r.phone === 'string' ? r.phone.trim() : '',
    title: typeof r.title === 'string' ? r.title.trim() : '',
    institutionStatusId: instId,
    institutionAssignees: sanitizeStringArray(r.institutionAssignees),
    institutionStatusChangedAt:
      typeof r.institutionStatusChangedAt === 'string' &&
      !Number.isNaN(Date.parse(r.institutionStatusChangedAt))
        ? r.institutionStatusChangedAt
        : now,
    researcherStatusId: resId,
    researcherAssignees: sanitizeStringArray(r.researcherAssignees),
    researcherStatusChangedAt:
      typeof r.researcherStatusChangedAt === 'string' &&
      !Number.isNaN(Date.parse(r.researcherStatusChangedAt))
        ? r.researcherStatusChangedAt
        : now,
    financialStatusId: finId,
    ...(approvedBudget !== undefined ? {approvedBudget} : {}),
    payments,
    notes: typeof r.notes === 'string' ? r.notes : '',
    customFields: sanitizeStringRecord(r.customFields),
    history,
    ...(reminder ? {reminder} : {}),
    ...(deliveryEvents && deliveryEvents.length > 0 ? {deliveryEvents} : {}),
    createdAt:
      typeof r.createdAt === 'string' && !Number.isNaN(Date.parse(r.createdAt))
        ? r.createdAt
        : now,
    ...(typeof r.updatedAt === 'string' && !Number.isNaN(Date.parse(r.updatedAt))
      ? {updatedAt: r.updatedAt}
      : {}),
  };
}

export function normalizeNucleus(raw: unknown): NucleusProfile | null {
  if (!raw || typeof raw !== 'object') return null;
  const n = raw as Partial<NucleusProfile>;
  const name = typeof n.name === 'string' ? n.name.trim() : '';
  if (!name) return null;

  const members: NucleusMember[] = Array.isArray(n.members)
    ? n.members
        .filter((m: unknown): m is Partial<NucleusMember> => Boolean(m && typeof m === 'object'))
        .map((m) => ({
          id: typeof m.id === 'string' && m.id.trim() ? m.id.trim() : generateId('mem'),
          name: typeof m.name === 'string' ? m.name.trim() : 'عضو',
          role: typeof m.role === 'string' && m.role.trim() ? m.role.trim() : 'عضو پژوهشگر',
          affiliation: typeof m.affiliation === 'string' ? m.affiliation.trim() : '',
        }))
        .filter((m) => Boolean(m.name))
    : [];

  const reports: NucleusReport[] = Array.isArray(n.reports)
    ? n.reports
        .filter((r: unknown): r is Partial<NucleusReport> => Boolean(r && typeof r === 'object'))
        .map((r) => ({
          id: typeof r.id === 'string' && r.id.trim() ? r.id.trim() : generateId('rep'),
          title: typeof r.title === 'string' ? r.title.trim() : 'گزارش',
          date:
            normalizeDateOnlyInput(typeof r.date === 'string' ? r.date : undefined) ||
            getTodayLocalIso(),
          author: typeof r.author === 'string' ? r.author.trim() : '',
          summary: typeof r.summary === 'string' ? r.summary.trim() : '',
          createdAt:
            typeof r.createdAt === 'string' && !Number.isNaN(Date.parse(r.createdAt))
              ? r.createdAt
              : new Date().toISOString(),
        }))
        .filter((r) => Boolean(r.title && r.summary))
    : [];

  return {
    id: typeof n.id === 'string' && n.id.trim() ? n.id.trim() : generateId('nuc'),
    name,
    supervisor: typeof n.supervisor === 'string' ? n.supervisor.trim() : '',
    establishedDate:
      normalizeDateOnlyInput(
        typeof n.establishedDate === 'string' ? n.establishedDate : undefined,
      ) || getTodayLocalIso(),
    description: typeof n.description === 'string' ? n.description : '',
    currentStageId:
      typeof n.currentStageId === 'string' && n.currentStageId.trim()
        ? n.currentStageId.trim()
        : 'stage_formation',
    members,
    reports,
  };
}

export function normalizeSettingsStrict(raw?: Partial<AppSettings>): AppSettings {
  const validSkinIds = new Set([...THEME_SKINS.map((s) => s.id), 'custom']);
  const fontSize = Number(raw?.fontSizePx);
  const threshold = Number(raw?.delayThresholdDays);
  return {
    themeMode: raw?.themeMode === 'dark' ? 'dark' : 'light',
    skinId: raw?.skinId && validSkinIds.has(raw.skinId) ? raw.skinId : DEFAULT_SETTINGS.skinId,
    customSkinColor: raw?.customSkinColor
      ? normalizeHexColor(raw.customSkinColor, '#2563EB')
      : undefined,
    fontFamily:
      raw?.fontFamily && VALID_FONTS.has(raw.fontFamily)
        ? raw.fontFamily
        : DEFAULT_SETTINGS.fontFamily,
    fontSizePx:
      Number.isFinite(fontSize) ? Math.min(20, Math.max(12, Math.round(fontSize))) : 14,
    delayThresholdDays:
      Number.isFinite(threshold) ? Math.min(365, Math.max(1, Math.round(threshold))) : 10,
    numeralSystem: raw?.numeralSystem === 'en' ? 'en' : 'fa',
    tableDensity: raw?.tableDensity === 'compact' ? 'compact' : 'comfortable',
  };
}

export function validateAndNormalizeDatabase(raw: unknown): {
  db: AppDatabase;
  warnings: string[];
} {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new Error('ساختار پایگاه داده نامعتبر است.');
  }
  const parsed = raw as Partial<AppDatabase>;
  if (!Array.isArray(parsed.records)) {
    throw new Error('فهرست پرونده‌های پژوهشی در فایل/حافظه یافت نشد.');
  }

  const warnings: string[] = [];
  const institutionOptions = normalizeStatusOptions(
    parsed.institutionOptions,
    DEFAULT_INSTITUTION_OPTIONS,
  );
  const researcherOptions = normalizeStatusOptions(
    parsed.researcherOptions,
    DEFAULT_RESEARCHER_OPTIONS,
  );
  const financeOptions = normalizeStatusOptions(
    parsed.financeOptions,
    DEFAULT_FINANCE_OPTIONS,
  );
  const columns = normalizeColumns(parsed.columns);

  const seenRecordIds = new Set<string>();
  const records: ResearchRecord[] = [];
  let droppedRecords = 0;

  for (const item of parsed.records) {
    const normalized = normalizeRecord(
      item,
      institutionOptions,
      researcherOptions,
      financeOptions,
    );
    if (!normalized) {
      droppedRecords++;
      continue;
    }
    if (seenRecordIds.has(normalized.id)) {
      normalized.id = generateId('rec');
      warnings.push(`شناسه تکراری پرونده «${normalized.fullName}» اصلاح شد.`);
    }
    seenRecordIds.add(normalized.id);
    records.push(normalized);
  }

  if (droppedRecords > 0) {
    warnings.push(`${droppedRecords} ردیف آسیب‌دیده در زمان اعتبارسنجی کنار گذاشته شد.`);
  }

  const fallbackNuclei = createInitialDatabase().nuclei;
  const nuclei = Array.isArray(parsed.nuclei)
    ? parsed.nuclei
        .map(normalizeNucleus)
        .filter((n): n is NucleusProfile => n !== null)
    : [];
  const safeNuclei = nuclei.length > 0 ? nuclei : fallbackNuclei;

  const activeNucleusId =
    typeof parsed.activeNucleusId === 'string' &&
    safeNuclei.some((n) => n.id === parsed.activeNucleusId)
      ? parsed.activeNucleusId
      : safeNuclei[0].id;

  const auditLogs = Array.isArray(parsed.auditLogs)
    ? parsed.auditLogs
        .map(normalizeAuditLogEntry)
        .filter((a): a is AuditLogEntry => a !== null)
        .slice(0, 500)
    : [];

  return {
    db: {
      version: typeof parsed.version === 'number' ? parsed.version : 2,
      records,
      columns,
      institutionOptions,
      researcherOptions,
      financeOptions,
      nuclei: safeNuclei,
      activeNucleusId,
      settings: normalizeSettingsStrict(parsed.settings),
      auditLogs,
      lastSavedAt:
        typeof parsed.lastSavedAt === 'string' && !Number.isNaN(Date.parse(parsed.lastSavedAt))
          ? parsed.lastSavedAt
          : undefined,
    },
    warnings,
  };
}

export function getDatabaseStats(db: AppDatabase): DatabaseSnapshotStats {
  let payments = 0;
  let totalPaid = 0;
  let historyEntries = 0;
  for (const rec of db.records) {
    payments += Array.isArray(rec.payments) ? rec.payments.length : 0;
    totalPaid += getTotalPaid(rec);
    historyEntries += Array.isArray(rec.history) ? rec.history.length : 0;
  }

  let members = 0;
  let reports = 0;
  for (const n of db.nuclei) {
    members += Array.isArray(n.members) ? n.members.length : 0;
    reports += Array.isArray(n.reports) ? n.reports.length : 0;
  }

  return {
    records: db.records.length,
    payments,
    totalPaid,
    historyEntries,
    institutionOptions: db.institutionOptions.length,
    researcherOptions: db.researcherOptions.length,
    financeOptions: db.financeOptions.length,
    columns: db.columns.length,
    nuclei: db.nuclei.length,
    members,
    reports,
    auditLogs: Array.isArray(db.auditLogs) ? db.auditLogs.length : 0,
  };
}

export function compareDatabaseSnapshots(
  beforeDb: AppDatabase,
  afterDb: AppDatabase,
): DatabaseSnapshotComparison {
  const before = getDatabaseStats(beforeDb);
  const after = getDatabaseStats(afterDb);
  const warnings: string[] = [];

  if (after.records < before.records) {
    warnings.push(`تعداد پرونده‌ها کاهش یافته است (${before.records} → ${after.records}).`);
  }
  if (after.payments < before.payments) {
    warnings.push(`تعداد تراکنش‌های مالی کاهش یافته است (${before.payments} → ${after.payments}).`);
  }
  if (after.totalPaid !== before.totalPaid) {
    warnings.push(`جمع مبالغ پرداختی تغییر کرده است (${before.totalPaid} → ${after.totalPaid}).`);
  }
  if (after.historyEntries < before.historyEntries) {
    warnings.push(
      `تعداد سوابق تغییرات کاهش یافته است (${before.historyEntries} → ${after.historyEntries}).`,
    );
  }
  if (after.institutionOptions < before.institutionOptions) {
    warnings.push('تعداد گزینه‌های وضعیت مؤسسه کاهش یافته است.');
  }
  if (after.researcherOptions < before.researcherOptions) {
    warnings.push('تعداد گزینه‌های وضعیت پژوهشگر کاهش یافته است.');
  }

  return {
    before,
    after,
    isLossless: warnings.length === 0,
    warnings,
  };
}

/**
 * Shared RBAC permission matrix (to be enforced on server-side rules / APIs once central auth is connected).
 */
export interface RolePermissions {
  canViewRecords: boolean;
  canCreateRecord: boolean;
  canEditRecord: boolean;
  canDeleteRecord: boolean;
  canManagePayments: boolean;
  canDeletePayments: boolean;
  canManageSettingsAndUsers: boolean;
  canImportOrClear: boolean;
}

export const ROLE_PERMISSIONS: Record<UserRole, RolePermissions> = {
  super_admin: {
    canViewRecords: true,
    canCreateRecord: true,
    canEditRecord: true,
    canDeleteRecord: true,
    canManagePayments: true,
    canDeletePayments: true,
    canManageSettingsAndUsers: true,
    canImportOrClear: true,
  },
  manager: {
    canViewRecords: true,
    canCreateRecord: true,
    canEditRecord: true,
    canDeleteRecord: true,
    canManagePayments: true,
    canDeletePayments: true,
    canManageSettingsAndUsers: false,
    canImportOrClear: true,
  },
  specialist: {
    canViewRecords: true,
    canCreateRecord: true,
    canEditRecord: true,
    canDeleteRecord: false,
    canManagePayments: true,
    canDeletePayments: false,
    canManageSettingsAndUsers: false,
    canImportOrClear: false,
  },
  viewer: {
    canViewRecords: true,
    canCreateRecord: false,
    canEditRecord: false,
    canDeleteRecord: false,
    canManagePayments: false,
    canDeletePayments: false,
    canManageSettingsAndUsers: false,
    canImportOrClear: false,
  },
};
