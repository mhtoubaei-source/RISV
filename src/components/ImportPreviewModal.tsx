import React, {useState} from 'react';
import {AlertCircle, AlertTriangle, CheckCircle2, FileSpreadsheet, X} from 'lucide-react';
import {ImportPreviewResult} from '../types/research';
import {useEscapeKey} from '../hooks/useEscapeKey';
import {toPersianDigits} from '../utils/dateAndFormat';

interface ImportPreviewModalProps {
  preview: ImportPreviewResult;
  onCancel: () => void;
  onConfirm: (includeDuplicates: boolean) => void;
}

export const ImportPreviewModal: React.FC<ImportPreviewModalProps> = ({
  preview,
  onCancel,
  onConfirm,
}) => {
  const [includeDuplicates, setIncludeDuplicates] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEscapeKey(onCancel);

  const duplicateCount = preview.validRows.filter((r) => r.isDuplicate).length;
  const freshCount = preview.validRows.length - duplicateCount;
  const finalImportCount = includeDuplicates ? preview.validRows.length : freshCount;

  const handleConfirm = () => {
    if (submitting || finalImportCount === 0) return;
    setSubmitting(true);
    try {
      onConfirm(includeDuplicates);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="پیش‌نمایش ورود اطلاعات از اکسل یا CSV"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
    >
      <div className="flex max-h-[90vh] w-full max-w-3xl flex-col rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-100 px-5 py-4 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
              <FileSpreadsheet className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                پیش‌نمایش و بررسی فایل قبل از ثبت
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                فایل: {preview.fileName} — هیچ رکورد قبلی حذف یا بازنویسی نمی‌شود.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="بستن پیش‌نمایش"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {/* Summary Stats */}
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-800/50">
              <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                کل ردیف‌های فایل
              </span>
              <span className="mt-1 block text-lg font-bold text-slate-900 tabular-nums dark:text-slate-100">
                {toPersianDigits(preview.totalRows)}
              </span>
            </div>
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 dark:border-emerald-900/60 dark:bg-emerald-950/40">
              <span className="block text-[11px] text-emerald-700 dark:text-emerald-300">
                ردیف‌های جدید معتبر
              </span>
              <span className="mt-1 block text-lg font-bold text-emerald-800 tabular-nums dark:text-emerald-200">
                {toPersianDigits(freshCount)}
              </span>
            </div>
            <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3 dark:border-amber-900/60 dark:bg-amber-950/40">
              <span className="block text-[11px] text-amber-800 dark:text-amber-300">
                تکراری شناسایی‌شده
              </span>
              <span className="mt-1 block text-lg font-bold text-amber-900 tabular-nums dark:text-amber-200">
                {toPersianDigits(duplicateCount)}
              </span>
            </div>
            <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-3 dark:border-rose-900/60 dark:bg-rose-950/40">
              <span className="block text-[11px] text-rose-700 dark:text-rose-300">
                ردیف‌های دارای خطا
              </span>
              <span className="mt-1 block text-lg font-bold text-rose-800 tabular-nums dark:text-rose-200">
                {toPersianDigits(preview.errorRows.length)}
              </span>
            </div>
          </div>

          {/* Duplicate Handling Policy */}
          {duplicateCount > 0 && (
            <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-3.5 text-xs dark:border-amber-900/60 dark:bg-amber-950/30">
              <p className="font-bold text-amber-900 dark:text-amber-200 mb-2">
                نحوه برخورد با {toPersianDigits(duplicateCount)} ردیف تکراری:
              </p>
              <div className="flex flex-col gap-2 sm:flex-row sm:gap-5">
                <label className="flex items-center gap-2 text-amber-900 dark:text-amber-100 cursor-pointer">
                  <input
                    type="radio"
                    name="dupPolicy"
                    checked={!includeDuplicates}
                    onChange={() => setIncludeDuplicates(false)}
                  />
                  <span>رد کردن موارد تکراری (پیشنهادی)</span>
                </label>
                <label className="flex items-center gap-2 text-amber-900 dark:text-amber-100 cursor-pointer">
                  <input
                    type="radio"
                    name="dupPolicy"
                    checked={includeDuplicates}
                    onChange={() => setIncludeDuplicates(true)}
                  />
                  <span>ورود موارد تکراری به‌عنوان ردیف جدید</span>
                </label>
              </div>
            </div>
          )}

          {/* New Columns / Status Options Info */}
          {(preview.addedColumns.length > 0 ||
            preview.addedInstitutionOptions.length > 0 ||
            preview.addedResearcherOptions.length > 0) && (
            <div className="rounded-xl border border-indigo-200 bg-indigo-50/50 p-3 text-xs text-indigo-900 space-y-1 dark:border-indigo-900/60 dark:bg-indigo-950/30 dark:text-indigo-200">
              {preview.addedColumns.length > 0 && (
                <p>
                  ستون‌های سفارشی جدید:{' '}
                  <strong>{preview.addedColumns.map((c) => c.label).join('، ')}</strong>
                </p>
              )}
              {preview.addedInstitutionOptions.length > 0 && (
                <p>
                  گزینه‌های جدید وضعیت مؤسسه:{' '}
                  <strong>
                    {preview.addedInstitutionOptions.map((o) => o.label).join('، ')}
                  </strong>
                </p>
              )}
              {preview.addedResearcherOptions.length > 0 && (
                <p>
                  گزینه‌های جدید وضعیت پژوهشگر:{' '}
                  <strong>
                    {preview.addedResearcherOptions.map((o) => o.label).join('، ')}
                  </strong>
                </p>
              )}
            </div>
          )}

          {/* Row Errors */}
          {preview.errorRows.length > 0 && (
            <div className="rounded-xl border border-rose-200 bg-rose-50/50 p-3 space-y-1.5 dark:border-rose-900/60 dark:bg-rose-950/30">
              <div className="flex items-center gap-1.5 text-xs font-bold text-rose-800 dark:text-rose-200">
                <AlertCircle className="h-4 w-4" />
                <span>خطاهای ردیف‌ها (این ردیف‌ها وارد نخواهند شد):</span>
              </div>
              <ul className="max-h-28 overflow-y-auto space-y-1 text-xs text-rose-700 dark:text-rose-300 pr-4 list-disc">
                {preview.errorRows.map((err, i) => (
                  <li key={`${err.rowNumber}-${i}`}>
                    ردیف {toPersianDigits(err.rowNumber)}: {err.message}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Preview Table */}
          <div className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800">
            <div className="max-h-60 overflow-auto">
              <table className="w-full text-right text-xs">
                <thead className="sticky top-0 bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                  <tr>
                    <th className="px-3 py-2 font-semibold">ردیف</th>
                    <th className="px-3 py-2 font-semibold">نام پژوهشگر</th>
                    <th className="px-3 py-2 font-semibold">شماره تماس</th>
                    <th className="px-3 py-2 font-semibold">عنوان پژوهش</th>
                    <th className="px-3 py-2 font-semibold">وضعیت بررسی</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {preview.validRows.slice(0, 100).map((item) => (
                    <tr
                      key={item.rowNumber}
                      className={
                        item.isDuplicate
                          ? 'bg-amber-50/50 dark:bg-amber-950/20'
                          : 'bg-white dark:bg-slate-900'
                      }
                    >
                      <td className="px-3 py-2 tabular-nums text-slate-500">
                        {toPersianDigits(item.rowNumber)}
                      </td>
                      <td className="px-3 py-2 font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">
                        {item.record.fullName}
                      </td>
                      <td className="px-3 py-2 font-mono tabular-nums text-slate-600 dark:text-slate-300 whitespace-nowrap">
                        {item.record.phone || '—'}
                      </td>
                      <td className="px-3 py-2 text-slate-700 dark:text-slate-300 max-w-[240px] truncate">
                        {item.record.title}
                      </td>
                      <td className="px-3 py-2 whitespace-nowrap">
                        {item.isDuplicate ? (
                          <span className="inline-flex items-center gap-1 rounded bg-amber-100 px-2 py-0.5 text-[11px] font-medium text-amber-800 dark:bg-amber-900/50 dark:text-amber-200">
                            <AlertTriangle className="h-3 w-3" />
                            {item.duplicateReason}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded bg-emerald-100 px-2 py-0.5 text-[11px] font-medium text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-200">
                            <CheckCircle2 className="h-3 w-3" />
                            آماده ورود
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {preview.validRows.length > 100 && (
              <div className="border-t border-slate-100 bg-slate-50 px-3 py-1.5 text-[11px] text-slate-500 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-400">
                نمایش ۱۰۰ ردیف اول از مجموع {toPersianDigits(preview.validRows.length)} ردیف معتبر.
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 px-5 py-3.5 dark:border-slate-800">
          <span className="text-xs text-slate-600 dark:text-slate-300">
            تعداد نهایی قابل ثبت:{' '}
            <strong className="tabular-nums">{toPersianDigits(finalImportCount)} ردیف</strong>
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onCancel}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
            >
              لغو عملیات
            </button>
            <button
              type="button"
              onClick={handleConfirm}
              disabled={finalImportCount === 0 || submitting}
              className="rounded-lg bg-accent px-5 py-2 text-xs font-semibold text-white disabled:opacity-40 cursor-pointer"
            >
              تایید و ثبت نهایی
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
