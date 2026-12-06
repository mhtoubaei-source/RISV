import React, {useState} from 'react';
import {
  Check,
  Copy,
  History,
  Pencil,
  Plus,
  Trash2,
  Wallet,
} from 'lucide-react';
import {
  ResearchRecord,
  StatusKind,
  StatusOption,
  TableColumn,
  TableDensity,
} from '../types/research';
import {formatCurrencyToman, toPersianDigits} from '../utils/dateAndFormat';
import {getOptionById, getTotalPaid, isDelayedRecord} from '../utils/storageAndFilters';
import {AdvancedStatusCell} from './AdvancedStatusCell';

interface ResearchTableProps {
  records: ResearchRecord[];
  columns: TableColumn[];
  institutionOptions: StatusOption[];
  researcherOptions: StatusOption[];
  financeOptions: StatusOption[];
  delayThresholdDays?: number;
  tableDensity?: TableDensity;
  onUpdateField: (recordId: string, field: 'fullName' | 'phone' | 'title' | 'notes', value: string) => void;
  onUpdateCustomField: (recordId: string, columnKey: string, value: string) => void;
  onChangeStatus: (recordId: string, kind: 'institution' | 'researcher', newStatusId: string) => void;
  onUpdateAssignees: (recordId: string, kind: 'institution' | 'researcher', assignees: string[]) => void;
  onOpenOptionsManager: (kind: StatusKind) => void;
  onOpenHistory: (recordId: string) => void;
  onOpenFinance: (recordId: string) => void;
  onDeleteRecord: (recordId: string) => void;
  onAddNewRecord: () => void;
}

interface InlineTextCellProps {
  value: string;
  placeholder: string;
  multiline?: boolean;
  onSave: (val: string) => void;
  className?: string;
}

const InlineTextCell: React.FC<InlineTextCellProps> = ({
  value,
  placeholder,
  multiline = false,
  onSave,
  className = '',
}) => {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);

  const commit = () => {
    setEditing(false);
    if (draft.trim() !== value.trim()) {
      onSave(draft.trim());
    }
  };

  if (editing) {
    return multiline ? (
      <textarea
        autoFocus
        rows={2}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            setDraft(value);
            setEditing(false);
          }
        }}
        className="w-full rounded-lg border border-indigo-400 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:outline-none dark:bg-slate-800 dark:text-slate-100"
      />
    ) : (
      <input
        autoFocus
        type="text"
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === 'Enter') commit();
          if (e.key === 'Escape') {
            setDraft(value);
            setEditing(false);
          }
        }}
        className="w-full rounded-lg border border-indigo-400 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:outline-none dark:bg-slate-800 dark:text-slate-100"
      />
    );
  }

  return (
    <div
      onClick={() => {
        setDraft(value);
        setEditing(true);
      }}
      title="برای ویرایش کلیک کنید"
      className={`group/edit flex cursor-text items-start justify-between gap-1.5 rounded-lg px-1.5 py-1 transition hover:bg-slate-100/80 dark:hover:bg-slate-800/80 ${className}`}
    >
      <span
        className={`text-xs leading-relaxed ${
          value ? 'text-slate-800 dark:text-slate-200' : 'text-slate-400 dark:text-slate-500'
        }`}
      >
        {value || placeholder}
      </span>
      <Pencil className="mt-0.5 h-3 w-3 shrink-0 text-slate-300 opacity-0 transition group-hover/edit:opacity-100 dark:text-slate-600" />
    </div>
  );
};

export const ResearchTable: React.FC<ResearchTableProps> = ({
  records,
  columns,
  institutionOptions,
  researcherOptions,
  financeOptions,
  delayThresholdDays = 10,
  tableDensity = 'comfortable',
  onUpdateField,
  onUpdateCustomField,
  onChangeStatus,
  onUpdateAssignees,
  onOpenOptionsManager,
  onOpenHistory,
  onOpenFinance,
  onDeleteRecord,
  onAddNewRecord,
}) => {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [editingNameId, setEditingNameId] = useState<string | null>(null);
  const [nameDraft, setNameDraft] = useState('');

  const visibleColumns = columns.filter((col) => col.visible);
  const cellPy = tableDensity === 'compact' ? 'py-2' : 'py-3.5';

  const handleCopyPhone = (recordId: string, phone: string) => {
    if (!phone) return;
    navigator.clipboard?.writeText(phone).catch(() => {});
    setCopiedId(recordId);
    setTimeout(() => setCopiedId((prev) => (prev === recordId ? null : prev)), 1500);
  };

  if (records.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center dark:border-slate-700 dark:bg-slate-900">
        <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
          هیچ پژوهشی مطابق فیلتر یا جستجوی فعلی یافت نشد
        </p>
        <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
          می‌توانید فیلترها را به «همه موارد» برگردانید یا یک پرونده پژوهش جدید ثبت کنید.
        </p>
        <button
          type="button"
          onClick={onAddNewRecord}
          className="mt-4 flex items-center gap-1.5 rounded-lg bg-accent px-4 py-2 text-xs font-semibold text-white cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          <span>ثبت پژوهش جدید</span>
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Desktop Data Grid */}
      <div className="hidden md:block overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-right">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-600 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-300">
                <th className="w-10 px-3 py-3.5 text-center">#</th>
                {visibleColumns.map((col) => (
                  <th
                    key={col.id}
                    className={`px-3.5 py-3.5 whitespace-nowrap ${
                      col.key === 'title' ? 'min-w-[220px]' : ''
                    } ${col.key === 'notes' ? 'min-w-[180px]' : ''}`}
                  >
                    {col.label}
                  </th>
                ))}
                <th className="w-14 px-3 py-3.5 text-center">حذف</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {records.map((rec, index) => {
                const delayed = isDelayedRecord(rec, delayThresholdDays);
                const finOpt = getOptionById(financeOptions, rec.financialStatusId) ?? financeOptions[0];
                const totalPaid = getTotalPaid(rec);

                return (
                  <tr
                    key={rec.id}
                    className={`align-top transition hover:bg-slate-50/70 dark:hover:bg-slate-800/40 ${
                      delayed ? 'bg-rose-50/25 dark:bg-rose-950/15' : ''
                    }`}
                  >
                    <td className={`px-3 ${cellPy} text-center text-xs font-medium text-slate-400 tabular-nums`}>
                      {toPersianDigits(index + 1)}
                    </td>

                    {visibleColumns.map((col) => {
                      if (col.key === 'fullName') {
                        return (
                          <td key={col.id} className={`px-3.5 ${cellPy} min-w-[165px]`}>
                            {editingNameId === rec.id ? (
                              <input
                                autoFocus
                                type="text"
                                value={nameDraft}
                                onChange={(e) => setNameDraft(e.target.value)}
                                onBlur={() => {
                                  if (nameDraft.trim()) {
                                    onUpdateField(rec.id, 'fullName', nameDraft.trim());
                                  }
                                  setEditingNameId(null);
                                }}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    if (nameDraft.trim()) {
                                      onUpdateField(rec.id, 'fullName', nameDraft.trim());
                                    }
                                    setEditingNameId(null);
                                  } else if (e.key === 'Escape') {
                                    setEditingNameId(null);
                                  }
                                }}
                                className="w-full rounded-lg border border-indigo-400 bg-white px-2.5 py-1 text-xs font-semibold text-slate-900 focus:outline-none dark:bg-slate-800 dark:text-slate-100"
                              />
                            ) : (
                              <div className="flex items-start justify-between gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => onOpenHistory(rec.id)}
                                  title="مشاهده سوابق و تاریخچه خودکار تغییرات پرونده"
                                  className="group/name text-right cursor-pointer"
                                >
                                  <span className="text-xs font-semibold text-slate-900 underline decoration-slate-300 underline-offset-4 transition group-hover/name:text-indigo-700 group-hover/name:decoration-indigo-400 dark:text-slate-100 dark:decoration-slate-600 dark:group-hover/name:text-indigo-400">
                                    {rec.fullName}
                                  </span>
                                  <span className="mt-1 flex items-center gap-1 text-[11px] text-slate-400 group-hover/name:text-indigo-600 dark:text-slate-500 dark:group-hover/name:text-indigo-400">
                                    <History className="h-3 w-3" />
                                    <span className="tabular-nums">
                                      {toPersianDigits(rec.history.length)} سابقه
                                    </span>
                                  </span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setNameDraft(rec.fullName);
                                    setEditingNameId(rec.id);
                                  }}
                                  title="ویرایش نام"
                                  className="rounded p-1 text-slate-300 hover:bg-slate-100 hover:text-slate-700 dark:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200 cursor-pointer"
                                >
                                  <Pencil className="h-3 w-3" />
                                </button>
                              </div>
                            )}
                          </td>
                        );
                      }

                      if (col.key === 'phone') {
                        return (
                          <td key={col.id} className={`px-3.5 ${cellPy} whitespace-nowrap`}>
                            <div className="flex items-center gap-1.5">
                              <div className="min-w-[105px]">
                                <InlineTextCell
                                  value={rec.phone}
                                  placeholder="ثبت شماره..."
                                  onSave={(val) => onUpdateField(rec.id, 'phone', val)}
                                  className="tabular-nums font-mono text-left"
                                />
                              </div>
                              {rec.phone && (
                                <button
                                  type="button"
                                  onClick={() => handleCopyPhone(rec.id, rec.phone)}
                                  title="کپی سریع شماره"
                                  className={`rounded-md border px-1.5 py-1 text-[11px] transition cursor-pointer ${
                                    copiedId === rec.id
                                      ? 'border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                                      : 'border-slate-200 bg-white text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                                  }`}
                                >
                                  {copiedId === rec.id ? (
                                    <Check className="h-3 w-3" />
                                  ) : (
                                    <Copy className="h-3 w-3" />
                                  )}
                                </button>
                              )}
                            </div>
                          </td>
                        );
                      }

                      if (col.key === 'title') {
                        return (
                          <td key={col.id} className={`px-3.5 ${cellPy} max-w-[280px]`}>
                            <InlineTextCell
                              value={rec.title}
                              placeholder="عنوان پژوهش را وارد کنید..."
                              multiline
                              onSave={(val) => onUpdateField(rec.id, 'title', val)}
                            />
                          </td>
                        );
                      }

                      if (col.key === 'institutionStatus') {
                        return (
                          <td key={col.id} className={`px-3.5 ${cellPy}`}>
                            <AdvancedStatusCell
                              currentOptionId={rec.institutionStatusId}
                              options={institutionOptions}
                              assignees={rec.institutionAssignees}
                              changedAt={rec.institutionStatusChangedAt}
                              delayThresholdDays={delayThresholdDays}
                              onSelectStatus={(id) => onChangeStatus(rec.id, 'institution', id)}
                              onUpdateAssignees={(names) =>
                                onUpdateAssignees(rec.id, 'institution', names)
                              }
                              onOpenOptionsManager={() => onOpenOptionsManager('institution')}
                            />
                          </td>
                        );
                      }

                      if (col.key === 'researcherStatus') {
                        return (
                          <td key={col.id} className={`px-3.5 ${cellPy}`}>
                            <AdvancedStatusCell
                              currentOptionId={rec.researcherStatusId}
                              options={researcherOptions}
                              assignees={rec.researcherAssignees}
                              changedAt={rec.researcherStatusChangedAt}
                              delayThresholdDays={delayThresholdDays}
                              onSelectStatus={(id) => onChangeStatus(rec.id, 'researcher', id)}
                              onUpdateAssignees={(names) =>
                                onUpdateAssignees(rec.id, 'researcher', names)
                              }
                              onOpenOptionsManager={() => onOpenOptionsManager('researcher')}
                            />
                          </td>
                        );
                      }

                      if (col.key === 'finance') {
                        return (
                          <td key={col.id} className={`px-3.5 ${cellPy} whitespace-nowrap`}>
                            <button
                              type="button"
                              onClick={() => onOpenFinance(rec.id)}
                              className="group/fin flex flex-col items-start gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-right transition hover:border-slate-300 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700/70 cursor-pointer"
                            >
                              <span
                                className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium"
                                style={{
                                  backgroundColor: finOpt?.bgColor ?? '#F1F5F9',
                                  color: finOpt?.textColor ?? '#475569',
                                }}
                              >
                                <Wallet className="h-3 w-3 opacity-80" />
                                <span>{finOpt?.label ?? 'بدون پرداخت'}</span>
                              </span>
                              <span className="text-[11px] font-semibold text-slate-700 dark:text-slate-200 tabular-nums">
                                {totalPaid > 0 ? formatCurrencyToman(totalPaid) : `${toPersianDigits(0)} تومان`}
                              </span>
                            </button>
                          </td>
                        );
                      }

                      if (col.key === 'notes') {
                        return (
                          <td key={col.id} className={`px-3.5 ${cellPy} max-w-[230px]`}>
                            <InlineTextCell
                              value={rec.notes}
                              placeholder="افزودن نکته یا توضیح..."
                              multiline
                              onSave={(val) => onUpdateField(rec.id, 'notes', val)}
                            />
                          </td>
                        );
                      }

                      return (
                        <td key={col.id} className={`px-3.5 ${cellPy} min-w-[140px]`}>
                          <InlineTextCell
                            value={rec.customFields[col.key] ?? ''}
                            placeholder="وارد کردن مقدار..."
                            onSave={(val) => onUpdateCustomField(rec.id, col.key, val)}
                          />
                        </td>
                      );
                    })}

                    <td className={`px-3 ${cellPy} text-center`}>
                      <button
                        type="button"
                        onClick={() => onDeleteRecord(rec.id)}
                        title="حذف ردیف پژوهش"
                        className="rounded-lg p-1.5 text-slate-300 transition hover:bg-rose-50 hover:text-rose-600 dark:text-slate-600 dark:hover:bg-rose-950/60 dark:hover:text-rose-400 cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile Responsive Cards (< md) */}
      <div className="space-y-3 md:hidden">
        {records.map((rec, index) => {
          const finOpt = getOptionById(financeOptions, rec.financialStatusId) ?? financeOptions[0];
          const totalPaid = getTotalPaid(rec);

          return (
            <div
              key={rec.id}
              className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3 dark:border-slate-800 dark:bg-slate-900"
            >
              {/* Card Header: Name + Phone + History */}
              <div className="flex items-start justify-between gap-2">
                <div>
                  <button
                    type="button"
                    onClick={() => onOpenHistory(rec.id)}
                    className="flex items-center gap-1.5 text-sm font-bold text-slate-900 underline decoration-slate-300 underline-offset-4 dark:text-slate-100 dark:decoration-slate-600"
                  >
                    <span className="text-xs text-slate-400 tabular-nums">
                      {toPersianDigits(index + 1)}.
                    </span>
                    <span>{rec.fullName}</span>
                  </button>
                  <div className="mt-1.5 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className="tabular-nums font-mono">{rec.phone || 'بدون شماره'}</span>
                    {rec.phone && (
                      <button
                        type="button"
                        onClick={() => handleCopyPhone(rec.id, rec.phone)}
                        className="inline-flex items-center gap-1 rounded border border-slate-200 px-2 py-0.5 text-[11px] text-slate-600 dark:border-slate-700 dark:text-slate-300"
                      >
                        {copiedId === rec.id ? (
                          <>
                            <Check className="h-3 w-3 text-emerald-600" />
                            <span>کپی شد</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3" />
                            <span>کپی</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onOpenHistory(rec.id)}
                    className="rounded-lg border border-slate-200 p-2 text-slate-600 dark:border-slate-700 dark:text-slate-300"
                    title="سوابق پرونده"
                  >
                    <History className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteRecord(rec.id)}
                    className="rounded-lg border border-slate-200 p-2 text-rose-500 dark:border-slate-700"
                    title="حذف"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Research Title */}
              <div className="rounded-xl bg-slate-50 p-2.5 dark:bg-slate-800/60">
                <span className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-0.5">
                  عنوان پژوهش
                </span>
                <InlineTextCell
                  value={rec.title}
                  placeholder="عنوان پژوهش..."
                  multiline
                  onSave={(val) => onUpdateField(rec.id, 'title', val)}
                />
              </div>

              {/* Institution & Researcher Statuses */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">وضعیت مؤسسه</span>
                  <AdvancedStatusCell
                    currentOptionId={rec.institutionStatusId}
                    options={institutionOptions}
                    assignees={rec.institutionAssignees}
                    changedAt={rec.institutionStatusChangedAt}
                    delayThresholdDays={delayThresholdDays}
                    onSelectStatus={(id) => onChangeStatus(rec.id, 'institution', id)}
                    onUpdateAssignees={(names) =>
                      onUpdateAssignees(rec.id, 'institution', names)
                    }
                    onOpenOptionsManager={() => onOpenOptionsManager('institution')}
                  />
                </div>
                <div className="space-y-1">
                  <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">وضعیت پژوهشگر</span>
                  <AdvancedStatusCell
                    currentOptionId={rec.researcherStatusId}
                    options={researcherOptions}
                    assignees={rec.researcherAssignees}
                    changedAt={rec.researcherStatusChangedAt}
                    delayThresholdDays={delayThresholdDays}
                    onSelectStatus={(id) => onChangeStatus(rec.id, 'researcher', id)}
                    onUpdateAssignees={(names) =>
                      onUpdateAssignees(rec.id, 'researcher', names)
                    }
                    onOpenOptionsManager={() => onOpenOptionsManager('researcher')}
                  />
                </div>
              </div>

              {/* Finance & Notes */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => onOpenFinance(rec.id)}
                  className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs dark:border-slate-700"
                >
                  <span
                    className="rounded px-2 py-0.5 font-medium"
                    style={{
                      backgroundColor: finOpt?.bgColor ?? '#F1F5F9',
                      color: finOpt?.textColor ?? '#475569',
                    }}
                  >
                    {finOpt?.label ?? 'بدون پرداخت'}
                  </span>
                  <span className="font-semibold text-slate-800 dark:text-slate-200 tabular-nums">
                    {formatCurrencyToman(totalPaid)}
                  </span>
                </button>
              </div>

              <InlineTextCell
                value={rec.notes}
                placeholder="افزودن توضیحات..."
                multiline
                onSave={(val) => onUpdateField(rec.id, 'notes', val)}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
};
