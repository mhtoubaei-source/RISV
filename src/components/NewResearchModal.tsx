import React, {useState} from 'react';
import {Plus, X} from 'lucide-react';
import {useEscapeKey} from '../hooks/useEscapeKey';
import {ResearchRecord, StatusOption} from '../types/research';
import {generateId} from '../utils/dateAndFormat';
import {parseOptionalBudget} from '../utils/finance';

interface NewResearchModalProps {
  institutionOptions: StatusOption[];
  researcherOptions: StatusOption[];
  financeOptions: StatusOption[];
  onClose: () => void;
  onCreate: (record: ResearchRecord) => void;
}

export const NewResearchModal: React.FC<NewResearchModalProps> = ({
  institutionOptions,
  researcherOptions,
  financeOptions,
  onClose,
  onCreate,
}) => {
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [title, setTitle] = useState('');
  const [approvedBudget, setApprovedBudget] = useState('');
  const [institutionStatusId, setInstitutionStatusId] = useState(
    institutionOptions[0]?.id ?? 'inst_awaiting_paper',
  );
  const [institutionAssignee, setInstitutionAssignee] = useState('');
  const [researcherStatusId, setResearcherStatusId] = useState(
    researcherOptions[0]?.id ?? 'res_delivered',
  );
  const [financialStatusId, setFinancialStatusId] = useState(
    financeOptions[0]?.id ?? 'fin_unpaid',
  );
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEscapeKey(onClose);

  const safeInstId = institutionOptions.some((o) => o.id === institutionStatusId)
    ? institutionStatusId
    : (institutionOptions[0]?.id ?? '');
  const safeResId = researcherOptions.some((o) => o.id === researcherStatusId)
    ? researcherStatusId
    : (researcherOptions[0]?.id ?? '');
  const safeFinId = financeOptions.some((o) => o.id === financialStatusId)
    ? financialStatusId
    : (financeOptions[0]?.id ?? '');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setFormError('');

    const trimmedName = fullName.trim();
    const trimmedTitle = title.trim();
    if (!trimmedName) {
      setFormError('لطفاً نام و نام خانوادگی پژوهشگر را وارد کنید.');
      return;
    }
    if (!trimmedTitle) {
      setFormError('لطفاً عنوان پژوهش را وارد کنید.');
      return;
    }

    const parsedBudget = parseOptionalBudget(approvedBudget);
    if (!parsedBudget.ok) {
      setFormError(parsedBudget.error || 'مبلغ مصوب نامعتبر است.');
      return;
    }

    setSubmitting(true);
    try {
      const now = new Date().toISOString();
      const instLabel = institutionOptions.find((o) => o.id === safeInstId)?.label ?? '';
      const assignees = Array.from(
        new Set(
          institutionAssignee
            .split(/[،,]/)
            .map((s) => s.trim())
            .filter(Boolean),
        ),
      );

      const record: ResearchRecord = {
        id: generateId('rec'),
        fullName: trimmedName,
        phone: phone.trim(),
        title: trimmedTitle,
        institutionStatusId: safeInstId,
        institutionAssignees: assignees,
        institutionStatusChangedAt: now,
        researcherStatusId: safeResId,
        researcherAssignees: [],
        researcherStatusChangedAt: now,
        financialStatusId: safeFinId,
        ...(parsedBudget.value !== undefined ? {approvedBudget: parsedBudget.value} : {}),
        payments: [],
        notes: notes.trim(),
        customFields: {},
        createdAt: now,
        updatedAt: now,
        history: [
          {
            id: generateId('h'),
            timestamp: now,
            fieldLabel: 'ثبت اولیه پرونده',
            previousValue: '—',
            newValue: instLabel || 'ثبت شد',
            detail: assignees.length > 0 ? `اسامی مرتبط: ${assignees.join('، ')}` : undefined,
          },
        ],
      };

      onCreate(record);
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="ثبت پرونده پژوهش جدید"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
    >
      <div className="flex max-h-[90vh] w-full max-w-lg flex-col rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 dark:border-slate-800">
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
            ثبت پرونده پژوهش جدید
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="بستن فرم"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="flex-1 overflow-y-auto p-5 space-y-4">
          {formError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                نام و نام خانوادگی پژوهشگر <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="مثلاً: دکتر علی اکبری"
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-slate-400 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                شماره تماس
              </label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="09120000000"
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 font-mono tabular-nums focus:border-slate-400 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
              عنوان پژوهش <span className="text-rose-500">*</span>
            </label>
            <textarea
              rows={2}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="عنوان دقیق پژوهش یا مقاله علمی..."
              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-slate-400 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                وضعیت اولیه مؤسسه
              </label>
              <select
                value={safeInstId}
                onChange={(e) => setInstitutionStatusId(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-slate-400 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                {institutionOptions.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                وضعیت اولیه پژوهشگر
              </label>
              <select
                value={safeResId}
                onChange={(e) => setResearcherStatusId(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-slate-400 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                {researcherOptions.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                نام استاد / ارزیاب مرتبط (اختیاری)
              </label>
              <input
                type="text"
                value={institutionAssignee}
                onChange={(e) => setInstitutionAssignee(e.target.value)}
                placeholder="مثلاً: استاد جعفری، دکتر رضایی"
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-slate-400 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                وضعیت مالی اولیه
              </label>
              <select
                value={safeFinId}
                onChange={(e) => setFinancialStatusId(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-slate-400 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                {financeOptions.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                مبلغ مصوب / توافق‌شده (اختیاری، تومان)
              </label>
              <input
                type="text"
                inputMode="numeric"
                value={approvedBudget}
                onChange={(e) => setApprovedBudget(e.target.value)}
                placeholder="مثلاً 10000000"
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 tabular-nums focus:border-slate-400 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                توضیحات کوتاه
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="نکات خاص یا پیگیری‌های آتی..."
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-slate-400 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-4 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
            >
              انصراف
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="flex items-center gap-1.5 rounded-lg bg-accent px-5 py-2 text-xs font-semibold text-white disabled:opacity-50 cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>ثبت پژوهش</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
