import React, {useState} from 'react';
import {ArrowLeft, Clock, History, Plus, X} from 'lucide-react';
import {ResearchRecord} from '../types/research';
import {formatPersianDateTime, toPersianDigits} from '../utils/dateAndFormat';

interface HistoryModalProps {
  record: ResearchRecord;
  onClose: () => void;
  onAddManualLog: (recordId: string, note: string) => void;
}

export const HistoryModal: React.FC<HistoryModalProps> = ({
  record,
  onClose,
  onAddManualLog,
}) => {
  const [logText, setLogText] = useState('');

  const sortedHistory = [...record.history].sort(
    (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
  );

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!logText.trim()) return;
    onAddManualLog(record.id, logText.trim());
    setLogText('');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="flex max-h-[88vh] w-full max-w-xl flex-col rounded-2xl border border-slate-200 bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-100 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700">
              <History className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                سوابق و تاریخچه خودکار تغییرات — {record.fullName}
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 line-clamp-1">{record.title}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Add Manual Follow-Up Log */}
        <form onSubmit={handleAdd} className="border-b border-slate-100 bg-slate-50/70 px-5 py-3">
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={logText}
              onChange={(e) => setLogText(e.target.value)}
              placeholder="ثبت یادداشت پیگیری در سوابق (مثلاً: تماس با داور اول گرفته شد)..."
              className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-slate-400 focus:outline-none"
            />
            <button
              type="submit"
              disabled={!logText.trim()}
              className="flex items-center gap-1 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-40 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>ثبت پیگیری</span>
            </button>
          </div>
        </form>

        {/* Chronological Timeline */}
        <div className="flex-1 overflow-y-auto p-5">
          {sortedHistory.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-400">
              هنوز سابقه‌ای برای این پرونده ثبت نشده است.
            </div>
          ) : (
            <div className="relative space-y-4 pr-5 before:absolute before:top-2 before:bottom-2 before:right-2 before:w-px before:bg-slate-200">
              {sortedHistory.map((item) => (
                <div key={item.id} className="relative rounded-xl border border-slate-200 bg-white p-3.5">
                  <span
                    className="absolute -right-[17px] top-4 h-2.5 w-2.5 rounded-full border-2 border-white bg-indigo-600"
                    aria-hidden="true"
                  />
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                    <span className="font-semibold text-slate-800">{item.fieldLabel}</span>
                    <span className="inline-flex items-center gap-1 tabular-nums">
                      <Clock className="h-3 w-3 text-slate-400" />
                      {formatPersianDateTime(item.timestamp)}
                    </span>
                  </div>

                  <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                    <span className="rounded bg-slate-100 px-2 py-0.5 text-slate-600">
                      {item.previousValue}
                    </span>
                    <ArrowLeft className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                    <span className="rounded bg-indigo-50 px-2 py-0.5 font-semibold text-indigo-800">
                      {item.newValue}
                    </span>
                  </div>

                  {item.detail && (
                    <p className="mt-1.5 text-[11px] text-slate-500">{item.detail}</p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3.5 text-xs text-slate-500">
          <span className="tabular-nums">
            مجموع رخدادهای ثبت‌شده: {toPersianDigits(record.history.length)} مورد
          </span>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-slate-900 px-5 py-2 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer"
          >
            بستن
          </button>
        </div>
      </div>
    </div>
  );
};
