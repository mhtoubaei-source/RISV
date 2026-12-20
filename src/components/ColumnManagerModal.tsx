import React, {useState} from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Eye,
  EyeOff,
  GripVertical,
  Lock,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import {ColumnDataType, TableColumn} from '../types/research';
import {useEscapeKey} from '../hooks/useEscapeKey';
import {generateId} from '../utils/dateAndFormat';

interface ColumnManagerModalProps {
  columns: TableColumn[];
  onClose: () => void;
  onSaveColumns: (updated: TableColumn[]) => void;
}

const DATA_TYPE_LABELS: Record<ColumnDataType, string> = {
  auto: 'تشخیص خودکار',
  text: 'متنی',
  number: 'عددی',
  date: 'تاریخ',
};

export const ColumnManagerModal: React.FC<ColumnManagerModalProps> = ({
  columns,
  onClose,
  onSaveColumns,
}) => {
  const [list, setList] = useState<TableColumn[]>(columns);
  const [newColTitle, setNewColTitle] = useState('');
  const [newColType, setNewColType] = useState<ColumnDataType>('auto');

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editLabel, setEditLabel] = useState('');
  const [editType, setEditType] = useState<ColumnDataType>('auto');

  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);

  useEscapeKey(onClose);

  const handleToggleVisible = (id: string) => {
    setList((prev) =>
      prev.map((col) => {
        if (col.id !== id) return col;
        if (col.key === 'fullName') return col;
        return {...col, visible: !col.visible};
      }),
    );
  };

  const handleAddColumn = () => {
    const trimmed = newColTitle.trim();
    if (!trimmed) return;
    const newCol: TableColumn = {
      id: generateId('col'),
      key: `custom_${generateId('k')}`,
      label: trimmed,
      isCore: false,
      isCustom: true,
      dataType: newColType,
      visible: true,
    };
    setList((prev) => [...prev, newCol]);
    setNewColTitle('');
    setNewColType('auto');
  };

  const startRename = (col: TableColumn) => {
    setEditingId(col.id);
    setEditLabel(col.label);
    setEditType(col.dataType ?? 'auto');
    setConfirmDeleteId(null);
  };

  const commitRename = () => {
    if (!editingId || !editLabel.trim()) return;
    setList((prev) =>
      prev.map((col) =>
        col.id === editingId
          ? {
              ...col,
              label: editLabel.trim(),
              ...(col.isCustom ? {dataType: editType} : {}),
            }
          : col,
      ),
    );
    setEditingId(null);
  };

  const moveColumn = (index: number, direction: 'up' | 'down') => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= list.length) return;
    // Keep frozen fullName column anchored at index 0
    if (list[index].key === 'fullName' || list[targetIndex].key === 'fullName') return;

    const copy = [...list];
    const [moved] = copy.splice(index, 1);
    copy.splice(targetIndex, 0, moved);
    setList(copy);
  };

  const handleDrop = (targetIndex: number) => {
    if (draggedIndex === null || draggedIndex === targetIndex) {
      setDraggedIndex(null);
      return;
    }
    if (list[draggedIndex].key === 'fullName' || list[targetIndex].key === 'fullName') {
      setDraggedIndex(null);
      return;
    }
    const copy = [...list];
    const [moved] = copy.splice(draggedIndex, 1);
    copy.splice(targetIndex, 0, moved);
    setList(copy);
    setDraggedIndex(null);
  };

  const handleDeleteColumn = (id: string) => {
    setList((prev) => prev.filter((c) => c.id !== id));
    setConfirmDeleteId(null);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="مدیریت کامل ستون‌های جدول"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
    >
      <div className="flex max-h-[88vh] w-full max-w-xl flex-col rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 dark:border-slate-800">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              مدیریت کامل ستون‌های جدول
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              ساخت ستون جدید، تغییر نام، جابه‌جایی ترتیب (چپ و راست) و حذف ستون‌ها
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="بستن مدیریت ستون‌ها"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {/* Create New Column */}
          <div className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-800/50">
            <label className="block text-xs font-bold text-slate-800 dark:text-slate-200">
              ساخت ستون جدید
            </label>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-12">
              <input
                type="text"
                value={newColTitle}
                onChange={(e) => setNewColTitle(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleAddColumn();
                }}
                placeholder="نام ستون (مثلاً: نام نشریه، کد پیگیری، تاریخ هدف...)"
                className="sm:col-span-6 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-slate-400 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
              <select
                value={newColType}
                onChange={(e) => setNewColType(e.target.value as ColumnDataType)}
                title="نوع داده و رفتار ستون"
                className="sm:col-span-3 rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-800 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              >
                <option value="auto">نوع: خودکار</option>
                <option value="text">نوع: متنی</option>
                <option value="number">نوع: عددی</option>
                <option value="date">نوع: تاریخ</option>
              </select>
              <button
                type="button"
                onClick={handleAddColumn}
                disabled={!newColTitle.trim()}
                className="sm:col-span-3 flex items-center justify-center gap-1 rounded-lg bg-accent px-3 py-2 text-xs font-semibold text-white disabled:opacity-40 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>افزودن ستون</span>
              </button>
            </div>
          </div>

          {/* Columns Reorder / Rename / Visibility / Delete List */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span className="font-semibold text-slate-700 dark:text-slate-300">
                ترتیب و تنظیمات ستون‌ها (از راست به چپ)
              </span>
              <span className="text-[11px]">برای جابه‌جایی بکشید یا از دکمه‌ها استفاده کنید</span>
            </div>

            {list.map((col, idx) => {
              const isLockedAnchor = col.key === 'fullName';
              const isEditing = editingId === col.id;
              const isConfirmingDelete = confirmDeleteId === col.id;

              return (
                <div
                  key={col.id}
                  draggable={!isLockedAnchor && !isEditing}
                  onDragStart={() => setDraggedIndex(idx)}
                  onDragOver={(e) => {
                    if (!isLockedAnchor) e.preventDefault();
                  }}
                  onDrop={() => handleDrop(idx)}
                  onDragEnd={() => setDraggedIndex(null)}
                  className={`rounded-xl border px-3 py-2.5 transition ${
                    draggedIndex === idx
                      ? 'border-indigo-400 bg-indigo-50/50 opacity-75 dark:bg-indigo-950/30'
                      : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900'
                  }`}
                >
                  {isEditing ? (
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        autoFocus
                        type="text"
                        value={editLabel}
                        onChange={(e) => setEditLabel(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') commitRename();
                          if (e.key === 'Escape') setEditingId(null);
                        }}
                        className="flex-1 min-w-[160px] rounded-lg border border-indigo-400 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:outline-none dark:bg-slate-800 dark:text-slate-100"
                      />
                      {col.isCustom && (
                        <select
                          value={editType}
                          onChange={(e) => setEditType(e.target.value as ColumnDataType)}
                          className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1.5 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                        >
                          <option value="auto">خودکار</option>
                          <option value="text">متنی</option>
                          <option value="number">عددی</option>
                          <option value="date">تاریخ</option>
                        </select>
                      )}
                      <button
                        type="button"
                        onClick={commitRename}
                        className="flex items-center gap-1 rounded-lg bg-accent px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
                      >
                        <Check className="h-3.5 w-3.5" />
                        <span>ذخیره</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs text-slate-600 dark:border-slate-700 dark:text-slate-300 cursor-pointer"
                      >
                        لغو
                      </button>
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      {/* Right side: Drag handle + Label + Meta */}
                      <div className="flex items-center gap-2 min-w-0">
                        {isLockedAnchor ? (
                          <span
                            title="ستون اول به صورت ثابت در سمت راست جدول فریز می‌شود"
                            className="p-1 text-slate-400"
                          >
                            <Lock className="h-3.5 w-3.5" />
                          </span>
                        ) : (
                          <span
                            title="برای تغییر ترتیب بکشید"
                            className="cursor-grab p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                          >
                            <GripVertical className="h-4 w-4" />
                          </span>
                        )}

                        <div className="min-w-0">
                          <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                            {col.label}
                          </span>
                          <div className="flex items-center gap-1.5 text-[11px] text-slate-400 dark:text-slate-500">
                            <span>{col.isCustom ? 'سفارشی' : 'پیش‌فرض'}</span>
                            {isLockedAnchor && (
                              <>
                                <span>·</span>
                                <span className="text-indigo-600 dark:text-indigo-400">
                                  فریز شده در راست
                                </span>
                              </>
                            )}
                            {col.isCustom && (
                              <>
                                <span>·</span>
                                <span>{DATA_TYPE_LABELS[col.dataType ?? 'auto']}</span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Left side: Actions (Reorder, Rename, Visibility, Delete) */}
                      <div className="flex items-center gap-1">
                        {!isLockedAnchor && (
                          <>
                            <button
                              type="button"
                              onClick={() => moveColumn(idx, 'up')}
                              disabled={idx <= 1}
                              title="انتقال به راست (اولویت بالاتر)"
                              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 disabled:opacity-30 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100 cursor-pointer"
                            >
                              <ArrowUp className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => moveColumn(idx, 'down')}
                              disabled={idx >= list.length - 1}
                              title="انتقال به چپ (اولویت بعدی)"
                              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 disabled:opacity-30 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100 cursor-pointer"
                            >
                              <ArrowDown className="h-3.5 w-3.5" />
                            </button>
                          </>
                        )}

                        <button
                          type="button"
                          onClick={() => startRename(col)}
                          title="ویرایش نام ستون"
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100 cursor-pointer"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>

                        {!isLockedAnchor && (
                          <button
                            type="button"
                            onClick={() => handleToggleVisible(col.id)}
                            className={`flex items-center gap-1 rounded-lg px-2 py-1 text-xs transition cursor-pointer ${
                              col.visible
                                ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-950/60 dark:text-emerald-300'
                                : 'bg-slate-100 text-slate-500 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-400'
                            }`}
                            title={col.visible ? 'مخفی کردن ستون' : 'نمایش ستون'}
                          >
                            {col.visible ? (
                              <>
                                <Eye className="h-3.5 w-3.5" />
                                <span>نمایش</span>
                              </>
                            ) : (
                              <>
                                <EyeOff className="h-3.5 w-3.5" />
                                <span>مخفی</span>
                              </>
                            )}
                          </button>
                        )}

                        {!isLockedAnchor && (
                          isConfirmingDelete ? (
                            <div className="flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2 py-1 dark:border-rose-800 dark:bg-rose-950/60">
                              <button
                                type="button"
                                onClick={() => handleDeleteColumn(col.id)}
                                className="text-[11px] font-bold text-rose-700 hover:underline dark:text-rose-300 cursor-pointer"
                              >
                                تایید حذف
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="text-[11px] text-slate-500 hover:text-slate-800 dark:text-slate-400 cursor-pointer"
                              >
                                لغو
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(col.id)}
                              className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/60 dark:hover:text-rose-400 cursor-pointer"
                              title="حذف ستون"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 border-t border-slate-100 px-5 py-3.5 dark:border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
          >
            انصراف
          </button>
          <button
            type="button"
            onClick={() => {
              onSaveColumns(list);
              onClose();
            }}
            className="rounded-lg bg-accent px-5 py-2 text-xs font-semibold text-white cursor-pointer"
          >
            اعمال ساختار جدول
          </button>
        </div>
      </div>
    </div>
  );
};
