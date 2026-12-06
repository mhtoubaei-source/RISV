export type StatusKind = 'institution' | 'researcher' | 'finance';

export interface StatusOption {
  id: string;
  label: string;
  bgColor: string;
  textColor: string;
}

export interface PaymentTransaction {
  id: string;
  amount: number;
  date: string; // ISO date YYYY-MM-DD
  paidTo: string;
  description: string;
  createdAt: string;
}

export interface HistoryEntry {
  id: string;
  timestamp: string; // ISO datetime
  fieldLabel: string;
  previousValue: string;
  newValue: string;
  detail?: string;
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
  payments: PaymentTransaction[];
  notes: string;
  customFields: Record<string, string>;
  history: HistoryEntry[];
  createdAt: string;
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
}

export type SortDirection = 'asc' | 'desc';
export type StatusSortBy = 'stage' | 'dwell';

export interface SortConfig {
  columnKey: string;
  direction: SortDirection;
  statusSortBy?: StatusSortBy;
}
