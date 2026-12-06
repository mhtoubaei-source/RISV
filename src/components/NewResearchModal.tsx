import React, {useState} from 'react';
import {Plus, X} from 'lucide-react';
import {ResearchRecord, StatusOption} from '../types/research';
import {generateId} from '../utils/dateAndFormat';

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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !title.trim()) return;

    const now = new Date().toISOString();
    const instLabel =
      institutionOptions.find((o) => o.id === institutionStatusId)?.label ?? '';
    const assignees = institutionAssignee
      .split(/[،,]/)
      .map((s) => s.trim())
      .filter(Boolean);

    const record: ResearchRecord = {
      id: generateId('rec'),
      fullName: fullName.trim(),
      phone: phone.trim(),
      title: title.trim(),
      institutionStatusId,
      institutionAssignees: assignees,
      institutionStatusChangedAt: now,
      researcherStatusId,
      researcherAssignees: [],
      researcherStatusChangedAt: now,
      financialStatusId,
      payments: [],
      notes: notes.trim(),
      customFields: {},
      createdAt: now,
      history: [
        {
          id: generateId('h'),
          timestamp: now,
          fieldLabel: 'ثبت اولیه پرونده',
          previousValue: '—',
          newValue: instLabel,
          detail: assignees.length > 0 ? `اسامی مرتبط: ${assignees.join('، ')}` : undefined,
        },
      ],
    };

    onCreate(record);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="flex max-h-[90vh] w-full max-w-lg flex-col rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <h2 className="text-base font-bold text-slate-900">ثبت پرونده پژوهش جدید</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                نام و نام خانوادگی پژوهشگر <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="مثلاً: دکتر علی اکبری"
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-slate-400 focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                شماره تماس
              </label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="09120000000"
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 font-mono tabular-nums focus:border-slate-400 focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              عنوان پژوهش <span className="text-rose-500">*</span>
            </label>
            <textarea
              required
              rows={2}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="عنوان دقیق پژوهش یا مقاله علمی..."
              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-slate-400 focus:bg-white focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                وضعیت اولیه مؤسسه
              </label>
              <select
                value={institutionStatusId}
                onChange={(e) => setInstitutionStatusId(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-slate-400 focus:bg-white focus:outline-none"
              >
                {institutionOptions.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                وضعیت اولیه پژوهشگر
              </label>
              <select
                value={researcherStatusId}
                onChange={(e) => setResearcherStatusId(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-slate-400 focus:bg-white focus:outline-none"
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
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                نام استاد / ارزیاب مرتبط (اختیاری)
              </label>
              <input
                type="text"
                value={institutionAssignee}
                onChange={(e) => setInstitutionAssignee(e.target.value)}
                placeholder="مثلاً: استاد جعفری، دکتر رضایی"
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-slate-400 focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                وضعیت مالی اولیه
              </label>
              <select
                value={financialStatusId}
                onChange={(e) => setFinancialStatusId(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-slate-400 focus:bg-white focus:outline-none"
              >
                {financeOptions.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              توضیحات کوتاه
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="نکات خاص یا پیگیری‌های آتی..."
              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-slate-400 focus:bg-white focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              انصراف
            </button>
            <button
              type="submit"
              className="flex items-center gap-1.5 rounded-lg bg-slate-900 px-5 py-2 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer"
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
