import React, {useEffect, useRef, useState} from 'react';
import {
  AlertCircle,
  ChevronDown,
  Columns3,
  Eraser,
  FileDown,
  FileSpreadsheet,
  FileUp,
  Search,
  X,
} from 'lucide-react';
import {QuickFilterType} from '../types/research';
import {toPersianDigits} from '../utils/dateAndFormat';

interface KPICounts {
  total: number;
  myAction: number;
  awaitingReviewers: number;
  readyForChair: number;
  delayed: number;
  openFinance: number;
}

interface TopDashboardBarProps {
  counts: KPICounts;
  activeFilter: QuickFilterType;
  onSelectFilter: (filter: QuickFilterType) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onExportExcel: () => void;
  onExportCsv: (section: 'records' | 'payments' | 'history' | 'deliveries') => void;
  onImportExcel: (file: File) => void;
  onOpenColumnManager: () => void;
  onRequestClearTables: () => void;
}

export const TopDashboardBar: React.FC<TopDashboardBarProps> = ({
  counts,
  activeFilter,
  onSelectFilter,
  searchQuery,
  onSearchChange,
  onExportExcel,
  onExportCsv,
  onImportExcel,
  onOpenColumnManager,
  onRequestClearTables,
}) => {
  const excelInputRef = useRef<HTMLInputElement>(null);
  const csvMenuRef = useRef<HTMLDivElement>(null);
  const [showCsvMenu, setShowCsvMenu] = useState(false);

  useEffect(() => {
    if (!showCsvMenu) return;
    const onDocClick = (e: MouseEvent) => {
      if (csvMenuRef.current && !csvMenuRef.current.contains(e.target as Node)) {
        setShowCsvMenu(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowCsvMenu(false);
    };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [showCsvMenu]);

  const kpiCards: Array<{
    id: string;
    label: string;
    value: number;
    hint: string;
    targetFilter: QuickFilterType;
    highlightTone: string;
  }> = [
    {
      id: 'kpi_total',
      label: 'تعداد کل پژوهش‌ها',
      value: counts.total,
      hint: 'کل پرونده‌های فعال و ثبت‌شده',
      targetFilter: 'all',
      highlightTone: 'text-slate-900 dark:text-slate-100',
    },
    {
      id: 'kpi_action',
      label: 'نیاز به اقدام فوری من',
      value: counts.myAction,
      hint: 'تحویل مقاله، اصلاح ارزیابی، کرسی یا گواهی',
      targetFilter: 'my_action',
      highlightTone:
        counts.myAction > 0
          ? 'text-amber-700 dark:text-amber-400'
          : 'text-slate-900 dark:text-slate-100',
    },
    {
      id: 'kpi_review',
      label: 'در انتظار ارزیابی',
      value: counts.awaitingReviewers,
      hint: 'ارجاع‌شده به ارزیابان ۱، ۲ یا ۳',
      targetFilter: 'awaiting_reviewers',
      highlightTone: 'text-sky-700 dark:text-sky-400',
    },
    {
      id: 'kpi_chair',
      label: 'آماده برگزاری کرسی',
      value: counts.readyForChair,
      hint: 'فرم کرسی یا در انتظار برگزاری کرسی',
      targetFilter: 'all',
      highlightTone: 'text-emerald-700 dark:text-emerald-400',
    },
  ];

  const filterButtons: Array<{
    id: QuickFilterType;
    label: string;
    count: number;
    isAlert?: boolean;
  }> = [
    {id: 'all', label: 'همه موارد', count: counts.total},
    {id: 'my_action', label: 'نیاز به اقدام من', count: counts.myAction},
    {id: 'awaiting_reviewers', label: 'منتظر ارزیابان', count: counts.awaitingReviewers},
    {
      id: 'delayed',
      label: 'یادآورهای سررسیدشده',
      count: counts.delayed,
      isAlert: counts.delayed > 0,
    },
    {id: 'open_finance', label: 'موارد مالی باز', count: counts.openFinance},
  ];

  return (
    <section className="shrink-0 space-y-3">
      {/* Live KPI Cards */}
      <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        {kpiCards.map((card) => {
          const isSelected =
            (card.id === 'kpi_total' && activeFilter === 'all') ||
            (card.id === 'kpi_action' && activeFilter === 'my_action') ||
            (card.id === 'kpi_review' && activeFilter === 'awaiting_reviewers');
          return (
            <button
              key={card.id}
              type="button"
              onClick={() => onSelectFilter(card.targetFilter)}
              className={`group flex flex-col justify-between rounded-xl border bg-white px-3.5 py-3 text-right transition dark:bg-slate-900 cursor-pointer ${
                isSelected
                  ? 'border-slate-400 ring-1 ring-slate-300 dark:border-slate-600 dark:ring-slate-700'
                  : 'border-slate-200 hover:border-slate-300 dark:border-slate-800 dark:hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-300 sm:text-sm">
                  {card.label}
                </span>
                <span
                  className={`text-xl font-bold tabular-nums sm:text-2xl ${card.highlightTone}`}
                >
                  {toPersianDigits(card.value)}
                </span>
              </div>
              <p className="mt-1.5 truncate text-[11px] text-slate-400 dark:text-slate-500">
                {card.hint}
              </p>
            </button>
          );
        })}
      </div>

      {/* Quick Filter Tabs + Search & Excel Tools */}
      <div className="flex flex-col gap-2.5 rounded-xl border border-slate-200 bg-white p-2.5 sm:px-3.5 sm:py-3 dark:border-slate-800 dark:bg-slate-900 lg:flex-row lg:items-center lg:justify-between">
        {/* One-Click Filter Bar */}
        <div className="flex flex-wrap items-center gap-1.5 rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
          {filterButtons.map((btn) => {
            const active = activeFilter === btn.id;
            return (
              <button
                key={btn.id}
                type="button"
                onClick={() => onSelectFilter(btn.id)}
                className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-accent text-white shadow-xs'
                    : 'text-slate-600 hover:bg-white/70 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-white'
                }`}
              >
                {btn.isAlert && !active && (
                  <AlertCircle className="h-3.5 w-3.5 text-rose-600 dark:text-rose-400 shrink-0" />
                )}
                <span>{btn.label}</span>
                <span
                  className={`tabular-nums text-[11px] ${
                    active ? 'text-white/75' : 'text-slate-400 dark:text-slate-500'
                  }`}
                >
                  ({toPersianDigits(btn.count)})
                </span>
              </button>
            );
          })}
        </div>

        {/* Live Search + Excel Import/Export + Column Manager */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[220px] sm:w-64 sm:flex-initial">
            <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="جستجو نام، عنوان پژوهش یا استاد..."
              className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pr-9 pl-8 text-xs text-slate-900 placeholder:text-slate-400 focus:border-slate-400 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:border-slate-500 dark:focus:bg-slate-800"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                className="absolute left-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                title="پاک کردن جستجو"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => excelInputRef.current?.click()}
            className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FileUp className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-400" />
            <span>ورود از اکسل/CSV</span>
          </button>
          <input
            ref={excelInputRef}
            type="file"
            accept=".xlsx,.xls,.csv"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) {
                onImportExcel(file);
                e.target.value = '';
              }
            }}
          />

          <button
            type="button"
            onClick={onExportExcel}
            title="خروجی اکسل چندشیته (پژوهش‌ها، پرداخت‌ها و تاریخچه تغییرات)"
            className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-400" />
            <span>خروجی اکسل</span>
          </button>

          <div ref={csvMenuRef} className="relative">
            <button
              type="button"
              onClick={() => setShowCsvMenu((prev) => !prev)}
              aria-expanded={showCsvMenu}
              aria-haspopup="menu"
              className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FileDown className="h-3.5 w-3.5 text-sky-700 dark:text-sky-400" />
              <span>CSV</span>
              <ChevronDown className="h-3 w-3 opacity-60" />
            </button>
            {showCsvMenu && (
              <div
                role="menu"
                className="absolute left-0 top-full z-40 mt-1.5 w-44 rounded-xl border border-slate-200 bg-white p-1 shadow-xl dark:border-slate-700 dark:bg-slate-800"
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    onExportCsv('records');
                    setShowCsvMenu(false);
                  }}
                  className="w-full rounded-lg px-3 py-2 text-right text-xs text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-700 cursor-pointer"
                >
                  خروجی CSV پژوهش‌ها
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    onExportCsv('payments');
                    setShowCsvMenu(false);
                  }}
                  className="w-full rounded-lg px-3 py-2 text-right text-xs text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-700 cursor-pointer"
                >
                  خروجی CSV پرداخت‌ها
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    onExportCsv('history');
                    setShowCsvMenu(false);
                  }}
                  className="w-full rounded-lg px-3 py-2 text-right text-xs text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-700 cursor-pointer"
                >
                  خروجی CSV تاریخچه
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    onExportCsv('deliveries');
                    setShowCsvMenu(false);
                  }}
                  className="w-full rounded-lg px-3 py-2 text-right text-xs text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-700 cursor-pointer"
                >
                  خروجی CSV تحویل ارزیابی‌ها
                </button>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onOpenColumnManager}
            className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Columns3 className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
            <span>مدیریت ستون‌ها</span>
          </button>

          <button
            type="button"
            onClick={onRequestClearTables}
            title="پاک کردن کل جدول‌ها و شروع ورود اطلاعات از نو"
            className="flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50/70 px-3 py-2 text-xs font-medium text-rose-700 transition hover:bg-rose-100 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300 dark:hover:bg-rose-950/70 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Eraser className="h-3.5 w-3.5" />
            <span>پاکسازی جدول</span>
          </button>
        </div>
      </div>
    </section>
  );
};
