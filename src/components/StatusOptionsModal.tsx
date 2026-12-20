import React, {useEffect, useState} from 'react';
import {AlertCircle, Check, CheckCircle2, Pencil, Plus, Trash2, X} from 'lucide-react';
import {COLOR_PALETTE} from '../data/defaults';
import {useEscapeKey} from '../hooks/useEscapeKey';
import {StatusKind, StatusOption} from '../types/research';
import {generateId} from '../utils/dateAndFormat';

interface StatusOptionsModalProps {
  kind: StatusKind;
  options: StatusOption[];
  targetRecordName?: string;
  onClose: () => void;
  onSaveOptions: (updated: StatusOption[], opts?: {silent?: boolean}) => void;
  onAddOption?: (
    payload: {label: string; bgColor: string; textColor: string},
    applyToTargetRecord?: boolean,
  ) => {ok: boolean; option?: StatusOption; message?: string};
}

const KIND_TITLES: Record<StatusKind, string> = {
  institution: 'مدیریت گزینه‌های «وضعیت مؤسسه»',
  researcher: 'مدیریت گزینه‌های «وضعیت پژوهشگر»',
  finance: 'مدیریت گزینه‌های «وضعیت مالی»',
};

function createUniqueOptionId(kind: StatusKind, existing: StatusOption[]): string {
  const existingIds = new Set(existing.map((o) => o.id));
  let candidate = generateId(kind.slice(0, 4));
  while (existingIds.has(candidate)) {
    candidate = generateId(kind.slice(0, 4));
  }
  return candidate;
}

export const StatusOptionsModal: React.FC<StatusOptionsModalProps> = ({
  kind,
  options,
  targetRecordName,
  onClose,
  onSaveOptions,
  onAddOption,
}) => {
  const [list, setList] = useState<StatusOption[]>(options);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editLabel, setEditLabel] = useState('');
  const [editBg, setEditBg] = useState('#FDE68A');
  const [editText, setEditText] = useState('#1E293B');

  const [newLabel, setNewLabel] = useState('');
  const [newBg, setNewBg] = useState(COLOR_PALETTE[0].bgColor);
  const [newText, setNewText] = useState(COLOR_PALETTE[0].textColor);
  const [applyToTarget, setApplyToTarget] = useState(Boolean(targetRecordName));

  const [feedback, setFeedback] = useState<{
    tone: 'success' | 'error';
    text: string;
  } | null>(null);

  // Sync local list whenever Single Source of Truth options prop changes
  useEffect(() => {
    setList(options);
  }, [options]);

  useEscapeKey(onClose);

  const startEdit = (opt: StatusOption) => {
    setEditingId(opt.id);
    setEditLabel(opt.label);
    setEditBg(opt.bgColor);
    setEditText(opt.textColor);
    setFeedback(null);
  };

  const commitEdit = () => {
    if (!editingId) return;
    const trimmed = editLabel.trim();
    if (!trimmed) {
      setFeedback({tone: 'error', text: 'عنوان گزینه نمی‌تواند خالی باشد.'});
      return;
    }
    const nextList = list.map((item) =>
      item.id === editingId
        ? {...item, label: trimmed, bgColor: editBg, textColor: editText}
        : item,
    );
    setList(nextList);
    setEditingId(null);
    onSaveOptions(nextList, {silent: true});
    setFeedback({tone: 'success', text: `تغییرات گزینه «${trimmed}» ذخیره شد.`});
  };

  const handleAddOption = () => {
    const trimmed = newLabel.trim();
    if (!trimmed) {
      setFeedback({tone: 'error', text: 'لطفاً ابتدا عنوان گزینه جدید را وارد کنید.'});
      return;
    }

    const duplicate = list.find((o) => o.label.trim() === trimmed);
    if (duplicate) {
      setFeedback({
        tone: 'error',
        text: `گزینه «${trimmed}» از قبل در این لیست وجود دارد.`,
      });
      return;
    }

    if (onAddOption) {
      const result = onAddOption(
        {label: trimmed, bgColor: newBg, textColor: newText},
        Boolean(targetRecordName && applyToTarget),
      );
      if (!result.ok) {
        setFeedback({
          tone: 'error',
          text: result.message || 'خطا در افزودن گزینه جدید.',
        });
        return;
      }
      setNewLabel('');
      setFeedback({
        tone: 'success',
        text:
          targetRecordName && applyToTarget
            ? `گزینه «${trimmed}» اضافه، ذخیره و روی پرونده «${targetRecordName}» اعمال شد.`
            : `گزینه «${trimmed}» بلافاصله اضافه و در حافظه ذخیره شد.`,
      });
      return;
    }

    const item: StatusOption = {
      id: createUniqueOptionId(kind, list),
      label: trimmed,
      bgColor: newBg,
      textColor: newText,
    };
    const nextList = [...list, item];
    setList(nextList);
    onSaveOptions(nextList, {silent: true});
    setNewLabel('');
    setFeedback({
      tone: 'success',
      text: `گزینه «${trimmed}» اضافه و ذخیره شد.`,
    });
  };

  const handleDelete = (id: string) => {
    if (list.length <= 1) return;
    const removed = list.find((o) => o.id === id);
    const nextList = list.filter((o) => o.id !== id);
    setList(nextList);
    onSaveOptions(nextList, {silent: true});
    if (removed) {
      setFeedback({tone: 'success', text: `گزینه «${removed.label}» حذف شد.`});
    }
  };

  const handleSaveAndClose = () => {
    let nextList = [...list];

    // Commit any open inline edit before closing
    if (editingId && editLabel.trim()) {
      const trimmedEdit = editLabel.trim();
      nextList = nextList.map((item) =>
        item.id === editingId
          ? {...item, label: trimmedEdit, bgColor: editBg, textColor: editText}
          : item,
      );
    }

    // Auto-commit any pending new option typed in the input even if user forgot to click "+ افزودن"
    const pendingNew = newLabel.trim();
    if (pendingNew && !nextList.some((o) => o.label.trim() === pendingNew)) {
      if (onAddOption) {
        if (editingId) {
          onSaveOptions(nextList, {silent: true});
        }
        onAddOption(
          {label: pendingNew, bgColor: newBg, textColor: newText},
          Boolean(targetRecordName && applyToTarget),
        );
        onClose();
        return;
      }
      nextList = [
        ...nextList,
        {
          id: createUniqueOptionId(kind, nextList),
          label: pendingNew,
          bgColor: newBg,
          textColor: newText,
        },
      ];
    }

    onSaveOptions(nextList);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={KIND_TITLES[kind]}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
    >
      <div className="flex max-h-[90vh] w-full max-w-xl flex-col rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 dark:border-slate-800">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              {KIND_TITLES[kind]}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              هر گزینه جدید بلافاصله در منوی کشویی تمام ردیف‌ها و حافظه ذخیره می‌شود.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="بستن مدیریت گزینه‌ها"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Feedback Banner */}
          {feedback && (
            <div
              className={`flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-medium ${
                feedback.tone === 'error'
                  ? 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-200'
                  : 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/50 dark:text-emerald-200'
              }`}
            >
              {feedback.tone === 'error' ? (
                <AlertCircle className="h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
              ) : (
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
              )}
              <span>{feedback.text}</span>
            </div>
          )}

          {/* Add New Option (Placed clearly at top for instant access) */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3 dark:border-slate-800 dark:bg-slate-800/40">
            <h3 className="text-xs font-bold text-slate-800 dark:text-slate-200">
              افزودن گزینه جدید
            </h3>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={newLabel}
                onChange={(e) => {
                  setNewLabel(e.target.value);
                  if (feedback?.tone === 'error') setFeedback(null);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddOption();
                  }
                }}
                placeholder="عنوان وضعیت جدید..."
                className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-slate-400 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
              <button
                type="button"
                onClick={handleAddOption}
                className="flex items-center gap-1 rounded-lg bg-accent px-3.5 py-2 text-xs font-semibold text-white cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>افزودن و ذخیره</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] text-slate-500 dark:text-slate-400">انتخاب رنگ:</span>
              {COLOR_PALETTE.map((swatch) => (
                <button
                  key={swatch.name}
                  type="button"
                  onClick={() => {
                    setNewBg(swatch.bgColor);
                    setNewText(swatch.textColor);
                  }}
                  title={swatch.name}
                  className={`h-6 w-6 rounded-md border transition cursor-pointer ${
                    newBg === swatch.bgColor
                      ? 'ring-2 ring-slate-900 ring-offset-1 dark:ring-slate-200'
                      : 'border-black/15'
                  }`}
                  style={{backgroundColor: swatch.bgColor}}
                />
              ))}
              <label className="mr-1 flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400">
                <span>پس‌زمینه:</span>
                <input
                  type="color"
                  value={newBg}
                  onChange={(e) => setNewBg(e.target.value)}
                  className="h-6 w-6 cursor-pointer rounded border-0 bg-transparent p-0"
                />
              </label>
              <label className="flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400">
                <span>متن:</span>
                <input
                  type="color"
                  value={newText}
                  onChange={(e) => setNewText(e.target.value)}
                  className="h-6 w-6 cursor-pointer rounded border-0 bg-transparent p-0"
                />
              </label>
            </div>

            {targetRecordName && (
              <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={applyToTarget}
                  onChange={(e) => setApplyToTarget(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                />
                <span>
                  بلافاصله روی پرونده «<strong>{targetRecordName}</strong>» انتخاب شود
                </span>
              </label>
            )}

            {newLabel.trim() && (
              <div className="flex items-center gap-2 pt-1 text-xs text-slate-500 dark:text-slate-400">
                <span>پیش‌نمایش:</span>
                <span
                  className="inline-flex items-center rounded-lg px-2.5 py-1 text-xs font-medium border border-black/10"
                  style={{backgroundColor: newBg, color: newText}}
                >
                  {newLabel.trim()}
                </span>
              </div>
            )}
          </div>

          {/* Existing Options List */}
          <div className="space-y-2">
            <h3 className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              گزینه‌های فعلی ({list.length})
            </h3>
            {list.map((opt) => (
              <div
                key={opt.id}
                className="rounded-xl border border-slate-200 bg-slate-50/50 p-3 dark:border-slate-800 dark:bg-slate-800/30"
              >
                {editingId === opt.id ? (
                  <div className="space-y-3">
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={editLabel}
                        onChange={(e) => setEditLabel(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            commitEdit();
                          }
                        }}
                        className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 focus:border-slate-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                      />
                      <button
                        type="button"
                        onClick={commitEdit}
                        className="flex items-center gap-1 rounded-lg bg-accent px-3 py-1.5 text-xs font-medium text-white cursor-pointer"
                      >
                        <Check className="h-3.5 w-3.5" />
                        <span>تایید</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 cursor-pointer"
                      >
                        انصراف
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      {COLOR_PALETTE.map((swatch) => (
                        <button
                          key={swatch.name}
                          type="button"
                          onClick={() => {
                            setEditBg(swatch.bgColor);
                            setEditText(swatch.textColor);
                          }}
                          title={swatch.name}
                          className={`h-6 w-6 rounded-md border transition cursor-pointer ${
                            editBg === swatch.bgColor
                              ? 'ring-2 ring-slate-900 ring-offset-1 dark:ring-slate-200'
                              : 'border-black/15'
                          }`}
                          style={{backgroundColor: swatch.bgColor}}
                        />
                      ))}
                      <label className="mr-2 flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400">
                        <span>پس‌زمینه:</span>
                        <input
                          type="color"
                          value={editBg}
                          onChange={(e) => setEditBg(e.target.value)}
                          className="h-6 w-6 cursor-pointer rounded border-0 bg-transparent p-0"
                        />
                      </label>
                      <label className="flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400">
                        <span>متن:</span>
                        <input
                          type="color"
                          value={editText}
                          onChange={(e) => setEditText(e.target.value)}
                          className="h-6 w-6 cursor-pointer rounded border-0 bg-transparent p-0"
                        />
                      </label>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-3">
                    <span
                      className="inline-flex items-center rounded-lg px-3 py-1.5 text-xs font-medium border border-black/10"
                      style={{backgroundColor: opt.bgColor, color: opt.textColor}}
                    >
                      {opt.label}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => startEdit(opt)}
                        className="rounded-lg p-1.5 text-slate-500 hover:bg-white hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100 cursor-pointer"
                        title="ویرایش عنوان و رنگ"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(opt.id)}
                        disabled={list.length <= 1}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-40 dark:hover:bg-rose-950/50 dark:hover:text-rose-400 cursor-pointer"
                        title="حذف گزینه"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 border-t border-slate-100 px-5 py-3.5 dark:border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
          >
            بستن
          </button>
          <button
            type="button"
            onClick={handleSaveAndClose}
            className="rounded-lg bg-accent px-5 py-2 text-xs font-semibold text-white cursor-pointer"
          >
            ذخیره و بستن
          </button>
        </div>
      </div>
    </div>
  );
};
