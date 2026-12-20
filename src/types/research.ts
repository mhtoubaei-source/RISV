export type StatusKind = 'institution' | 'researcher' | 'finance';

export interface StatusOption {
  id: string;
  label: string;
  bgColor: string;
  textColor: string;
}

export interface PaymentTransaction {
  id: string;
  amount: number; // Always stored in Toman (> 0)
  date: string; // ISO date YYYY-MM-DD
  paidTo: string;
  description: string;
  createdAt: string;
  updatedAt?: string;
  createdBy?: string;
}

export interface HistoryEntry {
  id: string;
  timestamp: string; // ISO datetime
  fieldLabel: string;
  previousValue: string;
  newValue: string;
  detail?: string;
  actorName?: string;
  actorRole?: string;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  action:
    | 'settings_change'
    | 'columns_change'
    | 'status_options_change'
    | 'import_excel'
    | 'import_backup'
    | 'export_backup'
    | 'clear_tables'
    | 'reset_sample'
    | 'create_record'
    | 'delete_record'
    | 'nucleus_change'
    | 'recovery_restore';
  summary: string;
  detail?: string;
  actorName?: string;
}

export interface RecordReminder {
  enabled: boolean;
  days: number;
  startDate: string; // Canonical ISO local date YYYY-MM-DD
  dueDate: string; // Canonical ISO local date YYYY-MM-DD
  completed: boolean;
  completedAt?: string; // ISO timestamp
  note?: string;
  updatedAt?: string;
}

export type DeliveryEventStatus = 'assigned' | 'delivered' | 'corrected';

export interface EvaluationDeliveryEvent {
  id: string;
  recordId: string;
  evaluationTitle: string;
  assigneeName: string;
  status: DeliveryEventStatus;
  actualDeliveryDate: string; // Canonical ISO YYYY-MM-DD selected/entered by user
  recordedAt: string; // System recording ISO timestamp (never confused with actualDeliveryDate)
  recordedBy?: string;
  notes?: string;
  sourceKind?: 'institution' | 'researcher' | 'manual';
  relatedEventId?: string; // Linked original event ID when status === 'corrected'
}

export interface FormulaBarCellTarget {
  recordId: string;
  columnKey: string;
  kind: 'core' | 'custom';
  fieldLabel: string;
  recordName: string;
  dataType?: ColumnDataType;
}

export interface ResearchRecord {
  id: string;
  fullName: string;
  phone: string;
  title: string;
  institutionStatusId: string;
  institutionAssignees: string[];
  institutionStatusChangedAt: string; // ISO datetime
  researcherStatusId: string;
  researcherAssignees: string[];
  researcherStatusChangedAt: string; // ISO datetime
  financialStatusId: string;
  approvedBudget?: number; // Optional agreed total amount in Toman
  payments: PaymentTransaction[];
  notes: string;
  customFields: Record<string, string>;
  history: HistoryEntry[];
  reminder?: RecordReminder;
  deliveryEvents?: EvaluationDeliveryEvent[];
  createdAt: string;
  updatedAt?: string;
}

export type ColumnDataType = 'auto' | 'text' | 'number' | 'date';

export interface TableColumn {
  id: string;
  key: string;
  label: string;
  isCore: boolean;
  isCustom?: boolean;
  dataType?: ColumnDataType;
  visible: boolean;
}

export interface NucleusMember {
  id: string;
  name: string;
  role: string;
  affiliation?: string;
}

export interface NucleusReport {
  id: string;
  title: string;
  date: string; // ISO YYYY-MM-DD
  author: string;
  summary: string;
  createdAt: string;
}

export interface NucleusProfile {
  id: string;
  name: string;
  supervisor: string;
  establishedDate: string;
  description: string;
  currentStageId: string;
  members: NucleusMember[];
  reports: NucleusReport[];
}

export type QuickFilterType =
  | 'all'
  | 'my_action'
  | 'awaiting_reviewers'
  | 'delayed'
  | 'open_finance';

export type ThemeMode = 'light' | 'dark';

export type PersianFontFamily =
  | 'Vazirmatn'
  | 'IBM Plex Sans Arabic'
  | 'Noto Sans Arabic'
  | 'Readex Pro'
  | 'Noto Naskh Arabic';

export type TableDensity = 'comfortable' | 'compact';

export interface AppSettings {
  themeMode: ThemeMode;
  skinId: string;
  customSkinColor?: string;
  fontFamily: PersianFontFamily;
  fontSizePx: number;
  delayThresholdDays: number;
  numeralSystem: 'fa' | 'en';
  tableDensity: TableDensity;
}

export interface AppDatabase {
  version: number;
  records: ResearchRecord[];
  columns: TableColumn[];
  institutionOptions: StatusOption[];
  researcherOptions: StatusOption[];
  financeOptions: StatusOption[];
  nuclei: NucleusProfile[];
  activeNucleusId: string;
  settings?: AppSettings;
  auditLogs?: AuditLogEntry[];
  lastSavedAt?: string;
}

export type SortDirection = 'asc' | 'desc';
export type StatusSortBy = 'stage' | 'dwell';

export interface SortConfig {
  columnKey: string;
  direction: SortDirection;
  statusSortBy?: StatusSortBy;
}

export type SaveStatus = 'saved' | 'saving' | 'error';

export type UserRole = 'super_admin' | 'manager' | 'specialist' | 'viewer';

export interface DatabaseSnapshotStats {
  records: number;
  payments: number;
  totalPaid: number;
  historyEntries: number;
  institutionOptions: number;
  researcherOptions: number;
  financeOptions: number;
  columns: number;
  nuclei: number;
  members: number;
  reports: number;
  auditLogs: number;
}

export interface DatabaseSnapshotComparison {
  before: DatabaseSnapshotStats;
  after: DatabaseSnapshotStats;
  isLossless: boolean;
  warnings: string[];
}

export interface ImportRowIssue {
  rowNumber: number; // 1-based spreadsheet row (including header -> data starts at 2)
  severity: 'error' | 'warning';
  message: string;
  rawName?: string;
}

export interface ImportPreviewRow {
  rowNumber: number;
  record: ResearchRecord;
  isDuplicate: boolean;
  duplicateReason?: string;
  warnings: string[];
}

export interface ImportPreviewResult {
  fileName: string;
  totalRows: number;
  validRows: ImportPreviewRow[];
  errorRows: ImportRowIssue[];
  warnings: ImportRowIssue[];
  addedInstitutionOptions: StatusOption[];
  addedResearcherOptions: StatusOption[];
  addedColumns: TableColumn[];
}
