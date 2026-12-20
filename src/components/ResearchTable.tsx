import React, {useEffect, useRef, useState} from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Bell,
  BellOff,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  History,
  LayoutGrid,
  Pencil,
  Plus,
  TableProperties,
  Trash2,
  Wallet,
} from 'lucide-react';
import {
  ColumnDataType,
  FormulaBarCellTarget,
  ResearchRecord,
  SortConfig,
  StatusKind,
  StatusOption,
  TableColumn,
  TableDensity,
} from '../types/research';
import {
  formatCurrencyToman,
  formatPersianDate,
  generateId,
  toPersianDigits,
} from '../utils/dateAndFormat';
import {getFinancialSummary} from '../utils/finance';
import {evaluateReminder} from '../utils/reminder';
import {getOptionById, getTotalPaid} from '../utils/storageAndFilters';
import {AdvancedStatusCell} from './AdvancedStatusCell';
import {FormulaBarEditor} from './FormulaBarEditor';
import {JalaliDatePicker} from './JalaliDatePicker';

interface ResearchTableProps {
  records: ResearchRecord[];
  totalRecordsCount: number;
  columns: TableColumn[];
  institutionOptions: StatusOption[];
  researcherOptions: StatusOption[];
  financeOptions: StatusOption[];
  tableDensity?: TableDensity;
  sortConfig: SortConfig | null;
  onToggleSort: (columnKey: string) => void;
  onClearSort: () => void;
  onToggleStatusSortBy: () => void;
  onUpdateField: (
    recordId: string,
    field: 'fullName' | 'phone' | 'title' | 'notes',
    value: string,
  ) => void;
  onUpdateCustomField: (recordId: string, columnKey: string, value: string) => void;
  onChangeStatus: (
    recordId: string,
    kind: 'institution' | 'researcher',
    newStatusId: string,
  ) => void;
  onUpdateAssignees: (
    recordId: string,
    kind: 'institution' | 'researcher',
    assignees: string[],
  ) => void;
  onQuickCreateStatusOption: (
    recordId: string,
    kind: 'institution' | 'researcher',
    payload: {label: string; bgColor: string; textColor: string},
  ) => {ok: boolean; message?: string};
  onOpenOptionsManager: (kind: StatusKind, recordId?: string) => void;
  onOpenHistory: (recordId: string) => void;
  onOpenFinance: (recordId: string) => void;
  onOpenReminder: (recordId: string) => void;
  onOpenDelivery: (
    recordId: string,
    sourceKind: 'institution' | 'researcher' | 'manual',
    defaultTitle: string,
    defaultAssignee: string,
  ) => void;
  onDeleteRecord: (recordId: string) => void;
  onAddQuickRecord: (record: ResearchRecord) => void;
  onResetFilters: () => void;
}

interface InlineTextCellProps {
  value: string;
  placeholder: string;
  multiline?: boolean;
  inputType?: ColumnDataType;
  isSelected?: boolean;
  onSelectForFormulaBar?: () => void;
  onSave: (val: string) => void;
  className?: string;
}

const InlineTextCell: React.FC<InlineTextCellProps> = ({
  value,
  placeholder,
  multiline = false,
  inputType = 'text',
  isSelected = false,
  onSelectForFormulaBar,
  onSave,
  className = '',
}) => {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);

  const commit = (overrideVal?: string) => {
    setEditing(false);
    const next = (overrideVal ?? draft).trim();
    if (next !== value.trim()) {
      onSave(next);
    }
  };

  const displayText =
    inputType === 'date' && value ? formatPersianDate(value) : value;

  if (editing) {
    if (inputType === 'date') {
      return (
        <div className="min-w-[145px]">
          <JalaliDatePicker
            value={draft}
            onChange={(iso) => {
              setDraft(iso);
              commit(iso);
            }}
            allowClear
            compact
            ariaLabel="ویرایش تاریخ شمسی سلول"
          />
        </div>
      );
    }

    if (multiline) {
      return (
        <textarea
          autoFocus
          rows={2}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={() => commit()}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              setDraft(value);
              setEditing(false);
            }
          }}
          className="w-full rounded-lg border border-indigo-400 bg-white px-2.5 py-1.5 text-[14px] text-slate-900 focus:outline-none dark:bg-slate-800 dark:text-slate-100"
        />
      );
    }

    const htmlInputType = inputType === 'number' ? 'number' : 'text';

    return (
      <input
        autoFocus
        type={htmlInputType}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={() => commit()}
        onKeyDown={(e) => {
          if (e.key === 'Enter') commit();
          if (e.key === 'Escape') {
            setDraft(value);
            setEditing(false);
          }
        }}
        className="w-full rounded-lg border border-indigo-400 bg-white px-2.5 py-1.5 text-[14px] text-slate-900 focus:outline-none dark:bg-slate-800 dark:text-slate-100"
      />
    );
  }

  return (
    <div
      onClick={() => {
        if (onSelectForFormulaBar) {
          onSelectForFormulaBar();
        } else {
          setDraft(value);
          setEditing(true);
        }
      }}
      onDoubleClick={() => {
        setDraft(value);
        setEditing(true);
      }}
      title="کلیک: نمایش و ویرایش کامل در نوار فرمول | دوبار کلیک: ویرایش سریع داخل سلول"
      className={`group/edit flex cursor-text items-start justify-between gap-1.5 rounded-lg px-1.5 py-1 transition ${
        isSelected
          ? 'bg-indigo-50/80 ring-2 ring-inset ring-indigo-500/70 dark:bg-indigo-950/35 dark:ring-indigo-400/80'
          : 'hover:bg-slate-100/80 dark:hover:bg-slate-800/80'
      } ${className}`}
    >
      <span
        className={`text-[14px] leading-snug whitespace-pre-wrap break-words ${
          value ? 'text-slate-800 dark:text-slate-200' : 'text-slate-400 dark:text-slate-500'
        }`}
      >
        {displayText || placeholder}
      </span>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setDraft(value);
          setEditing(true);
        }}
        title="ویرایش سریع داخل سلول"
        className="mt-0.5 shrink-0 rounded p-0.5 text-slate-300 opacity-0 transition hover:bg-slate-200/70 hover:text-slate-700 group-hover/edit:opacity-100 dark:text-slate-600 dark:hover:bg-slate-700 dark:hover:text-slate-200 cursor-pointer"
      >
        <Pencil className="h-3.5 w-3.5" />
      </button>
    </div>
  );
};

function getCellValue(record: ResearchRecord, target: FormulaBarCellTarget): string {
  if (target.kind === 'core') {
    const field = target.columnKey as 'fullName' | 'phone' | 'title' | 'notes';
    return record[field] ?? '';
  }
  return record.customFields[target.columnKey] ?? '';
}

function renderReminderBadge(
  record: ResearchRecord,
  onOpenReminder: (id: string) => void,
  compact = false,
) {
  const ev = evaluateReminder(record.reminder);
  const baseCls =
    'inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[12px] font-medium transition cursor-pointer whitespace-nowrap';

  let toneCls =
    'border-slate-200 bg-slate-50 text-slate-500 hover:bg-slate-100 hover:text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400 dark:hover:text-slate-200';
  let icon = <Bell className="h-3 w-3 shrink-0" />;

  if (ev.isOverdue) {
    toneCls =
      'border-rose-300 bg-rose-100 text-rose-800 hover:bg-rose-200 dark:border-rose-800 dark:bg-rose-950/80 dark:text-rose-200';
    icon = <Bell className="h-3 w-3 shrink-0 text-rose-600 dark:text-rose-400" />;
  } else if (ev.state === 'upcoming') {
    toneCls =
      'border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 dark:border-indigo-900 dark:bg-indigo-950/60 dark:text-indigo-300';
    icon = <Bell className="h-3 w-3 shrink-0 text-indigo-600 dark:text-indigo-400" />;
  } else if (ev.state === 'completed') {
    toneCls =
      'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:border-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-300';
    icon = <CheckCircle2 className="h-3 w-3 shrink-0 text-emerald-600 dark:text-emerald-400" />;
  } else if (ev.state === 'disabled') {
    toneCls =
      'border-slate-200 bg-slate-100 text-slate-500 hover:bg-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400';
    icon = <BellOff className="h-3 w-3 shrink-0" />;
  }

  const tooltip = ev.dueDate
    ? `${ev.label} — موعد شمسی: ${formatPersianDate(ev.dueDate)}${record.reminder?.note ? ` (${record.reminder.note})` : ''}`
    : 'تنظیم یادآور برای این ردیف';

  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onOpenReminder(record.id);
      }}
      title={tooltip}
      className={`${baseCls} ${toneCls}`}
    >
      {icon}
      <span className="tabular-nums">
        {ev.state === 'none' ? (compact ? 'یادآور' : 'تنظیم یادآور') : ev.label}
      </span>
    </button>
  );
}

export const ResearchTable: React.FC<ResearchTableProps> = ({
  records,
  totalRecordsCount,
  columns,
  institutionOptions,
  researcherOptions,
  financeOptions,
  tableDensity = 'comfortable',
  sortConfig,
  onToggleSort,
  onClearSort,
  onToggleStatusSortBy,
  onUpdateField,
  onUpdateCustomField,
  onChangeStatus,
  onUpdateAssignees,
  onQuickCreateStatusOption,
  onOpenOptionsManager,
  onOpenHistory,
  onOpenFinance,
  onOpenReminder,
  onOpenDelivery,
  onDeleteRecord,
  onAddQuickRecord,
  onResetFilters,
}) => {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [editingNameId, setEditingNameId] = useState<string | null>(null);
  const [nameDraft, setNameDraft] = useState('');
  const [mobileViewMode, setMobileViewMode] = useState<'overview' | 'detailed'>('detailed');

  // Formula Bar State
  const [activeCell, setActiveCell] = useState<FormulaBarCellTarget | null>(null);
  const [formulaDraft, setFormulaDraft] = useState('');
  const [formulaInitial, setFormulaInitial] = useState('');
  const [pendingCell, setPendingCell] = useState<FormulaBarCellTarget | null>(null);

  const isFormulaDirty = Boolean(activeCell) && formulaDraft !== formulaInitial;

  // Keep active formula cell synced if record was deleted or updated externally while clean
  useEffect(() => {
    if (!activeCell) return;
    const rec = records.find((r) => r.id === activeCell.recordId);
    if (!rec) {
      setActiveCell(null);
      setFormulaDraft('');
      setFormulaInitial('');
      setPendingCell(null);
      return;
    }
    if (!isFormulaDirty) {
      const latest = getCellValue(rec, activeCell);
      if (latest !== formulaInitial) {
        setFormulaDraft(latest);
        setFormulaInitial(latest);
      }
    }
  }, [records, activeCell, isFormulaDirty, formulaInitial]);

  const applyCellSelection = (target: FormulaBarCellTarget) => {
    const rec = records.find((r) => r.id === target.recordId);
    const val = rec ? getCellValue(rec, target) : '';
    setActiveCell({
      ...target,
      recordName: rec?.fullName ?? target.recordName,
    });
    setFormulaDraft(val);
    setFormulaInitial(val);
    setPendingCell(null);
  };

  const handleRequestSelectCell = (target: FormulaBarCellTarget) => {
    if (
      activeCell &&
      activeCell.recordId === target.recordId &&
      activeCell.columnKey === target.columnKey
    ) {
      return;
    }
    if (isFormulaDirty) {
      setPendingCell(target);
      return;
    }
    applyCellSelection(target);
  };

  const handleSaveFormulaBar = () => {
    if (!activeCell) return;
    const trimmed = activeCell.kind === 'custom' && activeCell.dataType === 'date'
      ? formulaDraft
      : formulaDraft;
    if (activeCell.kind === 'core') {
      const field = activeCell.columnKey as 'fullName' | 'phone' | 'title' | 'notes';
      onUpdateField(activeCell.recordId, field, trimmed);
    } else {
      onUpdateCustomField(activeCell.recordId, activeCell.columnKey, trimmed);
    }
    setFormulaInitial(trimmed);
  };

  const handleCancelFormulaBar = () => {
    setFormulaDraft(formulaInitial);
    setPendingCell(null);
  };

  const handleResolvePendingSwitch = (action: 'save' | 'discard' | 'stay') => {
    if (!pendingCell) return;
    if (action === 'stay') {
      setPendingCell(null);
      return;
    }
    if (action === 'save') {
      handleSaveFormulaBar();
    }
    applyCellSelection(pendingCell);
  };

  const isCellSelected = (recordId: string, columnKey: string) =>
    activeCell?.recordId === recordId && activeCell?.columnKey === columnKey;

  // Bottom Quick-Add Row State
  const [quickName, setQuickName] = useState('');
  const [quickPhone, setQuickPhone] = useState('');
  const [quickTitle, setQuickTitle] = useState('');
  const [quickInstId, setQuickInstId] = useState('');
  const [quickResId, setQuickResId] = useState('');
  const [quickFinId, setQuickFinId] = useState('');
  const [quickNotes, setQuickNotes] = useState('');
  const [quickCustom, setQuickCustom] = useState<Record<string, string>>({});
  const quickNameInputRef = useRef<HTMLInputElement>(null);

  const visibleColumns = columns.filter((col) => col.visible);
  const cellPy = tableDensity === 'compact' ? 'py-2' : 'py-3';

  const effectiveInstId = institutionOptions.some((o) => o.id === quickInstId)
    ? quickInstId
    : (institutionOptions[0]?.id ?? 'inst_awaiting_paper');
  const effectiveResId = researcherOptions.some((o) => o.id === quickResId)
    ? quickResId
    : (researcherOptions[0]?.id ?? 'res_delivered');
  const effectiveFinId = financeOptions.some((o) => o.id === quickFinId)
    ? quickFinId
    : (financeOptions[0]?.id ?? 'fin_unpaid');

  const handleCopyPhone = (recordId: string, phone: string) => {
    if (!phone) return;
    navigator.clipboard?.writeText(phone).catch(() => {});
    setCopiedId(recordId);
    setTimeout(() => setCopiedId((prev) => (prev === recordId ? null : prev)), 1500);
  };

  const handleCommitQuickRow = () => {
    if (!quickName.trim() && !quickTitle.trim()) {
      quickNameInputRef.current?.focus();
      return;
    }
    const now = new Date().toISOString();
    const instLabel = getOptionById(institutionOptions, effectiveInstId)?.label ?? '';

    const newRecord: ResearchRecord = {
      id: generateId('rec'),
      fullName: quickName.trim() || 'پژوهشگر جدید',
      phone: quickPhone.trim(),
      title: quickTitle.trim() || 'بدون عنوان',
      institutionStatusId: effectiveInstId,
      institutionAssignees: [],
      institutionStatusChangedAt: now,
      researcherStatusId: effectiveResId,
      researcherAssignees: [],
      researcherStatusChangedAt: now,
      financialStatusId: effectiveFinId,
      payments: [],
      notes: quickNotes.trim(),
      customFields: {...quickCustom},
      deliveryEvents: [],
      createdAt: now,
      history: [
        {
          id: generateId('h'),
          timestamp: now,
          fieldLabel: 'ثبت سریع از پایین جدول',
          previousValue: '—',
          newValue: instLabel,
        },
      ],
    };

    onAddQuickRecord(newRecord);
    setQuickName('');
    setQuickPhone('');
    setQuickTitle('');
    setQuickNotes('');
    setQuickCustom({});
    setTimeout(() => quickNameInputRef.current?.focus(), 20);
  };

  const handleQuickKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleCommitQuickRow();
    }
  };

  const isFilteredEmpty = records.length === 0 && totalRecordsCount > 0;

  return (
    <div className="flex flex-1 min-h-0 flex-col gap-3 text-[14px]">
      {/* Dedicated Excel-Like Formula Bar / Full-Text Cell Editor */}
      <FormulaBarEditor
        target={activeCell}
        draft={formulaDraft}
        isDirty={isFormulaDirty}
        pendingTarget={pendingCell}
        onDraftChange={setFormulaDraft}
        onSave={handleSaveFormulaBar}
        onCancel={handleCancelFormulaBar}
        onClearSelection={() => {
          if (isFormulaDirty) {
            setPendingCell(null);
            setFormulaDraft(formulaInitial);
          }
          setActiveCell(null);
          setFormulaDraft('');
          setFormulaInitial('');
        }}
        onResolvePendingSwitch={handleResolvePendingSwitch}
      />

      {/* Mobile View Mode Switcher (Overview Table vs Detailed Cards) */}
      <div className="flex items-center justify-between gap-2 md:hidden">
        <div className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900">
          <button
            type="button"
            onClick={() => setMobileViewMode('overview')}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[14px] font-medium transition cursor-pointer ${
              mobileViewMode === 'overview'
                ? 'bg-accent text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            <TableProperties className="h-4 w-4" />
            <span>نمای کلی (جدول)</span>
          </button>
          <button
            type="button"
            onClick={() => setMobileViewMode('detailed')}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[14px] font-medium transition cursor-pointer ${
              mobileViewMode === 'detailed'
                ? 'bg-accent text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            <LayoutGrid className="h-4 w-4" />
            <span>نمای جزئی (کارت)</span>
          </button>
        </div>

        <span className="text-[14px] font-medium text-slate-500 tabular-nums dark:text-slate-400">
          {toPersianDigits(records.length)} مورد
        </span>
      </div>

      {/* Mobile Sort Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 md:hidden">
        <div className="flex flex-1 items-center gap-1.5">
          <select
            value={sortConfig?.columnKey ?? ''}
            onChange={(e) => {
              const key = e.target.value;
              if (!key) {
                onClearSort();
              } else {
                onToggleSort(key);
              }
            }}
            className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-[14px] text-slate-700 focus:outline-none dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
          >
            <option value="">مرتب‌سازی: ترتیب پیش‌فرض</option>
            {visibleColumns.map((col) => (
              <option key={col.id} value={col.key}>
                مرتب‌سازی بر اساس {col.label}
              </option>
            ))}
          </select>

          {sortConfig && (
            <button
              type="button"
              onClick={() => onToggleSort(sortConfig.columnKey)}
              className="flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-[14px] font-medium text-slate-800 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 cursor-pointer"
              title="تغییر جهت یا بازگشت به حالت اولیه"
            >
              {sortConfig.direction === 'asc' ? (
                <>
                  <ArrowUp className="h-4 w-4 text-accent dark:text-indigo-400" />
                  <span>صعودی</span>
                </>
              ) : (
                <>
                  <ArrowDown className="h-4 w-4 text-accent dark:text-indigo-400" />
                  <span>نزولی</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {/* Filter-empty Notice */}
      {isFilteredEmpty && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-[14px] text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
          <span>موردی مطابق فیلتر یا جستجوی فعلی یافت نشد.</span>
          <button
            type="button"
            onClick={onResetFilters}
            className="rounded-lg bg-amber-900 px-3 py-1.5 text-[14px] font-semibold text-white hover:bg-amber-800 cursor-pointer"
          >
            نمایش همه موارد
          </button>
        </div>
      )}

      {/* Desktop Data Grid: Full-Viewport Bounded Scroll Container with Frozen Top Header + Frozen Right Name Column */}
      <div className="hidden md:flex flex-1 min-h-[240px] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="table-scroll-viewport flex-1 min-h-0 overflow-auto">
          <table className="w-full border-separate border-spacing-0 text-right text-[14px]">
            <thead>
              <tr className="text-[14px] font-semibold text-slate-700 dark:text-slate-200">
                <th className="sticky top-0 right-0 z-30 w-11 min-w-[44px] max-w-[44px] border-b border-l border-slate-200 bg-slate-100 px-2 py-3.5 text-center dark:border-slate-700 dark:bg-slate-800">
                  #
                </th>
                {visibleColumns.map((col) => {
                  const isSorted = sortConfig?.columnKey === col.key;
                  const isStatusCol =
                    col.key === 'institutionStatus' || col.key === 'researcherStatus';
                  const isFrozenName = col.key === 'fullName';

                  return (
                    <th
                      key={col.id}
                      className={`sticky top-0 border-b border-slate-200 px-3.5 py-3 whitespace-nowrap dark:border-slate-700 ${
                        isFrozenName
                          ? 'right-[44px] z-30 min-w-[225px] border-l border-slate-200 dark:border-slate-700 shadow-[-3px_0_8px_-3px_rgba(15,23,42,0.08)]'
                          : 'z-20'
                      } ${col.key === 'title' ? 'min-w-[240px]' : ''} ${
                        col.key === 'notes' ? 'min-w-[210px]' : ''
                      } ${
                        isSorted
                          ? 'bg-slate-200/95 text-slate-900 dark:bg-slate-700 dark:text-white'
                          : 'bg-slate-100 dark:bg-slate-800'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => onToggleSort(col.key)}
                          title={
                            isSorted
                              ? sortConfig.direction === 'asc'
                                ? 'مرتب‌سازی صعودی (کلیک برای نزولی)'
                                : 'مرتب‌سازی نزولی (کلیک برای بازگشت به ترتیب اولیه)'
                              : 'مرتب‌سازی ستون (صعودی / نزولی / پیش‌فرض)'
                          }
                          className="group/th flex flex-1 items-center gap-1.5 text-right text-[14px] transition hover:text-slate-900 dark:hover:text-white cursor-pointer"
                        >
                          <span>{col.label}</span>
                          {isSorted ? (
                            sortConfig.direction === 'asc' ? (
                              <ArrowUp className="h-4 w-4 shrink-0 text-accent dark:text-indigo-400" />
                            ) : (
                              <ArrowDown className="h-4 w-4 shrink-0 text-accent dark:text-indigo-400" />
                            )
                          ) : (
                            <ArrowUpDown className="h-4 w-4 shrink-0 text-slate-400 opacity-0 transition group-hover/th:opacity-75" />
                          )}
                        </button>

                        {isSorted && isStatusCol && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onToggleStatusSortBy();
                            }}
                            title="تغییر معیار مرتب‌سازی: ترتیب مراحل یا موعد یادآور"
                            className="rounded border border-slate-300 bg-white px-2 py-0.5 text-[12px] font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200 cursor-pointer"
                          >
                            {sortConfig.statusSortBy === 'dwell' ? 'موعد یادآور' : 'ترتیب مراحل'}
                          </button>
                        )}
                      </div>
                    </th>
                  );
                })}
                <th className="sticky top-0 z-20 w-20 border-b border-slate-200 bg-slate-100 px-3 py-3.5 text-center dark:border-slate-700 dark:bg-slate-800">
                  عملیات
                </th>
              </tr>
            </thead>

            <tbody>
              {records.length === 0 && !isFilteredEmpty && (
                <tr>
                  <td
                    colSpan={visibleColumns.length + 2}
                    className="border-b border-slate-100 px-4 py-10 text-center text-[14px] text-slate-400 dark:border-slate-800 dark:text-slate-500"
                  >
                    جدول در حال حاضر خالی است. می‌توانید ردیف اول را مستقیم از ردیف پایین جدول اضافه کنید یا فایل اکسل وارد نمایید.
                  </td>
                </tr>
              )}

              {records.map((rec, index) => {
                const reminderEval = evaluateReminder(rec.reminder);
                const isOverdue = reminderEval.isOverdue;
                const finOpt =
                  getOptionById(financeOptions, rec.financialStatusId) ?? financeOptions[0];
                const totalPaid = getTotalPaid(rec);
                const frozenCellBg = isOverdue
                  ? 'bg-[#FFF1F2] group-hover/row:bg-[#FFE4E6] dark:bg-[#24131B] dark:group-hover/row:bg-[#2E1722] shadow-[inset_-3px_0_0_#E11D48]'
                  : 'bg-white group-hover/row:bg-slate-50 dark:bg-slate-900 dark:group-hover/row:bg-slate-800';

                return (
                  <tr
                    key={rec.id}
                    className={`group/row align-top transition ${
                      isOverdue
                        ? 'bg-[#FFF1F2] hover:bg-[#FFE4E6] dark:bg-[#24131B] dark:hover:bg-[#2E1722]'
                        : 'bg-white hover:bg-slate-50 dark:bg-slate-900 dark:hover:bg-slate-800/50'
                    }`}
                  >
                    <td
                      className={`sticky right-0 z-10 w-11 min-w-[44px] max-w-[44px] border-b border-l border-slate-100 px-2 ${cellPy} text-center text-[14px] font-medium text-slate-400 tabular-nums dark:border-slate-800 ${frozenCellBg}`}
                    >
                      {toPersianDigits(index + 1)}
                    </td>

                    {visibleColumns.map((col) => {
                      if (col.key === 'fullName') {
                        const selected = isCellSelected(rec.id, 'fullName');
                        return (
                          <td
                            key={col.id}
                            className={`sticky right-[44px] z-10 min-w-[225px] border-b border-l border-slate-200 px-3 ${cellPy} dark:border-slate-700/80 shadow-[-3px_0_8px_-3px_rgba(15,23,42,0.08)] ${
                              isOverdue
                                ? 'bg-[#FFF1F2] group-hover/row:bg-[#FFE4E6] dark:bg-[#24131B] dark:group-hover/row:bg-[#2E1722]'
                                : 'bg-white group-hover/row:bg-slate-50 dark:bg-slate-900 dark:group-hover/row:bg-slate-800'
                            }`}
                          >
                            {editingNameId === rec.id ? (
                              <input
                                autoFocus
                                type="text"
                                value={nameDraft}
                                onChange={(e) => setNameDraft(e.target.value)}
                                onBlur={() => {
                                  if (nameDraft.trim()) {
                                    onUpdateField(rec.id, 'fullName', nameDraft.trim());
                                  }
                                  setEditingNameId(null);
                                }}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    if (nameDraft.trim()) {
                                      onUpdateField(rec.id, 'fullName', nameDraft.trim());
                                    }
                                    setEditingNameId(null);
                                  } else if (e.key === 'Escape') {
                                    setEditingNameId(null);
                                  }
                                }}
                                className="w-full rounded-lg border border-indigo-400 bg-white px-2.5 py-1 text-[14px] font-semibold text-slate-900 focus:outline-none dark:bg-slate-800 dark:text-slate-100"
                              />
                            ) : (
                              <div className="space-y-1.5">
                                <div
                                  onClick={() =>
                                    handleRequestSelectCell({
                                      recordId: rec.id,
                                      columnKey: 'fullName',
                                      kind: 'core',
                                      fieldLabel: col.label,
                                      recordName: rec.fullName,
                                      dataType: 'text',
                                    })
                                  }
                                  className={`flex items-start justify-between gap-1.5 rounded-md px-1 py-0.5 cursor-pointer ${
                                    selected
                                      ? 'bg-indigo-50 ring-2 ring-inset ring-indigo-500/70 dark:bg-indigo-950/40'
                                      : ''
                                  }`}
                                >
                                  <span className="text-[14px] font-semibold text-slate-900 dark:text-slate-100 leading-snug">
                                    {rec.fullName}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setNameDraft(rec.fullName);
                                      setEditingNameId(rec.id);
                                    }}
                                    title="ویرایش سریع نام"
                                    className="rounded p-1 text-slate-300 hover:bg-slate-200/70 hover:text-slate-700 dark:text-slate-600 dark:hover:bg-slate-700 dark:hover:text-slate-200 cursor-pointer"
                                  >
                                    <Pencil className="h-3.5 w-3.5" />
                                  </button>
                                </div>

                                <div className="flex flex-wrap items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => onOpenHistory(rec.id)}
                                    title="مشاهده سوابق، تحویل ارزیابی‌ها و تاریخچه تغییرات"
                                    className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[12px] text-slate-600 transition hover:bg-indigo-50 hover:text-indigo-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:text-indigo-300 cursor-pointer"
                                  >
                                    <History className="h-3 w-3 shrink-0" />
                                    <span className="tabular-nums">
                                      {toPersianDigits(rec.history.length)} سابقه
                                    </span>
                                  </button>
                                  {renderReminderBadge(rec, onOpenReminder, true)}
                                </div>
                              </div>
                            )}
                          </td>
                        );
                      }

                      if (col.key === 'phone') {
                        return (
                          <td
                            key={col.id}
                            className={`border-b border-slate-100 px-3.5 ${cellPy} whitespace-nowrap dark:border-slate-800`}
                          >
                            <div className="flex items-center gap-1.5">
                              <div className="min-w-[120px]">
                                <InlineTextCell
                                  value={rec.phone}
                                  placeholder="ثبت شماره..."
                                  isSelected={isCellSelected(rec.id, 'phone')}
                                  onSelectForFormulaBar={() =>
                                    handleRequestSelectCell({
                                      recordId: rec.id,
                                      columnKey: 'phone',
                                      kind: 'core',
                                      fieldLabel: col.label,
                                      recordName: rec.fullName,
                                      dataType: 'text',
                                    })
                                  }
                                  onSave={(val) => onUpdateField(rec.id, 'phone', val)}
                                  className="tabular-nums font-mono text-left"
                                />
                              </div>
                              {rec.phone && (
                                <button
                                  type="button"
                                  onClick={() => handleCopyPhone(rec.id, rec.phone)}
                                  title="کپی سریع شماره"
                                  className={`rounded-md border px-2 py-1 text-[14px] transition cursor-pointer ${
                                    copiedId === rec.id
                                      ? 'border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                                      : 'border-slate-200 bg-white text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                                  }`}
                                >
                                  {copiedId === rec.id ? (
                                    <Check className="h-3.5 w-3.5" />
                                  ) : (
                                    <Copy className="h-3.5 w-3.5" />
                                  )}
                                </button>
                              )}
                            </div>
                          </td>
                        );
                      }

                      if (col.key === 'title') {
                        return (
                          <td
                            key={col.id}
                            className={`border-b border-slate-100 px-3.5 ${cellPy} min-w-[240px] max-w-[320px] dark:border-slate-800`}
                          >
                            <InlineTextCell
                              value={rec.title}
                              placeholder="عنوان پژوهش را وارد کنید..."
                              multiline
                              isSelected={isCellSelected(rec.id, 'title')}
                              onSelectForFormulaBar={() =>
                                handleRequestSelectCell({
                                  recordId: rec.id,
                                  columnKey: 'title',
                                  kind: 'core',
                                  fieldLabel: col.label,
                                  recordName: rec.fullName,
                                  dataType: 'text',
                                })
                              }
                              onSave={(val) => onUpdateField(rec.id, 'title', val)}
                            />
                          </td>
                        );
                      }

                      if (col.key === 'institutionStatus') {
                        return (
                          <td
                            key={col.id}
                            className={`border-b border-slate-100 px-3.5 ${cellPy} dark:border-slate-800`}
                          >
                            <AdvancedStatusCell
                              currentOptionId={rec.institutionStatusId}
                              options={institutionOptions}
                              assignees={rec.institutionAssignees}
                              onSelectStatus={(id) => onChangeStatus(rec.id, 'institution', id)}
                              onUpdateAssignees={(names) =>
                                onUpdateAssignees(rec.id, 'institution', names)
                              }
                              onQuickCreateOption={(payload) =>
                                onQuickCreateStatusOption(rec.id, 'institution', payload)
                              }
                              onOpenOptionsManager={() =>
                                onOpenOptionsManager('institution', rec.id)
                              }
                              onOpenDelivery={(defaultTitle, defaultAssignee) =>
                                onOpenDelivery(
                                  rec.id,
                                  'institution',
                                  defaultTitle,
                                  defaultAssignee,
                                )
                              }
                            />
                          </td>
                        );
                      }

                      if (col.key === 'researcherStatus') {
                        return (
                          <td
                            key={col.id}
                            className={`border-b border-slate-100 px-3.5 ${cellPy} dark:border-slate-800`}
                          >
                            <AdvancedStatusCell
                              currentOptionId={rec.researcherStatusId}
                              options={researcherOptions}
                              assignees={rec.researcherAssignees}
                              onSelectStatus={(id) => onChangeStatus(rec.id, 'researcher', id)}
                              onUpdateAssignees={(names) =>
                                onUpdateAssignees(rec.id, 'researcher', names)
                              }
                              onQuickCreateOption={(payload) =>
                                onQuickCreateStatusOption(rec.id, 'researcher', payload)
                              }
                              onOpenOptionsManager={() =>
                                onOpenOptionsManager('researcher', rec.id)
                              }
                              onOpenDelivery={(defaultTitle, defaultAssignee) =>
                                onOpenDelivery(
                                  rec.id,
                                  'researcher',
                                  defaultTitle,
                                  defaultAssignee,
                                )
                              }
                            />
                          </td>
                        );
                      }

                      if (col.key === 'finance') {
                        const finSummary = getFinancialSummary(rec, financeOptions);
                        return (
                          <td
                            key={col.id}
                            className={`border-b border-slate-100 px-3.5 ${cellPy} whitespace-nowrap dark:border-slate-800`}
                          >
                            <button
                              type="button"
                              onClick={() => onOpenFinance(rec.id)}
                              title={finSummary.statusMismatchWarning || 'مدیریت مالی و تراکنش‌ها'}
                              className="group/fin flex flex-col items-start gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-right transition hover:border-slate-300 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700/70 cursor-pointer"
                            >
                              <span
                                className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[14px] font-medium"
                                style={{
                                  backgroundColor: finOpt?.bgColor ?? '#F1F5F9',
                                  color: finOpt?.textColor ?? '#475569',
                                }}
                              >
                                <Wallet className="h-3.5 w-3.5 opacity-80" />
                                <span>{finOpt?.label ?? 'بدون پرداخت'}</span>
                                {finSummary.statusMismatchWarning && (
                                  <AlertTriangle className="h-3.5 w-3.5 text-amber-600 shrink-0" />
                                )}
                              </span>
                              <span className="text-[14px] font-semibold text-slate-700 dark:text-slate-200 tabular-nums">
                                {totalPaid > 0
                                  ? formatCurrencyToman(totalPaid)
                                  : `${toPersianDigits(0)} تومان`}
                              </span>
                              {finSummary.remainingAmount !== undefined && (
                                <span
                                  className={`text-[14px] tabular-nums ${
                                    finSummary.overpaidAmount > 0
                                      ? 'text-indigo-600 dark:text-indigo-400'
                                      : finSummary.remainingAmount === 0
                                        ? 'text-emerald-600 dark:text-emerald-400'
                                        : 'text-rose-600 dark:text-rose-400'
                                  }`}
                                >
                                  {finSummary.overpaidAmount > 0
                                    ? `مازاد: ${formatCurrencyToman(finSummary.overpaidAmount)}`
                                    : `مانده: ${formatCurrencyToman(finSummary.remainingAmount)}`}
                                </span>
                              )}
                            </button>
                          </td>
                        );
                      }

                      if (col.key === 'notes') {
                        return (
                          <td
                            key={col.id}
                            className={`border-b border-slate-100 px-3.5 ${cellPy} min-w-[210px] max-w-[270px] dark:border-slate-800`}
                          >
                            <InlineTextCell
                              value={rec.notes}
                              placeholder="افزودن نکته یا توضیح..."
                              multiline
                              isSelected={isCellSelected(rec.id, 'notes')}
                              onSelectForFormulaBar={() =>
                                handleRequestSelectCell({
                                  recordId: rec.id,
                                  columnKey: 'notes',
                                  kind: 'core',
                                  fieldLabel: col.label,
                                  recordName: rec.fullName,
                                  dataType: 'text',
                                })
                              }
                              onSave={(val) => onUpdateField(rec.id, 'notes', val)}
                            />
                          </td>
                        );
                      }

                      return (
                        <td
                          key={col.id}
                          className={`border-b border-slate-100 px-3.5 ${cellPy} min-w-[165px] dark:border-slate-800`}
                        >
                          <InlineTextCell
                            value={rec.customFields[col.key] ?? ''}
                            placeholder="وارد کردن مقدار..."
                            inputType={col.dataType ?? 'text'}
                            isSelected={isCellSelected(rec.id, col.key)}
                            onSelectForFormulaBar={() =>
                              handleRequestSelectCell({
                                recordId: rec.id,
                                columnKey: col.key,
                                kind: 'custom',
                                fieldLabel: col.label,
                                recordName: rec.fullName,
                                dataType: col.dataType ?? 'text',
                              })
                            }
                            onSave={(val) => onUpdateCustomField(rec.id, col.key, val)}
                          />
                        </td>
                      );
                    })}

                    <td
                      className={`border-b border-slate-100 px-3 ${cellPy} text-center dark:border-slate-800`}
                    >
                      <button
                        type="button"
                        onClick={() => onDeleteRecord(rec.id)}
                        title="حذف ردیف پژوهش"
                        className="rounded-lg p-1.5 text-slate-300 transition hover:bg-rose-50 hover:text-rose-600 dark:text-slate-600 dark:hover:bg-rose-950/60 dark:hover:text-rose-400 cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>

            {/* Bottom Inline Quick-Add Row Aligned Under Every Column */}
            <tfoot>
              <tr className="bg-slate-50/95 dark:bg-slate-800/80 text-[14px]">
                <td className="sticky right-0 z-10 w-11 min-w-[44px] max-w-[44px] border-t-2 border-l border-slate-200 bg-slate-50 px-2 py-3 text-center dark:border-slate-700 dark:bg-slate-800">
                  <Plus className="mx-auto h-4 w-4 text-slate-500" />
                </td>

                {visibleColumns.map((col) => {
                  if (col.key === 'fullName') {
                    return (
                      <td
                        key={col.id}
                        className="sticky right-[44px] z-10 border-t-2 border-l border-slate-200 bg-slate-50 px-2.5 py-2.5 dark:border-slate-700 dark:bg-slate-800 shadow-[-3px_0_8px_-3px_rgba(15,23,42,0.08)]"
                      >
                        <input
                          ref={quickNameInputRef}
                          type="text"
                          value={quickName}
                          onChange={(e) => setQuickName(e.target.value)}
                          onKeyDown={handleQuickKeyDown}
                          placeholder="+ نام پژوهشگر جدید..."
                          className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[14px] text-slate-900 placeholder:text-slate-400 focus:border-slate-400 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                        />
                      </td>
                    );
                  }

                  if (col.key === 'phone') {
                    return (
                      <td
                        key={col.id}
                        className="border-t-2 border-slate-200 px-2.5 py-2.5 dark:border-slate-700"
                      >
                        <input
                          type="text"
                          value={quickPhone}
                          onChange={(e) => setQuickPhone(e.target.value)}
                          onKeyDown={handleQuickKeyDown}
                          placeholder="0912..."
                          className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[14px] font-mono tabular-nums text-slate-900 placeholder:text-slate-400 focus:border-slate-400 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                        />
                      </td>
                    );
                  }

                  if (col.key === 'title') {
                    return (
                      <td
                        key={col.id}
                        className="border-t-2 border-slate-200 px-2.5 py-2.5 dark:border-slate-700"
                      >
                        <input
                          type="text"
                          value={quickTitle}
                          onChange={(e) => setQuickTitle(e.target.value)}
                          onKeyDown={handleQuickKeyDown}
                          placeholder="عنوان پژوهش..."
                          className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[14px] text-slate-900 placeholder:text-slate-400 focus:border-slate-400 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                        />
                      </td>
                    );
                  }

                  if (col.key === 'institutionStatus') {
                    return (
                      <td
                        key={col.id}
                        className="border-t-2 border-slate-200 px-2.5 py-2.5 dark:border-slate-700"
                      >
                        <select
                          value={effectiveInstId}
                          onChange={(e) => setQuickInstId(e.target.value)}
                          className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[14px] text-slate-800 focus:border-slate-400 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                        >
                          {institutionOptions.map((o) => (
                            <option key={o.id} value={o.id}>
                              {o.label}
                            </option>
                          ))}
                        </select>
                      </td>
                    );
                  }

                  if (col.key === 'researcherStatus') {
                    return (
                      <td
                        key={col.id}
                        className="border-t-2 border-slate-200 px-2.5 py-2.5 dark:border-slate-700"
                      >
                        <select
                          value={effectiveResId}
                          onChange={(e) => setQuickResId(e.target.value)}
                          className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[14px] text-slate-800 focus:border-slate-400 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                        >
                          {researcherOptions.map((o) => (
                            <option key={o.id} value={o.id}>
                              {o.label}
                            </option>
                          ))}
                        </select>
                      </td>
                    );
                  }

                  if (col.key === 'finance') {
                    return (
                      <td
                        key={col.id}
                        className="border-t-2 border-slate-200 px-2.5 py-2.5 dark:border-slate-700"
                      >
                        <select
                          value={effectiveFinId}
                          onChange={(e) => setQuickFinId(e.target.value)}
                          className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[14px] text-slate-800 focus:border-slate-400 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                        >
                          {financeOptions.map((o) => (
                            <option key={o.id} value={o.id}>
                              {o.label}
                            </option>
                          ))}
                        </select>
                      </td>
                    );
                  }

                  if (col.key === 'notes') {
                    return (
                      <td
                        key={col.id}
                        className="border-t-2 border-slate-200 px-2.5 py-2.5 dark:border-slate-700"
                      >
                        <input
                          type="text"
                          value={quickNotes}
                          onChange={(e) => setQuickNotes(e.target.value)}
                          onKeyDown={handleQuickKeyDown}
                          placeholder="توضیحات..."
                          className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[14px] text-slate-900 placeholder:text-slate-400 focus:border-slate-400 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                        />
                      </td>
                    );
                  }

                  if (col.dataType === 'date') {
                    return (
                      <td
                        key={col.id}
                        className="border-t-2 border-slate-200 px-2.5 py-2.5 dark:border-slate-700"
                      >
                        <JalaliDatePicker
                          value={quickCustom[col.key] ?? ''}
                          onChange={(iso) =>
                            setQuickCustom((prev) => ({...prev, [col.key]: iso}))
                          }
                          allowClear
                          compact
                          placeholder="تاریخ شمسی..."
                          ariaLabel={`تاریخ شمسی ${col.label}`}
                          inputClassName="bg-white dark:bg-slate-900"
                        />
                      </td>
                    );
                  }

                  return (
                    <td
                      key={col.id}
                      className="border-t-2 border-slate-200 px-2.5 py-2.5 dark:border-slate-700"
                    >
                      <input
                        type={col.dataType === 'number' ? 'number' : 'text'}
                        value={quickCustom[col.key] ?? ''}
                        onChange={(e) =>
                          setQuickCustom((prev) => ({...prev, [col.key]: e.target.value}))
                        }
                        onKeyDown={handleQuickKeyDown}
                        placeholder={`${col.label}...`}
                        className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[14px] text-slate-900 placeholder:text-slate-400 focus:border-slate-400 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                      />
                    </td>
                  );
                })}

                <td className="border-t-2 border-slate-200 px-2.5 py-2.5 text-center dark:border-slate-700">
                  <button
                    type="button"
                    onClick={handleCommitQuickRow}
                    title="افزودن ردیف در پایین جدول (Enter)"
                    className="inline-flex items-center justify-center gap-1 rounded-lg bg-accent px-3 py-1.5 text-[14px] font-semibold text-white whitespace-nowrap cursor-pointer"
                  >
                    <Plus className="h-4 w-4" />
                    <span>ثبت</span>
                  </button>
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      {/* Mobile Overview Table Mode (< md && mobileViewMode === 'overview') */}
      {mobileViewMode === 'overview' && (
        <div className="md:hidden overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <div className="table-scroll-viewport max-h-[65vh] overflow-auto">
            <table className="w-full border-separate border-spacing-0 text-right text-[14px]">
              <thead>
                <tr className="text-[14px] text-slate-600 dark:text-slate-300">
                  {(
                    [
                      {key: 'fullName', label: 'نام پژوهشگر', sticky: true},
                      {key: 'title', label: 'عنوان پژوهش', minW: 'min-w-[170px]'},
                      {key: 'institutionStatus', label: 'وضعیت مؤسسه'},
                      {key: 'researcherStatus', label: 'وضعیت پژوهشگر'},
                      {key: 'finance', label: 'مالی'},
                    ] as Array<{key: string; label: string; sticky?: boolean; minW?: string}>
                  ).map((mCol) => {
                    const active = sortConfig?.columnKey === mCol.key;
                    return (
                      <th
                        key={mCol.key}
                        className={`sticky top-0 border-b border-slate-200 bg-slate-100 px-3 py-2.5 font-semibold whitespace-nowrap dark:border-slate-700 dark:bg-slate-800 ${
                          mCol.sticky
                            ? 'right-0 z-30 border-l border-slate-200 dark:border-slate-700 shadow-[-2px_0_6px_-2px_rgba(0,0,0,0.08)]'
                            : 'z-20'
                        } ${mCol.minW ?? ''}`}
                      >
                        <button
                          type="button"
                          onClick={() => onToggleSort(mCol.key)}
                          className="flex items-center gap-1 text-right text-[14px] cursor-pointer"
                        >
                          <span>{mCol.label}</span>
                          {active &&
                            (sortConfig.direction === 'asc' ? (
                              <ArrowUp className="h-3.5 w-3.5 text-accent dark:text-indigo-400 shrink-0" />
                            ) : (
                              <ArrowDown className="h-3.5 w-3.5 text-accent dark:text-indigo-400 shrink-0" />
                            ))}
                        </button>
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody>
                {records.length === 0 && !isFilteredEmpty && (
                  <tr>
                    <td colSpan={5} className="px-3 py-6 text-center text-[14px] text-slate-400">
                      جدول خالی است — از فرم پایین جدول برای افزودن استفاده کنید.
                    </td>
                  </tr>
                )}
                {records.map((rec) => {
                  const instOpt = getOptionById(institutionOptions, rec.institutionStatusId);
                  const resOpt = getOptionById(researcherOptions, rec.researcherStatusId);
                  const finOpt = getOptionById(financeOptions, rec.financialStatusId);
                  const isOverdue = evaluateReminder(rec.reminder).isOverdue;
                  const totalPaid = getTotalPaid(rec);

                  return (
                    <tr
                      key={rec.id}
                      className={
                        isOverdue
                          ? 'bg-[#FFF1F2] dark:bg-[#24131B]'
                          : 'hover:bg-slate-50/70 dark:hover:bg-slate-800/40'
                      }
                    >
                      <td
                        className={`sticky right-0 z-10 border-b border-l border-slate-100 px-3 py-2 font-semibold text-slate-900 dark:border-slate-800 dark:text-slate-100 whitespace-nowrap shadow-[-2px_0_6px_-2px_rgba(0,0,0,0.06)] ${
                          isOverdue
                            ? 'bg-[#FFF1F2] shadow-[inset_-3px_0_0_#E11D48] dark:bg-[#24131B]'
                            : 'bg-white dark:bg-slate-900'
                        }`}
                      >
                        <div className="flex flex-col items-start gap-1">
                          <button
                            type="button"
                            onClick={() => onOpenHistory(rec.id)}
                            className="text-right text-[14px] underline decoration-slate-300 underline-offset-2"
                          >
                            {rec.fullName}
                          </button>
                          {renderReminderBadge(rec, onOpenReminder, true)}
                        </div>
                      </td>
                      <td
                        onClick={() =>
                          handleRequestSelectCell({
                            recordId: rec.id,
                            columnKey: 'title',
                            kind: 'core',
                            fieldLabel: 'عنوان پژوهش',
                            recordName: rec.fullName,
                            dataType: 'text',
                          })
                        }
                        className="border-b border-slate-100 px-3 py-2.5 text-[14px] text-slate-700 dark:border-slate-800 dark:text-slate-300 max-w-[200px] truncate cursor-pointer"
                      >
                        {rec.title}
                      </td>
                      <td className="border-b border-slate-100 px-3 py-2.5 whitespace-nowrap dark:border-slate-800">
                        <span
                          className="inline-block rounded px-2 py-0.5 text-[14px] font-medium"
                          style={{
                            backgroundColor: instOpt?.bgColor ?? '#E2E8F0',
                            color: instOpt?.textColor ?? '#1E293B',
                          }}
                        >
                          {instOpt?.label}
                        </span>
                      </td>
                      <td className="border-b border-slate-100 px-3 py-2.5 whitespace-nowrap dark:border-slate-800">
                        <span
                          className="inline-block rounded px-2 py-0.5 text-[14px] font-medium"
                          style={{
                            backgroundColor: resOpt?.bgColor ?? '#E2E8F0',
                            color: resOpt?.textColor ?? '#1E293B',
                          }}
                        >
                          {resOpt?.label}
                        </span>
                      </td>
                      <td className="border-b border-slate-100 px-3 py-2.5 whitespace-nowrap dark:border-slate-800">
                        <button
                          type="button"
                          onClick={() => onOpenFinance(rec.id)}
                          className="inline-flex items-center gap-1 rounded px-2 py-0.5 text-[14px] font-medium"
                          style={{
                            backgroundColor: finOpt?.bgColor ?? '#F1F5F9',
                            color: finOpt?.textColor ?? '#475569',
                          }}
                        >
                          <span>{finOpt?.label}</span>
                          {totalPaid > 0 && (
                            <span className="tabular-nums opacity-80">
                              ({toPersianDigits(Math.round(totalPaid / 1000))}هـ)
                            </span>
                          )}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="border-t border-slate-100 bg-slate-50/70 px-3 py-2 text-[14px] text-slate-500 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-400">
            برای ویرایش کامل وضعیت‌ها، درج نام استاد یا ثبت تحویل، به «نمای جزئی» بروید.
          </div>
        </div>
      )}

      {/* Mobile Detailed Cards Mode (< md && mobileViewMode === 'detailed') */}
      {mobileViewMode === 'detailed' && (
        <div className="space-y-3 md:hidden">
          {records.length === 0 && !isFilteredEmpty && (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-4 py-8 text-center text-[14px] text-slate-400 dark:border-slate-700 dark:bg-slate-900">
              جدول در حال حاضر خالی است. از فرم سریع زیر می‌توانید اولین مورد را ثبت کنید.
            </div>
          )}

          {records.map((rec, index) => {
            const finOpt =
              getOptionById(financeOptions, rec.financialStatusId) ?? financeOptions[0];
            const totalPaid = getTotalPaid(rec);
            const reminderEval = evaluateReminder(rec.reminder);
            const isOverdue = reminderEval.isOverdue;

            return (
              <div
                key={rec.id}
                className={`rounded-2xl border p-4 space-y-3 text-[14px] ${
                  isOverdue
                    ? 'border-rose-300 bg-[#FFF1F2] shadow-[inset_-4px_0_0_#E11D48] dark:border-rose-800 dark:bg-[#24131B]'
                    : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900'
                }`}
              >
                {/* Card Header: Name + Phone + Reminder + History */}
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <button
                      type="button"
                      onClick={() => onOpenHistory(rec.id)}
                      className="flex items-center gap-1.5 text-[14px] font-bold text-slate-900 underline decoration-slate-300 underline-offset-4 dark:text-slate-100 dark:decoration-slate-600"
                    >
                      <span className="text-[14px] text-slate-400 tabular-nums">
                        {toPersianDigits(index + 1)}.
                      </span>
                      <span>{rec.fullName}</span>
                    </button>
                    <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[14px] text-slate-500 dark:text-slate-400">
                      <span className="tabular-nums font-mono">{rec.phone || 'بدون شماره'}</span>
                      {rec.phone && (
                        <button
                          type="button"
                          onClick={() => handleCopyPhone(rec.id, rec.phone)}
                          className="inline-flex items-center gap-1 rounded border border-slate-200 px-2 py-0.5 text-[12px] text-slate-600 dark:border-slate-700 dark:text-slate-300"
                        >
                          {copiedId === rec.id ? (
                            <>
                              <Check className="h-3.5 w-3.5 text-emerald-600" />
                              <span>کپی شد</span>
                            </>
                          ) : (
                            <>
                              <Copy className="h-3.5 w-3.5" />
                              <span>کپی</span>
                            </>
                          )}
                        </button>
                      )}
                      {renderReminderBadge(rec, onOpenReminder)}
                    </div>
                    {reminderEval.dueDate && (
                      <p className="mt-1 text-[12px] text-slate-500 dark:text-slate-400 tabular-nums">
                        موعد یادآور (شمسی): {formatPersianDate(reminderEval.dueDate)}
                      </p>
                    )}
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onOpenDelivery(rec.id, 'manual', '', '')}
                      className="rounded-lg border border-emerald-200 bg-emerald-50 p-2 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-300"
                      title="ثبت تحویل ارزیابی"
                    >
                      <ClipboardCheck className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenHistory(rec.id)}
                      className="rounded-lg border border-slate-200 p-2 text-slate-600 dark:border-slate-700 dark:text-slate-300"
                      title="سوابق پرونده"
                    >
                      <History className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteRecord(rec.id)}
                      className="rounded-lg border border-slate-200 p-2 text-rose-500 dark:border-slate-700"
                      title="حذف"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {/* Research Title */}
                <div className="rounded-xl bg-slate-50/90 p-2.5 dark:bg-slate-800/60">
                  <span className="block text-[13px] font-medium text-slate-500 dark:text-slate-400 mb-0.5">
                    عنوان پژوهش
                  </span>
                  <InlineTextCell
                    value={rec.title}
                    placeholder="عنوان پژوهش..."
                    multiline
                    isSelected={isCellSelected(rec.id, 'title')}
                    onSelectForFormulaBar={() =>
                      handleRequestSelectCell({
                        recordId: rec.id,
                        columnKey: 'title',
                        kind: 'core',
                        fieldLabel: 'عنوان پژوهش',
                        recordName: rec.fullName,
                        dataType: 'text',
                      })
                    }
                    onSave={(val) => onUpdateField(rec.id, 'title', val)}
                  />
                </div>

                {/* Institution & Researcher Statuses */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="space-y-1">
                    <span className="text-[13px] font-semibold text-slate-500 dark:text-slate-400">
                      وضعیت مؤسسه
                    </span>
                    <AdvancedStatusCell
                      currentOptionId={rec.institutionStatusId}
                      options={institutionOptions}
                      assignees={rec.institutionAssignees}
                      onSelectStatus={(id) => onChangeStatus(rec.id, 'institution', id)}
                      onUpdateAssignees={(names) =>
                        onUpdateAssignees(rec.id, 'institution', names)
                      }
                      onQuickCreateOption={(payload) =>
                        onQuickCreateStatusOption(rec.id, 'institution', payload)
                      }
                      onOpenOptionsManager={() =>
                        onOpenOptionsManager('institution', rec.id)
                      }
                      onOpenDelivery={(defaultTitle, defaultAssignee) =>
                        onOpenDelivery(rec.id, 'institution', defaultTitle, defaultAssignee)
                      }
                    />
                  </div>
                  <div className="space-y-1">
                    <span className="text-[13px] font-semibold text-slate-500 dark:text-slate-400">
                      وضعیت پژوهشگر
                    </span>
                    <AdvancedStatusCell
                      currentOptionId={rec.researcherStatusId}
                      options={researcherOptions}
                      assignees={rec.researcherAssignees}
                      onSelectStatus={(id) => onChangeStatus(rec.id, 'researcher', id)}
                      onUpdateAssignees={(names) =>
                        onUpdateAssignees(rec.id, 'researcher', names)
                      }
                      onQuickCreateOption={(payload) =>
                        onQuickCreateStatusOption(rec.id, 'researcher', payload)
                      }
                      onOpenOptionsManager={() =>
                        onOpenOptionsManager('researcher', rec.id)
                      }
                      onOpenDelivery={(defaultTitle, defaultAssignee) =>
                        onOpenDelivery(rec.id, 'researcher', defaultTitle, defaultAssignee)
                      }
                    />
                  </div>
                </div>

                {/* Finance & Notes */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => onOpenFinance(rec.id)}
                    className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-[14px] dark:border-slate-700"
                  >
                    <span
                      className="rounded px-2 py-0.5 font-medium text-[14px]"
                      style={{
                        backgroundColor: finOpt?.bgColor ?? '#F1F5F9',
                        color: finOpt?.textColor ?? '#475569',
                      }}
                    >
                      {finOpt?.label ?? 'بدون پرداخت'}
                    </span>
                    <span className="font-semibold text-slate-800 dark:text-slate-200 tabular-nums text-[14px]">
                      {formatCurrencyToman(totalPaid)}
                    </span>
                  </button>
                </div>

                <InlineTextCell
                  value={rec.notes}
                  placeholder="افزودن توضیحات..."
                  multiline
                  isSelected={isCellSelected(rec.id, 'notes')}
                  onSelectForFormulaBar={() =>
                    handleRequestSelectCell({
                      recordId: rec.id,
                      columnKey: 'notes',
                      kind: 'core',
                      fieldLabel: 'توضیحات',
                      recordName: rec.fullName,
                      dataType: 'text',
                    })
                  }
                  onSave={(val) => onUpdateField(rec.id, 'notes', val)}
                />
              </div>
            );
          })}
        </div>
      )}

      {/* Mobile Bottom Quick-Add Bar */}
      <div className="md:hidden rounded-2xl border border-slate-200 bg-white p-3.5 space-y-2.5 text-[14px] dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-1.5 text-[14px] font-bold text-slate-800 dark:text-slate-200">
          <Plus className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
          <span>افزودن سریع ردیف جدید در پایین لیست</span>
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <input
            type="text"
            value={quickName}
            onChange={(e) => setQuickName(e.target.value)}
            placeholder="نام و نام خانوادگی پژوهشگر..."
            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-[14px] text-slate-900 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
          <input
            type="text"
            value={quickPhone}
            onChange={(e) => setQuickPhone(e.target.value)}
            placeholder="شماره تماس..."
            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-[14px] font-mono tabular-nums text-slate-900 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
        </div>
        <input
          type="text"
          value={quickTitle}
          onChange={(e) => setQuickTitle(e.target.value)}
          placeholder="عنوان پژوهش..."
          className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-[14px] text-slate-900 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
        />
        <div className="grid grid-cols-2 gap-2">
          <select
            value={effectiveInstId}
            onChange={(e) => setQuickInstId(e.target.value)}
            className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-[14px] text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          >
            {institutionOptions.map((o) => (
              <option key={o.id} value={o.id}>
                {o.label}
              </option>
            ))}
          </select>
          <select
            value={effectiveResId}
            onChange={(e) => setQuickResId(e.target.value)}
            className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-[14px] text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          >
            {researcherOptions.map((o) => (
              <option key={o.id} value={o.id}>
                {o.label}
              </option>
            ))}
          </select>
        </div>
        <button
          type="button"
          onClick={handleCommitQuickRow}
          className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-accent py-2.5 text-[14px] font-semibold text-white cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          <span>ثبت در پایین جدول</span>
        </button>
      </div>
    </div>
  );
};
