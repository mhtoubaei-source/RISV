import React, {useState} from 'react';
import {
  AlertTriangle,
  Check,
  Maximize2,
  Minimize2,
  RotateCcw,
  SquarePen,
  X,
} from 'lucide-react';
import {FormulaBarCellTarget} from '../types/research';
import {JalaliDatePicker} from './JalaliDatePicker';

interface FormulaBarEditorProps {
  target: FormulaBarCellTarget | null;
  draft: string;
  isDirty: boolean;
  pendingTarget: FormulaBarCellTarget | null;
  onDraftChange: (value: string) => void;
  onSave: () => void;
  onCancel: () => void;
  onClearSelection: () => void;
  onResolvePendingSwitch: (action: 'save' | 'discard' | 'stay') => void;
}

export const FormulaBarEditor: React.FC<FormulaBarEditorProps> = ({
  target,
  draft,
  isDirty,
  pendingTarget,
  onDraftChange,
  onSave,
  onCancel,
  onClearSelection,
  onResolvePendingSwitch,
}) => {
  const [expanded, setExpanded] = useState(false);

  const isDateField = target?.kind === 'custom' && target.dataType === 'date';

  return (
    <div className="shrink-0 rounded-2xl border border-slate-200 bg-white px-3 py-2.5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
      {/* Unsaved Switch Confirmation Guard */}
      {pendingTarget && target && (
        <div
          role="alert"
          className="mb-2 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-900 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-200"
        >
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0" />
            <span>
              تغییرات ذخیره‌نشده روی «<strong>{target.recordName}</strong> ·{' '}
              <strong>{target.fieldLabel}</strong>» دارید. پیش از رفتن به سلول «
              <strong>{pendingTarget.recordName}</strong> ·{' '}
              <strong>{pendingTarget.fieldLabel}</strong>» چه شود؟
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => onResolvePendingSwitch('save')}
              className="rounded-lg bg-emerald-600 px-3 py-1 text-xs font-semibold text-white hover:bg-emerald-700 cursor-pointer"
            >
              ذخیره تغییر
            </button>
            <button
              type="button"
              onClick={() => onResolvePendingSwitch('discard')}
              className="rounded-lg border border-rose-300 bg-white px-3 py-1 text-xs font-medium text-rose-700 hover:bg-rose-50 dark:border-rose-800 dark:bg-slate-900 dark:text-rose-300 cursor-pointer"
            >
              لغو تغییر
            </button>
            <button
              type="button"
              onClick={() => onResolvePendingSwitch('stay')}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
            >
              ادامه ویرایش
            </button>
          </div>
        </div>
      )}

      <div className="flex flex-col gap-2 md:flex-row md:items-start">
        {/* Selected Cell Address / Badge */}
        <div className="flex shrink-0 items-center justify-between gap-2 md:w-56 md:flex-col md:items-stretch">
          <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-800/70">
            <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-accent-soft text-accent dark:bg-slate-700 dark:text-slate-200">
              <SquarePen className="h-3.5 w-3.5" />
            </span>
            <div className="min-w-0 flex-1">
              {target ? (
                <>
                  <p className="truncate text-xs font-bold text-slate-900 dark:text-slate-100">
                    {target.recordName}
                  </p>
                  <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                    {target.fieldLabel}
                    {isDirty && (
                      <span className="mr-1.5 font-semibold text-amber-600 dark:text-amber-400">
                        (ذخیره‌نشده)
                      </span>
                    )}
                  </p>
                </>
              ) : (
                <>
                  <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                    نوار فرمول و ویرایش کامل
                  </p>
                  <p className="text-[11px] text-slate-400 dark:text-slate-500">
                    یک سلول متنی را انتخاب کنید
                  </p>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Full-Text Editor Area */}
        <div className="flex flex-1 min-w-0 items-start gap-2">
          {target && isDateField ? (
            <div className="flex-1 max-w-xs">
              <JalaliDatePicker
                value={draft}
                onChange={onDraftChange}
                allowClear
                ariaLabel={`ویرایش تاریخ ${target.fieldLabel}`}
              />
            </div>
          ) : (
            <textarea
              value={draft}
              disabled={!target}
              rows={expanded ? 5 : 2}
              dir="rtl"
              onChange={(e) => onDraftChange(e.target.value)}
              onKeyDown={(e) => {
                if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                  e.preventDefault();
                  onSave();
                } else if (e.key === 'Escape') {
                  e.preventDefault();
                  onCancel();
                }
              }}
              placeholder={
                target
                  ? `متن کامل «${target.fieldLabel}» را اینجا مشاهده و ویرایش کنید (Ctrl+Enter برای ذخیره)...`
                  : 'برای مشاهده و ویرایش متن کامل و چندخطی، روی هر سلول قابل ویرایش جدول کلیک کنید...'
              }
              className="flex-1 min-w-0 resize-y rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-[14px] leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-indigo-400 focus:bg-white focus:outline-none disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100 dark:focus:border-indigo-500 dark:focus:bg-slate-800"
            />
          )}

          {/* Action Controls */}
          <div className="flex shrink-0 items-center gap-1">
            {!isDateField && (
              <button
                type="button"
                disabled={!target}
                onClick={() => setExpanded((prev) => !prev)}
                title={expanded ? 'جمع کردن ارتفاع نوار' : 'گسترش ارتفاع نوار برای متن‌های بلند'}
                aria-label={expanded ? 'جمع کردن نوار فرمول' : 'گسترش نوار فرمول'}
                className="rounded-lg border border-slate-200 bg-white p-2 text-slate-500 hover:bg-slate-50 hover:text-slate-800 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 cursor-pointer"
              >
                {expanded ? (
                  <Minimize2 className="h-4 w-4" />
                ) : (
                  <Maximize2 className="h-4 w-4" />
                )}
              </button>
            )}

            <button
              type="button"
              disabled={!target || !isDirty}
              onClick={onSave}
              title="ذخیره تغییر سلول (Ctrl+Enter)"
              className="inline-flex items-center gap-1 rounded-lg bg-accent px-3 py-2 text-xs font-semibold text-white transition disabled:opacity-40 cursor-pointer"
            >
              <Check className="h-4 w-4" />
              <span className="hidden sm:inline">ذخیره</span>
            </button>

            <button
              type="button"
              disabled={!target || !isDirty}
              onClick={onCancel}
              title="بازگردانی متن قبلی (Escape)"
              aria-label="انصراف از تغییر"
              className="rounded-lg border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
            </button>

            {target && (
              <button
                type="button"
                onClick={onClearSelection}
                title="بستن انتخاب سلول"
                aria-label="بستن انتخاب سلول"
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
