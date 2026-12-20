import React, {useMemo, useState} from 'react';
import {AlertCircle, CheckCircle2, ClipboardCheck, Clock, History, X} from 'lucide-react';
import {useEscapeKey} from '../hooks/useEscapeKey';
import {EvaluationDeliveryEvent, ResearchRecord} from '../types/research';
import {formatPersianDate, formatPersianDateTime} from '../utils/dateAndFormat';
import {JalaliDatePicker} from './JalaliDatePicker';

interface DeliveryModalProps {
  record: ResearchRecord;
  sourceKind?: 'institution' | 'researcher' | 'manual';
  defaultTitle?: string;
  defaultAssignee?: string;
  editingEvent?: EvaluationDeliveryEvent;
  onClose: () => void;
  onRecordDelivery: (payload: {
    recordId: string;
    evaluationTitle: string;
    assigneeName: string;
    actualDeliveryDate: string;
    notes?: string;
    recordedBy?: string;
    sourceKind?: 'institution' | 'researcher' | 'manual';
  }) => {ok: boolean; error?: string};
  onCorrectDelivery: (payload: {
    recordId: string;
    originalEvent: EvaluationDeliveryEvent;
    newActualDeliveryDate: string;
    newEvaluationTitle: string;
    newAssigneeName: string;
    reasonNote: string;
    recordedBy?: string;
  }) => {ok: boolean; error?: string};
}

export const DeliveryModal: React.FC<DeliveryModalProps> = ({
  record,
  sourceKind = 'manual',
  defaultTitle = '',
  defaultAssignee = '',
  editingEvent,
  onClose,
  onRecordDelivery,
  onCorrectDelivery,
}) => {
  const isCorrection = Boolean(editingEvent);

  const [evaluationTitle, setEvaluationTitle] = useState(
    editingEvent ? editingEvent.evaluationTitle : defaultTitle,
  );
  const [assigneeName, setAssigneeName] = useState(
    editingEvent ? editingEvent.assigneeName : defaultAssignee,
  );
  // CRITICAL: When creating a new delivery event, actualDeliveryDate starts EMPTY
  // so the user explicitly chooses the real delivery date instead of silently defaulting to today.
  const [actualDeliveryDate, setActualDeliveryDate] = useState(
    editingEvent ? editingEvent.actualDeliveryDate : '',
  );
  const [recordedBy, setRecordedBy] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');

  useEscapeKey(onClose);

  const knownAssignees = useMemo(
    () =>
      Array.from(
        new Set([
          ...record.institutionAssignees,
          ...record.researcherAssignees,
          ...(defaultAssignee ? [defaultAssignee] : []),
        ]),
      ).filter(Boolean),
    [record.institutionAssignees, record.researcherAssignees, defaultAssignee],
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (isCorrection && editingEvent) {
      const res = onCorrectDelivery({
        recordId: record.id,
        originalEvent: editingEvent,
        newActualDeliveryDate: actualDeliveryDate,
        newEvaluationTitle: evaluationTitle,
        newAssigneeName: assigneeName,
        reasonNote: notes,
        recordedBy,
      });
      if (!res.ok) {
        setError(res.error || 'ثبت اصلاحیه امکان‌پذیر نیست.');
        return;
      }
      onClose();
      return;
    }

    const res = onRecordDelivery({
      recordId: record.id,
      evaluationTitle,
      assigneeName,
      actualDeliveryDate,
      notes,
      recordedBy,
      sourceKind,
    });
    if (!res.ok) {
      setError(res.error || 'ثبت رویداد تحویل امکان‌پذیر نیست.');
      return;
    }
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isCorrection ? 'اصلاح تاریخ تحویل ارزیابی' : 'ثبت تحویل ارزیابی'}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
    >
      <div className="flex max-h-[92vh] w-full max-w-lg flex-col rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-100 px-5 py-4 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
              {isCorrection ? (
                <History className="h-5 w-5" />
              ) : (
                <ClipboardCheck className="h-5 w-5" />
              )}
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                {isCorrection
                  ? 'ثبت اصلاحیه قابل رهگیری برای تحویل'
                  : 'ثبت دائمی تحویل ارزیابی / وظیفه'}
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 line-clamp-1">
                {record.fullName} — {record.title}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="بستن پنجره تحویل"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 space-y-4">
          {isCorrection && editingEvent && (
            <div className="rounded-xl border border-amber-200 bg-amber-50/80 p-3 text-xs text-amber-900 space-y-1 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
              <p className="font-bold">
                رویداد اصلی پاک یا بازنویسی نمی‌شود؛ یک رکورد اصلاح‌شده جدید با پیوند به آن ثبت می‌گردد.
              </p>
              <p>
                ثبت قبلی: <strong>{editingEvent.evaluationTitle}</strong> —{' '}
                {editingEvent.assigneeName} — تاریخ واقعی قبلی:{' '}
                <strong className="tabular-nums">
                  {formatPersianDate(editingEvent.actualDeliveryDate)}
                </strong>
              </p>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300"
            >
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Evaluation Title */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
              عنوان یا شماره ارزیابی / وظیفه <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              value={evaluationTitle}
              onChange={(e) => setEvaluationTitle(e.target.value)}
              placeholder="مثلاً: ارزیابی ۳"
              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-indigo-400 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>

          {/* Assignee / Professor */}
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
              نام استاد / شخص مسئول <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              value={assigneeName}
              onChange={(e) => setAssigneeName(e.target.value)}
              placeholder="مثلاً: استاد محمدی"
              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-indigo-400 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
            {knownAssignees.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                <span className="text-slate-400">اساتید مرتبط با این پرونده:</span>
                {knownAssignees.map((person) => (
                  <button
                    key={person}
                    type="button"
                    onClick={() => setAssigneeName(person)}
                    className={`rounded-md border px-2 py-0.5 transition cursor-pointer ${
                      assigneeName === person
                        ? 'border-slate-900 bg-slate-900 text-white dark:border-slate-200 dark:bg-slate-100 dark:text-slate-900'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    {person}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Actual Delivery Date vs System Recording Timestamp */}
          <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 sm:grid-cols-2 dark:border-slate-700 dark:bg-slate-800/40">
            <div>
              <label className="block text-xs font-semibold text-slate-800 dark:text-slate-100 mb-1">
                تاریخ واقعی تحویل (شمسی) <span className="text-rose-500">*</span>
              </label>
              <JalaliDatePicker
                value={actualDeliveryDate}
                onChange={(val) => {
                  setActualDeliveryDate(val);
                  if (error) setError('');
                }}
                placeholder="انتخاب تاریخ واقعی تحویل"
                ariaLabel="تاریخ واقعی تحویل شمسی"
                required
              />
              <p className="mt-1 text-[10px] text-slate-500 dark:text-slate-400">
                تاریخی که کار واقعاً تحویل داده شده است (اجباری).
              </p>
            </div>

            <div className="flex flex-col justify-between rounded-lg border border-dashed border-slate-300 bg-white px-3 py-2 dark:border-slate-600 dark:bg-slate-900">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                <Clock className="h-3.5 w-3.5 text-slate-400" />
                <span>زمان ثبت در سیستم (خودکار)</span>
              </div>
              <p className="mt-1 text-xs font-medium text-slate-700 tabular-nums dark:text-slate-200">
                {formatPersianDateTime(new Date().toISOString())}
              </p>
              <p className="mt-0.5 text-[10px] text-slate-400">
                جدا از تاریخ واقعی تحویل ذخیره می‌شود.
              </p>
            </div>
          </div>

          {/* Recorded By (Optional) */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
              ثبت‌کننده (اختیاری)
            </label>
            <input
              type="text"
              value={recordedBy}
              onChange={(e) => setRecordedBy(e.target.value)}
              placeholder="نام کاربر ثبت‌کننده (در صورت تمایل)"
              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-indigo-400 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>

          {/* Notes / Correction Reason */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
              {isCorrection ? (
                <>
                  علت اصلاح تاریخ/جزئیات <span className="text-rose-500">*</span>
                </>
              ) : (
                'توضیحات تکمیلی (اختیاری)'
              )}
            </label>
            <textarea
              rows={2}
              required={isCorrection}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={
                isCorrection
                  ? 'مثلاً: تاریخ واقعی تحویل طبق نامه دبیرخانه ۲ روز قبل‌تر بوده است...'
                  : 'توضیح درباره نحوه دریافت فایل، پیوست‌ها یا نکات داوری...'
              }
              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-indigo-400 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
            >
              انصراف
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-5 py-2 text-xs font-semibold text-white cursor-pointer"
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>{isCorrection ? 'ثبت اصلاحیه در تاریخچه' : 'ثبت تحویل در تاریخچه'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
