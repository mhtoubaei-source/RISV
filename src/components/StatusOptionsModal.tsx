import React, {useState} from 'react';
import {Check, Pencil, Plus, Trash2, X} from 'lucide-react';
import {COLOR_PALETTE} from '../data/defaults';
import {StatusKind, StatusOption} from '../types/research';
import {generateId} from '../utils/dateAndFormat';

interface StatusOptionsModalProps {
  kind: StatusKind;
  options: StatusOption[];
  onClose: () => void;
  onSaveOptions: (updated: StatusOption[]) => void;
}

const KIND_TITLES: Record<StatusKind, string> = {
  institution: 'مدیریت گزینه‌های «وضعیت مؤسسه»',
  researcher: 'مدیریت گزینه‌های «وضعیت پژوهشگر»',
  finance: 'مدیریت گزینه‌های «وضعیت مالی»',
};

export const StatusOptionsModal: React.FC<StatusOptionsModalProps> = ({
  kind,
  options,
  onClose,
  onSaveOptions,
}) => {
  const [list, setList] = useState<StatusOption[]>(options);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editLabel, setEditLabel] = useState('');
  const [editBg, setEditBg] = useState('#FDE68A');
  const [editText, setEditText] = useState('#1E293B');

  const [newLabel, setNewLabel] = useState('');
  const [newBg, setNewBg] = useState(COLOR_PALETTE[0].bgColor);
  const [newText, setNewText] = useState(COLOR_PALETTE[0].textColor);

  const startEdit = (opt: StatusOption) => {
    setEditingId(opt.id);
    setEditLabel(opt.label);
    setEditBg(opt.bgColor);
    setEditText(opt.textColor);
  };

  const commitEdit = () => {
    if (!editingId || !editLabel.trim()) return;
    setList((prev) =>
      prev.map((item) =>
        item.id === editingId
          ? {...item, label: editLabel.trim(), bgColor: editBg, textColor: editText}
          : item,
      ),
    );
    setEditingId(null);
  };

  const handleAddOption = () => {
    if (!newLabel.trim()) return;
    const item: StatusOption = {
      id: generateId(kind.slice(0, 4)),
      label: newLabel.trim(),
      bgColor: newBg,
      textColor: newText,
    };
    setList((prev) => [...prev, item]);
    setNewLabel('');
  };

  const handleDelete = (id: string) => {
    if (list.length <= 1) return;
    setList((prev) => prev.filter((o) => o.id !== id));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="flex max-h-[90vh] w-full max-w-xl flex-col rounded-2xl border border-slate-200 bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <h2 className="text-base font-bold text-slate-900">{KIND_TITLES[kind]}</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Existing Options List */}
          <div className="space-y-2">
            <h3 className="text-xs font-semibold text-slate-600">گزینه‌های فعلی</h3>
            {list.map((opt) => (
              <div
                key={opt.id}
                className="rounded-xl border border-slate-200 bg-slate-50/50 p-3"
              >
                {editingId === opt.id ? (
                  <div className="space-y-3">
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={editLabel}
                        onChange={(e) => setEditLabel(e.target.value)}
                        className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 focus:border-slate-500 focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={commitEdit}
                        className="flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800 cursor-pointer"
                      >
                        <Check className="h-3.5 w-3.5" />
                        <span>تایید</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-600 hover:bg-slate-50 cursor-pointer"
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
                              ? 'ring-2 ring-slate-900 ring-offset-1'
                              : 'border-black/15'
                          }`}
                          style={{backgroundColor: swatch.bgColor}}
                        />
                      ))}
                      <label className="mr-2 flex items-center gap-1 text-[11px] text-slate-500">
                        <span>پس‌زمینه:</span>
                        <input
                          type="color"
                          value={editBg}
                          onChange={(e) => setEditBg(e.target.value)}
                          className="h-6 w-6 cursor-pointer rounded border-0 bg-transparent p-0"
                        />
                      </label>
                      <label className="flex items-center gap-1 text-[11px] text-slate-500">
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
                        className="rounded-lg p-1.5 text-slate-500 hover:bg-white hover:text-slate-900 cursor-pointer"
                        title="ویرایش عنوان و رنگ"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(opt.id)}
                        disabled={list.length <= 1}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-40 cursor-pointer"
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

          {/* Add New Option */}
          <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
            <h3 className="text-xs font-semibold text-slate-800">افزودن گزینه جدید</h3>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={newLabel}
                onChange={(e) => setNewLabel(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleAddOption();
                }}
                placeholder="عنوان وضعیت جدید..."
                className="flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-slate-400 focus:bg-white focus:outline-none"
              />
              <button
                type="button"
                onClick={handleAddOption}
                disabled={!newLabel.trim()}
                className="flex items-center gap-1 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-40 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>افزودن</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] text-slate-500">انتخاب رنگ:</span>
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
                      ? 'ring-2 ring-slate-900 ring-offset-1'
                      : 'border-black/15'
                  }`}
                  style={{backgroundColor: swatch.bgColor}}
                />
              ))}
              <label className="mr-1 flex items-center gap-1 text-[11px] text-slate-500">
                <span>پس‌زمینه:</span>
                <input
                  type="color"
                  value={newBg}
                  onChange={(e) => setNewBg(e.target.value)}
                  className="h-6 w-6 cursor-pointer rounded border-0 bg-transparent p-0"
                />
              </label>
              <label className="flex items-center gap-1 text-[11px] text-slate-500">
                <span>متن:</span>
                <input
                  type="color"
                  value={newText}
                  onChange={(e) => setNewText(e.target.value)}
                  className="h-6 w-6 cursor-pointer rounded border-0 bg-transparent p-0"
                />
              </label>
            </div>

            {newLabel.trim() && (
              <div className="flex items-center gap-2 pt-1 text-xs text-slate-500">
                <span>پیش‌نمایش:</span>
                <span
                  className="inline-flex items-center rounded-lg px-2.5 py-1 text-xs font-medium border border-black/10"
                  style={{backgroundColor: newBg, color: newText}}
                >
                  {newLabel}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 border-t border-slate-100 px-5 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            انصراف
          </button>
          <button
            type="button"
            onClick={() => {
              onSaveOptions(list);
              onClose();
            }}
            className="rounded-lg bg-slate-900 px-5 py-2 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer"
          >
            ذخیره تغییرات در کل جدول
          </button>
        </div>
      </div>
    </div>
  );
};
