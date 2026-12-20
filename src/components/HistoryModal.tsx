import React, {useMemo, useState} from 'react';
import {
  ArrowLeft,
  Calendar,
  ClipboardCheck,
  Clock,
  History,
  Pencil,
  Plus,
  User,
  X,
} from 'lucide-react';
import {useEscapeKey} from '../hooks/useEscapeKey';
import {EvaluationDeliveryEvent, ResearchRecord} from '../types/research';
import {
  formatPersianDate,
  formatPersianDateTime,
  toPersianDigits,
} from '../utils/dateAndFormat';

interface HistoryModalProps {
  record: ResearchRecord;
  onClose: () => void;
  onAddManualLog: (recordId: string, note: string) => void;
  onOpenNewDelivery: (recordId: string) => void;
  onCorrectDeliveryEvent: (recordId: string, event: EvaluationDeliveryEvent) => void;
}

type HistoryFilter = 'all' | 'deliveries' | 'status' | 'finance' | 'edits';

export const HistoryModal: React.FC<HistoryModalProps> = ({
  record,
  onClose,
  onAddManualLog,
  onOpenNewDelivery,
  onCorrectDeliveryEvent,
}) => {
  const [logText, setLogText] = useState('');
  const [filter, setFilter] = useState<HistoryFilter>('all');

  useEscapeKey(onClose);

  const deliveryEvents = useMemo(
    () =>
      [...(record.deliveryEvents ?? [])].sort(
        (a, b) => new Date(b.recordedAt).getTime() - new Date(a.recordedAt).getTime(),
      ),
    [record.deliveryEvents],
  );

  const deliveryEventMap = useMemo(() => {
    const map = new Map<string, EvaluationDeliveryEvent>();
    for (const ev of record.deliveryEvents ?? []) {
      map.set(ev.id, ev);
    }
    return map;
  }, [record.deliveryEvents]);

  const sortedHistory = useMemo(() => {
    const base = [...record.history].sort(
      (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
    );
    if (filter === 'all') return base;
    if (filter === 'deliveries') return [];
    return base.filter((item) => {
      const label = item.fieldLabel;
      if (filter === 'finance') {
        return (
          label.includes('مالی') ||
          label.includes('پرداخت') ||
          label.includes('تراکنش') ||
          label.includes('مصوب')
        );
      }
      if (filter === 'status') {
        return label.includes('وضعیت') || label.includes('اساتید') || label.includes('افراد');
      }
      return (
        label.includes('ویرایش') ||
        label.includes('یادداشت') ||
        label.includes('ثبت') ||
        label.includes('یادآور') ||
        label.includes('تحویل')
      );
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
        <div className="flex items-start justify-between gap-2 border-b border-slate-100 px-5 py-4 dark:border-slate-800">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
              <History className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h2 className="truncate text-base font-bold text-slate-900 dark:text-slate-100">
                سوابق، تحویل‌ها و تاریخچه تغییرات — {record.fullName}
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 line-clamp-1">
                {record.title}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => onOpenNewDelivery(record.id)}
              className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-700 whitespace-nowrap cursor-pointer"
            >
              <ClipboardCheck className="h-3.5 w-3.5" />
              <span>ثبت تحویل ارزیابی</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="بستن پنجره سوابق"
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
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
                {
                  id: 'deliveries',
                  label: `تحویل و ارزیابی (${toPersianDigits(deliveryEvents.length)})`,
                },
                {id: 'status', label: 'وضعیت‌ها و مسئولان'},
                {id: 'finance', label: 'مالی و پرداخت‌ها'},
                {id: 'edits', label: 'ویرایش‌ها، یادآور و پیگیری'},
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

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Structured Delivery Audit History */}
          {filter === 'deliveries' && (
            <div className="space-y-3">
              {deliveryEvents.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-200 py-10 text-center text-xs text-slate-400 dark:border-slate-700 dark:text-slate-500 space-y-2">
                  <p>هنوز هیچ رویداد تحویل ارزیابی برای این پرونده ثبت نشده است.</p>
                  <button
                    type="button"
                    onClick={() => onOpenNewDelivery(record.id)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700 cursor-pointer"
                  >
                    <ClipboardCheck className="h-3.5 w-3.5" />
                    <span>ثبت اولین تحویل ارزیابی</span>
                  </button>
                </div>
              ) : (
                deliveryEvents.map((ev) => {
                  const relatedOriginal = ev.relatedEventId
                    ? deliveryEventMap.get(ev.relatedEventId)
                    : undefined;
                  const statusMeta =
                    ev.status === 'corrected'
                      ? {
                          label: 'اصلاح‌شده',
                          cls: 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900/70 dark:bg-amber-950/50 dark:text-amber-300',
                        }
                      : ev.status === 'assigned'
                        ? {
                            label: 'ارجاع‌شده',
                            cls: 'border-sky-200 bg-sky-50 text-sky-800 dark:border-sky-900/70 dark:bg-sky-950/50 dark:text-sky-300',
                          }
                        : {
                            label: 'تحویل‌شده',
                            cls: 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/70 dark:bg-emerald-950/50 dark:text-emerald-300',
                          };

                  return (
                    <div
                      key={ev.id}
                      className="rounded-xl border border-slate-200 bg-white p-4 space-y-2.5 shadow-2xs dark:border-slate-800 dark:bg-slate-800/50"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
                            {ev.evaluationTitle}
                          </span>
                          <span
                            className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-semibold ${statusMeta.cls}`}
                          >
                            {statusMeta.label}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => onCorrectDeliveryEvent(record.id, ev)}
                          title="ثبت اصلاحیه جدید بدون حذف سابقه قبلی"
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-700 cursor-pointer"
                        >
                          <Pencil className="h-3 w-3" />
                          <span>اصلاح تاریخ / جزئیات</span>
                        </button>
                      </div>

                      <div className="flex flex-wrap items-center gap-3 text-xs text-slate-700 dark:text-slate-300">
                        <span className="inline-flex items-center gap-1">
                          <User className="h-3.5 w-3.5 text-slate-400" />
                          <span>استاد / مسئول: </span>
                          <strong>{ev.assigneeName}</strong>
                        </span>
                        {ev.recordedBy && (
                          <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] text-slate-600 dark:bg-slate-700 dark:text-slate-300">
                            ثبت‌کننده: {ev.recordedBy}
                          </span>
                        )}
                      </div>

                      <div className="grid grid-cols-1 gap-2 rounded-lg bg-slate-50 p-2.5 text-[11px] sm:grid-cols-2 dark:bg-slate-900/70">
                        <div className="flex items-center gap-1.5 text-emerald-800 dark:text-emerald-300">
                          <Calendar className="h-3.5 w-3.5 shrink-0" />
                          <span>تاریخ واقعی تحویل:</span>
                          <strong className="tabular-nums">
                            {formatPersianDate(ev.actualDeliveryDate)}
                          </strong>
                        </div>
                        <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                          <Clock className="h-3.5 w-3.5 shrink-0" />
                          <span>زمان ثبت در سیستم:</span>
                          <span className="tabular-nums font-medium">
                            {formatPersianDateTime(ev.recordedAt)}
                          </span>
                        </div>
                      </div>

                      {relatedOriginal && (
                        <p className="rounded-md border border-amber-200/80 bg-amber-50/70 px-2.5 py-1.5 text-[11px] text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
                          اصلاحیه برای ثبت قبلی «{relatedOriginal.evaluationTitle}» با تاریخ واقعی{' '}
                          <span className="tabular-nums font-semibold">
                            {formatPersianDate(relatedOriginal.actualDeliveryDate)}
                          </span>{' '}
                          (سابقه اصلی حفظ شده است)
                        </p>
                      )}

                      {ev.notes && (
                        <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                          {ev.notes}
                        </p>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* Chronological General Timeline */}
          {filter !== 'deliveries' && (
            <>
              {filter === 'all' && deliveryEvents.length > 0 && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-200">
                  <span>
                    تعداد{' '}
                    <strong className="tabular-nums">
                      {toPersianDigits(deliveryEvents.length)}
                    </strong>{' '}
                    رویداد دائمی تحویل ارزیابی در این پرونده ثبت شده است.
                  </span>
                  <button
                    type="button"
                    onClick={() => setFilter('deliveries')}
                    className="rounded-md bg-emerald-700 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-800 cursor-pointer"
                  >
                    مشاهده تاریخچه تحویل‌ها
                  </button>
                </div>
              )}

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
            </>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3.5 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
          <span className="tabular-nums">
            مجموع رخدادها: {toPersianDigits(record.history.length)} سابقه ·{' '}
            {toPersianDigits(deliveryEvents.length)} تحویل ارزیابی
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
