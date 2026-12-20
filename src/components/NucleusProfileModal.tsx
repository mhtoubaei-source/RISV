import React, {useEffect, useState} from 'react';
import {Building2, FileText, Plus, Trash2, Users, X} from 'lucide-react';
import {useEscapeKey} from '../hooks/useEscapeKey';
import {NucleusMember, NucleusProfile, NucleusReport} from '../types/research';
import {formatPersianDate, generateId, toPersianDigits} from '../utils/dateAndFormat';

interface NucleusProfileModalProps {
  nuclei: NucleusProfile[];
  activeNucleusId: string;
  onClose: () => void;
  onSelectActiveNucleus: (id: string) => void;
  onSaveNucleus: (updated: NucleusProfile) => void;
  onCreateNucleus: (created: NucleusProfile) => void;
}

export const NucleusProfileModal: React.FC<NucleusProfileModalProps> = ({
  nuclei,
  activeNucleusId,
  onClose,
  onSelectActiveNucleus,
  onSaveNucleus,
  onCreateNucleus,
}) => {
  const current = nuclei.find((n) => n.id === activeNucleusId) ?? nuclei[0];

  const [tab, setTab] = useState<'info' | 'members' | 'reports'>('info');
  const [name, setName] = useState(current.name);
  const [supervisor, setSupervisor] = useState(current.supervisor);
  const [description, setDescription] = useState(current.description);

  const [memberName, setMemberName] = useState('');
  const [memberRole, setMemberRole] = useState('');
  const [memberAffiliation, setMemberAffiliation] = useState('');
  const [confirmMemberDeleteId, setConfirmMemberDeleteId] = useState<string | null>(null);

  const [reportTitle, setReportTitle] = useState('');
  const [reportDate, setReportDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [reportAuthor, setReportAuthor] = useState(current.supervisor);
  const [reportSummary, setReportSummary] = useState('');
  const [confirmReportDeleteId, setConfirmReportDeleteId] = useState<string | null>(null);

  useEscapeKey(onClose);

  // Sync local form whenever active nucleus changes externally
  useEffect(() => {
    setName(current.name);
    setSupervisor(current.supervisor);
    setDescription(current.description);
    setReportAuthor(current.supervisor);
    setConfirmMemberDeleteId(null);
    setConfirmReportDeleteId(null);
  }, [current.id, current.name, current.supervisor, current.description]);

  const handleSwitchNucleus = (id: string) => {
    if (!nuclei.some((n) => n.id === id)) return;
    onSelectActiveNucleus(id);
  };

  const handleSaveGeneral = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onSaveNucleus({
      ...current,
      name: name.trim(),
      supervisor: supervisor.trim(),
      description: description.trim(),
    });
  };

  const handleAddNewNucleus = () => {
    const created: NucleusProfile = {
      id: generateId('nuc'),
      name: 'هسته علمی جدید',
      supervisor: 'تعیین نشده',
      establishedDate: new Date().toISOString().slice(0, 10),
      description: '',
      currentStageId: 'stage_formation',
      members: [],
      reports: [],
    };
    onCreateNucleus(created);
    setTab('info');
  };

  const handleAddMember = (e: React.FormEvent) => {
    e.preventDefault();
    if (!memberName.trim()) return;
    const newMember: NucleusMember = {
      id: generateId('mem'),
      name: memberName.trim(),
      role: memberRole.trim() || 'عضو پژوهشگر',
      affiliation: memberAffiliation.trim(),
    };
    onSaveNucleus({
      ...current,
      members: [...current.members, newMember],
    });
    setMemberName('');
    setMemberRole('');
    setMemberAffiliation('');
  };

  const handleRemoveMember = (memberId: string) => {
    onSaveNucleus({
      ...current,
      members: current.members.filter((m) => m.id !== memberId),
    });
    setConfirmMemberDeleteId(null);
  };

  const handleAddReport = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportTitle.trim() || !reportSummary.trim()) return;
    const newReport: NucleusReport = {
      id: generateId('rep'),
      title: reportTitle.trim(),
      date: reportDate || new Date().toISOString().slice(0, 10),
      author: reportAuthor.trim() || current.supervisor,
      summary: reportSummary.trim(),
      createdAt: new Date().toISOString(),
    };
    onSaveNucleus({
      ...current,
      reports: [newReport, ...current.reports],
    });
    setReportTitle('');
    setReportSummary('');
  };

  const handleDeleteReport = (reportId: string) => {
    onSaveNucleus({
      ...current,
      reports: current.reports.filter((r) => r.id !== reportId),
    });
    setConfirmReportDeleteId(null);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="مشخصات هسته علمی"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
    >
      <div className="flex max-h-[90vh] w-full max-w-3xl flex-col rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
              <Building2 className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                مشخصات هسته علمی
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                تعریف و ویرایش هسته، استاد راهنما، اعضا و گزارش‌های دوره‌ای
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <select
              value={current.id}
              onChange={(e) => handleSwitchNucleus(e.target.value)}
              aria-label="انتخاب هسته علمی"
              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              {nuclei.map((n) => (
                <option key={n.id} value={n.id}>
                  {n.name}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={handleAddNewNucleus}
              className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>هسته جدید</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="بستن مشخصات هسته"
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="border-b border-slate-100 px-5 py-2.5 dark:border-slate-800">
          <div className="inline-flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => setTab('info')}
              className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                tab === 'info'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <Building2 className="h-3.5 w-3.5" />
              <span>اطلاعات کلی هسته</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('members')}
              className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                tab === 'members'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <Users className="h-3.5 w-3.5" />
              <span>اعضای هسته ({toPersianDigits(current.members.length)})</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('reports')}
              className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                tab === 'reports'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <FileText className="h-3.5 w-3.5" />
              <span>گزارش‌های دوره‌ای ({toPersianDigits(current.reports.length)})</span>
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5">
          {tab === 'info' && (
            <form onSubmit={handleSaveGeneral} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                  نام هسته علمی
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-slate-400 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                  نام استاد راهنما / مسئول هسته
                </label>
                <input
                  type="text"
                  required
                  value={supervisor}
                  onChange={(e) => setSupervisor(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-slate-400 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                  شرح مأموریت و محورهای پژوهشی هسته
                </label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="توضیحات کلی درباره اهداف و موضوعات محوری هسته..."
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-slate-400 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  className="rounded-lg bg-accent px-5 py-2 text-xs font-semibold text-white cursor-pointer"
                >
                  ذخیره مشخصات هسته
                </button>
              </div>
            </form>
          )}

          {tab === 'members' && (
            <div className="space-y-4">
              <form
                onSubmit={handleAddMember}
                className="grid grid-cols-1 gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-800/40 sm:grid-cols-4"
              >
                <input
                  type="text"
                  required
                  value={memberName}
                  onChange={(e) => setMemberName(e.target.value)}
                  placeholder="نام و نام خانوادگی عضو"
                  className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
                <input
                  type="text"
                  value={memberRole}
                  onChange={(e) => setMemberRole(e.target.value)}
                  placeholder="سمت (مثلاً: پژوهشگر، دبیر)"
                  className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
                <input
                  type="text"
                  value={memberAffiliation}
                  onChange={(e) => setMemberAffiliation(e.target.value)}
                  placeholder="مقطع / وابستگی علمی"
                  className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
                <button
                  type="submit"
                  className="flex items-center justify-center gap-1 rounded-lg bg-accent px-3 py-2 text-xs font-semibold text-white cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>افزودن عضو</span>
                </button>
              </form>

              {current.members.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-200 py-8 text-center text-xs text-slate-400 dark:border-slate-700">
                  هنوز عضوی برای این هسته ثبت نشده است.
                </div>
              ) : (
                <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
                  {current.members.map((m) => (
                    <div key={m.id} className="flex items-center justify-between px-4 py-3">
                      <div>
                        <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
                          {m.name}
                        </p>
                        <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                          {m.role}
                          {m.affiliation ? ` · ${m.affiliation}` : ''}
                        </p>
                      </div>
                      {confirmMemberDeleteId === m.id ? (
                        <div className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2 py-1 dark:border-rose-900 dark:bg-rose-950/60">
                          <button
                            type="button"
                            onClick={() => handleRemoveMember(m.id)}
                            className="text-[11px] font-bold text-rose-700 dark:text-rose-300 cursor-pointer"
                          >
                            تایید حذف
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmMemberDeleteId(null)}
                            className="text-[11px] text-slate-500 dark:text-slate-400 cursor-pointer"
                          >
                            لغو
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmMemberDeleteId(m.id)}
                          aria-label={`حذف عضو ${m.name}`}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/50 dark:hover:text-rose-400 cursor-pointer"
                          title="حذف عضو"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'reports' && (
            <div className="space-y-4">
              <form
                onSubmit={handleAddReport}
                className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-800/40"
              >
                <h3 className="text-xs font-bold text-slate-800 dark:text-slate-100">
                  ثبت گزارش دوره‌ای جدید
                </h3>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                  <input
                    type="text"
                    required
                    value={reportTitle}
                    onChange={(e) => setReportTitle(e.target.value)}
                    placeholder="عنوان گزارش (مثلاً: گزارش ماهانه آذر)"
                    className="sm:col-span-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  />
                  <input
                    type="date"
                    value={reportDate}
                    onChange={(e) => setReportDate(e.target.value)}
                    className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 tabular-nums focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  />
                </div>
                <input
                  type="text"
                  value={reportAuthor}
                  onChange={(e) => setReportAuthor(e.target.value)}
                  placeholder="نام ثبت‌کننده / نویسنده گزارش"
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
                <textarea
                  required
                  rows={3}
                  value={reportSummary}
                  onChange={(e) => setReportSummary(e.target.value)}
                  placeholder="خلاصه دستاوردها، چالش‌ها و برنامه‌های دوره پیش‌رو..."
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
                <div className="flex justify-end">
                  <button
                    type="submit"
                    className="flex items-center gap-1 rounded-lg bg-accent px-4 py-2 text-xs font-semibold text-white cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>ثبت گزارش دوره‌ای</span>
                  </button>
                </div>
              </form>

              <div className="space-y-3">
                {current.reports.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-200 py-8 text-center text-xs text-slate-400 dark:border-slate-700">
                    هنوز گزارش دوره‌ای برای این هسته ثبت نشده است.
                  </div>
                ) : (
                  current.reports.map((rep) => (
                    <div
                      key={rep.id}
                      className="rounded-xl border border-slate-200 bg-white p-4 space-y-2 dark:border-slate-800 dark:bg-slate-800/40"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100">
                            {rep.title}
                          </h4>
                          <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                            {rep.author} ·{' '}
                            <span className="tabular-nums">{formatPersianDate(rep.date)}</span>
                          </p>
                        </div>
                        {confirmReportDeleteId === rep.id ? (
                          <div className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2 py-1 dark:border-rose-900 dark:bg-rose-950/60">
                            <button
                              type="button"
                              onClick={() => handleDeleteReport(rep.id)}
                              className="text-[11px] font-bold text-rose-700 dark:text-rose-300 cursor-pointer"
                            >
                              تایید حذف
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmReportDeleteId(null)}
                              className="text-[11px] text-slate-500 dark:text-slate-400 cursor-pointer"
                            >
                              لغو
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmReportDeleteId(rep.id)}
                            aria-label={`حذف گزارش ${rep.title}`}
                            className="rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/50 dark:hover:text-rose-400 cursor-pointer"
                            title="حذف گزارش"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                      <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                        {rep.summary}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
