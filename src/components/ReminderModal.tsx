import React, {useMemo, useState} from 'react';
import {AlertCircle, Bell, BellOff, CheckCircle2, Trash2, X} from 'lucide-react';
import {useEscapeKey} from '../hooks/useEscapeKey';
import {RecordReminder, ResearchRecord} from '../types/research';
import {formatPersianDate, toPersianDigits} from '../utils/dateAndFormat';
import {addCalendarDays, diffCalendarDays, getTodayLocalIso} from '../utils/jalali';
import {evaluateReminder, parseReminderDays} from '../utils/reminder';
import {JalaliDatePicker} from './JalaliDatePicker';

interface ReminderModalProps {
  record: ResearchRecord;
  defaultDays: number;
  onClose: () => void;
  onSaveReminder: (recordId: string, reminder: RecordReminder) => void;
  onClearReminder: (recordId: string) => void;
}

const QUICK_DAY_PRESETS = [3, 7, 10, 14, 21, 30];

export const ReminderModal: React.FC<ReminderModalProps> = ({
  record,
  defaultDays,
  onClose,
  onSaveReminder,
  onClearReminder,
}) => {
  const existing = record.reminder;
  const todayIso = getTodayLocalIso();

  const [daysInput, setDaysInput] = useState(
    existing ? String(existing.days) : String(Math.max(1, defaultDays || 10)),
  );
  const [startDate, setStartDate] = useState(existing?.startDate ?? todayIso);
  const [dueDate, setDueDate] = useState(() =>
    existing?.dueDate
      ? existing.dueDate
      : addCalendarDays(todayIso, Math.max(1, defaultDays || 10)),
  );
  const [enabled, setEnabled] = useState(existing ? existing.enabled : true);
  const [completed, setCompleted] = useState(existing ? existing.completed : false);
  const [note, setNote] = useState(existing?.note ?? '');
  const [error, setError] = useState('');
  const [confirmClear, setConfirmClear] = useState(false);

  useEscapeKey(onClose);

  const previewEval = useMemo(() => {
    const temp: RecordReminder = {
      enabled,
      days: Number(daysInput) || 0,
      startDate,
      dueDate,
      completed,
      note: note.trim() || undefined,
    };
    return evaluateReminder(temp, todayIso);
  }, [enabled, daysInput, startDate, dueDate, completed, note, todayIso]);

  const handleDaysChange = (val: string) => {
    setDaysInput(val);
    setError('');
    const parsed = parseReminderDays(val);
    if (parsed.ok && parsed.days !== undefined) {
      setDueDate(addCalendarDays(todayIso, parsed.days));
      setStartDate(todayIso);
      if (completed) {
        setCompleted(false);
      }
    }
  };

  const handleDueDateChange = (nextIso: string) => {
    setError('');
    if (!nextIso) return;
    setDueDate(nextIso);
    setStartDate(todayIso);
    const diff = diffCalendarDays(todayIso, nextIso);
    setDaysInput(String(Math.max(0, diff)));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const parsedDays = parseReminderDays(daysInput);
    if (!parsedDays.ok || parsedDays.days === undefined) {
      setError(parsedDays.error || 'تعداد روز یادآور نامعتبر است.');
      return;
    }

    if (!dueDate) {
      setError('لطفاً تاریخ سررسید یادآور را مشخص کنید.');
      return;
    }

    const now = new Date().toISOString();
    const updated: RecordReminder = {
      enabled,
      days: parsedDays.days,
      startDate,
      dueDate,
      completed,
      ...(completed
        ? {completedAt: existing?.completedAt ?? now}
        : {}),
      ...(note.trim() ? {note: note.trim()} : {}),
      updatedAt: now,
    };

    onSaveReminder(record.id, updated);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`تنظیم یادآور برای ${record.fullName}`}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
    >
      <div className="flex max-h-[92vh] w-full max-w-lg flex-col rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-100 px-5 py-4 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
              <Bell className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                تنظیم یادآور — {record.fullName}
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 line-clamp-1">
                {record.title}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="بستن پنجره یادآور"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 space-y-4">
          {error && (
            <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Live Status Preview */}
          <div
            className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-xs ${
              previewEval.isOverdue
                ? 'border-rose-200 bg-rose-50/90 text-rose-800 dark:border-rose-900/70 dark:bg-rose-950/40 dark:text-rose-200'
                : previewEval.state === 'completed'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/70 dark:bg-emerald-950/40 dark:text-emerald-200'
                  : 'border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-200'
            }`}
          >
            <div className="flex items-center gap-2">
              {previewEval.state === 'completed' ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              ) : previewEval.state === 'disabled' ? (
                <BellOff className="h-4 w-4 text-slate-400 shrink-0" />
              ) : (
                <Bell
                  className={`h-4 w-4 shrink-0 ${
                    previewEval.isOverdue ? 'text-rose-600 dark:text-rose-400' : 'text-indigo-600 dark:text-indigo-400'
                  }`}
                />
              )}
              <span className="font-semibold">{previewEval.label}</span>
            </div>
            <span className="tabular-nums font-medium">
              موعد: {formatPersianDate(dueDate)}
            </span>
          </div>

          {/* Days Input */}
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
              تعداد روز تا موعد یادآور (از تاریخ امروز: {formatPersianDate(todayIso)})
            </label>
            <input
              type="text"
              inputMode="numeric"
              value={daysInput}
              onChange={(e) => handleDaysChange(e.target.value)}
              placeholder="مثلاً ۱۰"
              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-semibold text-slate-900 tabular-nums focus:border-indigo-400 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
            <div className="flex flex-wrap gap-1.5">
              {QUICK_DAY_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => handleDaysChange(String(preset))}
                  className={`rounded-md border px-2.5 py-1 text-[11px] font-medium tabular-nums transition cursor-pointer ${
                    Number(daysInput) === preset
                      ? 'border-slate-900 bg-slate-900 text-white dark:border-slate-200 dark:bg-slate-100 dark:text-slate-900'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  {toPersianDigits(preset)} روز
                </button>
              ))}
            </div>
          </div>

          {/* Or Pick Exact Jalali Due Date */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
              یا انتخاب مستقیم تاریخ سررسید (شمسی)
            </label>
            <JalaliDatePicker
              value={dueDate}
              onChange={handleDueDateChange}
              ariaLabel="تاریخ سررسید یادآور شمسی"
              required
            />
          </div>

          {/* Optional Note */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
              توضیح / موضوع یادآور (اختیاری)
            </label>
            <textarea
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="مثلاً: پیگیری دریافت نظر داور دوم یا هماهنگی جلسه کرسی..."
              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-indigo-400 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>

          {/* Toggles */}
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <label className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2.5 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800/50 dark:text-slate-200 cursor-pointer">
              <span>یادآور فعال باشد</span>
              <input
                type="checkbox"
                checked={enabled}
                onChange={(e) => setEnabled(e.target.checked)}
                className="h-4 w-4 accent-slate-900 dark:accent-indigo-400 cursor-pointer"
              />
            </label>

            <label className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2.5 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800/50 dark:text-slate-200 cursor-pointer">
              <span>اقدام تکمیل شده است</span>
              <input
                type="checkbox"
                checked={completed}
                onChange={(e) => setCompleted(e.target.checked)}
                className="h-4 w-4 accent-emerald-600 cursor-pointer"
              />
            </label>
          </div>
          <p className="text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
            تنها زمانی که یادآور فعال باشد، تاریخ موعد آن رسیده یا گذشته باشد و گزینه «اقدام تکمیل شده است» تیک نخورده باشد، ردیف با هایلایت قرمز ملایم نمایش داده می‌شود.
          </p>

          {/* Footer Buttons */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
            {existing ? (
              confirmClear ? (
                <div className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 dark:border-rose-900 dark:bg-rose-950/50">
                  <button
                    type="button"
                    onClick={() => {
                      onClearReminder(record.id);
                      onClose();
                    }}
                    className="text-xs font-bold text-rose-700 dark:text-rose-300 cursor-pointer"
                  >
                    حذف یادآور
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClear(false)}
                    className="text-xs text-slate-500 dark:text-slate-400 cursor-pointer"
                  >
                    لغو
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmClear(true)}
                  className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-3 py-2 text-xs font-medium text-rose-700 hover:bg-rose-50 dark:border-rose-900/60 dark:text-rose-300 dark:hover:bg-rose-950/40 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>پاک کردن یادآور</span>
                </button>
              )
            ) : (
              <span />
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
              >
                انصراف
              </button>
              <button
                type="submit"
                className="rounded-lg bg-accent px-5 py-2 text-xs font-semibold text-white cursor-pointer"
              >
                ذخیره یادآور
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
