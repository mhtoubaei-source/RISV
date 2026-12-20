import React, {useMemo, useState} from 'react';
import {ArrowLeft, Clock, History, Plus, X} from 'lucide-react';
import {useEscapeKey} from '../hooks/useEscapeKey';
import {ResearchRecord} from '../types/research';
import {formatPersianDateTime, toPersianDigits} from '../utils/dateAndFormat';

interface HistoryModalProps {
  record: ResearchRecord;
  onClose: () => void;
  onAddManualLog: (recordId: string, note: string) => void;
}

type HistoryFilter = 'all' | 'status' | 'finance' | 'edits';

export const HistoryModal: React.FC<HistoryModalProps> = ({
  record,
  onClose,
  onAddManualLog,
}) => {
  const [logText, setLogText] = useState('');
  const [filter, setFilter] = useState<HistoryFilter>('all');

  useEscapeKey(onClose);

  const sortedHistory = useMemo(() => {
    const base = [...record.history].sort(
      (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
    );
    if (filter === 'all') return base;
    return base.filter((item) => {
      const label = item.fieldLabel;
      if (filter === 'finance') {
        return label.includes('مالی') || label.includes('پرداخت') || label.includes('تراکنش') || label.includes('مصوب');
      }
      if (filter === 'status') {
        return label.includes('وضعیت') || label.includes('اساتید') || label.includes('افراد');
      }
      return label.includes('ویرایش') || label.includes('یادداشت') || label.includes('ثبت');
    });
  }, [record.history, filter]);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!logText.trim()) return;
    onAddManualLog(record.id, logText.trim());
    setLogText('');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`سوابق پرونده ${record.fullName}`}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
    >
      <div className="flex max-h-[88vh] w-full max-w-2xl flex-col rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-100 px-5 py-4 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
              <History className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                سوابق و تاریخچه خودکار تغییرات — {record.fullName}
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 line-clamp-1">
                {record.title}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="بستن پنجره سوابق"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Add Manual Follow-Up Log + Filters */}
        <div className="border-b border-slate-100 bg-slate-50/70 px-5 py-3 space-y-2.5 dark:border-slate-800 dark:bg-slate-800/40">
          <form onSubmit={handleAdd} className="flex items-center gap-2">
            <input
              type="text"
              value={logText}
              onChange={(e) => setLogText(e.target.value)}
              placeholder="ثبت یادداشت پیگیری در سوابق (مثلاً: تماس با داور اول گرفته شد)..."
              className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-slate-400 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            />
            <button
              type="submit"
              disabled={!logText.trim()}
              className="flex items-center gap-1 rounded-lg bg-accent px-3.5 py-2 text-xs font-medium text-white disabled:opacity-40 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>ثبت پیگیری</span>
            </button>
          </form>

          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                {id: 'all', label: 'همه سوابق'},
                {id: 'status', label: 'وضعیت‌ها و مسئولان'},
                {id: 'finance', label: 'مالی و پرداخت‌ها'},
                {id: 'edits', label: 'ویرایش‌ها و پیگیری'},
              ] as Array<{id: HistoryFilter; label: string}>
            ).map((btn) => (
              <button
                key={btn.id}
                type="button"
                onClick={() => setFilter(btn.id)}
                className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition cursor-pointer ${
                  filter === btn.id
                    ? 'bg-accent text-white'
                    : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                }`}
              >
                {btn.label}
              </button>
            ))}
          </div>
        </div>

        {/* Chronological Timeline */}
        <div className="flex-1 overflow-y-auto p-5">
          {sortedHistory.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-400 dark:text-slate-500">
              موردی در این دسته از سوابق یافت نشد.
            </div>
          ) : (
            <div className="relative space-y-4 pr-5 before:absolute before:top-2 before:bottom-2 before:right-2 before:w-px before:bg-slate-200 dark:before:bg-slate-700">
              {sortedHistory.map((item) => (
                <div
                  key={item.id}
                  className="relative rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-800/50"
                >
                  <span
                    className="absolute -right-[17px] top-4 h-2.5 w-2.5 rounded-full border-2 border-white bg-indigo-600 dark:border-slate-900"
                    aria-hidden="true"
                  />
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-slate-800 dark:text-slate-100">
                        {item.fieldLabel}
                      </span>
                      {item.actorName && (
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-600 dark:bg-slate-700 dark:text-slate-300">
                          {item.actorName}
                        </span>
                      )}
                    </div>
                    <span className="inline-flex items-center gap-1 tabular-nums">
                      <Clock className="h-3 w-3 text-slate-400" />
                      {formatPersianDateTime(item.timestamp)}
                    </span>
                  </div>

                  <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                    <span className="rounded bg-slate-100 px-2 py-0.5 text-slate-600 dark:bg-slate-700 dark:text-slate-300">
                      {item.previousValue}
                    </span>
                    <ArrowLeft className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                    <span className="rounded bg-indigo-50 px-2 py-0.5 font-semibold text-indigo-800 dark:bg-indigo-950/70 dark:text-indigo-200">
                      {item.newValue}
                    </span>
                  </div>

                  {item.detail && (
                    <p className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                      {item.detail}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3.5 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
          <span className="tabular-nums">
            مجموع رخدادهای ثبت‌شده: {toPersianDigits(record.history.length)} مورد
          </span>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-accent px-5 py-2 text-xs font-semibold text-white cursor-pointer"
          >
            بستن
          </button>
        </div>
      </div>
    </div>
  );
};
