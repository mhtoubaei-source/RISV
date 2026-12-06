import React, {useState} from 'react';
import {Eye, EyeOff, Plus, Trash2, X} from 'lucide-react';
import {TableColumn} from '../types/research';
import {generateId} from '../utils/dateAndFormat';

interface ColumnManagerModalProps {
  columns: TableColumn[];
  onClose: () => void;
  onSaveColumns: (updated: TableColumn[]) => void;
}

export const ColumnManagerModal: React.FC<ColumnManagerModalProps> = ({
  columns,
  onClose,
  onSaveColumns,
}) => {
  const [list, setList] = useState<TableColumn[]>(columns);
  const [newColTitle, setNewColTitle] = useState('');

  const handleToggleVisible = (id: string) => {
    setList((prev) =>
      prev.map((col) => {
        if (col.id !== id) return col;
        if (col.key === 'fullName') return col; // keep primary identifier always visible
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
      visible: true,
    };
    setList((prev) => [...prev, newCol]);
    setNewColTitle('');
  };

  const handleDeleteColumn = (id: string) => {
    setList((prev) => prev.filter((c) => c.id !== id));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="flex max-h-[85vh] w-full max-w-md flex-col rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <h2 className="text-base font-bold text-slate-900">مدیریت ستون‌های جدول</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {/* Add New Column */}
          <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
            <label className="block text-xs font-semibold text-slate-700">
              افزودن ستون جدید به جدول
            </label>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={newColTitle}
                onChange={(e) => setNewColTitle(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleAddColumn();
                }}
                placeholder="مثلاً: نام نشریه، کد پیگیری، تاریخ هدف..."
                className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-slate-400 focus:outline-none"
              />
              <button
                type="button"
                onClick={handleAddColumn}
                disabled={!newColTitle.trim()}
                className="flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-2 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-40 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>افزودن</span>
              </button>
            </div>
          </div>

          {/* Column Visibility / Deletion List */}
          <div className="space-y-2">
            <p className="text-xs font-semibold text-slate-600">
              ستون‌های فعال و قابل نمایش
            </p>
            {list.map((col) => (
              <div
                key={col.id}
                className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-3.5 py-2.5"
              >
                <div className="flex items-center gap-2">
                  <span className="text-xs font-medium text-slate-800">{col.label}</span>
                  {col.isCore && (
                    <span className="text-[10px] text-slate-400">· اصلی</span>
                  )}
                  {col.isCustom && (
                    <span className="text-[10px] text-indigo-600">· سفارشی</span>
                  )}
                </div>

                <div className="flex items-center gap-1">
                  {col.key !== 'fullName' && (
                    <button
                      type="button"
                      onClick={() => handleToggleVisible(col.id)}
                      className={`flex items-center gap-1 rounded-lg px-2 py-1 text-xs transition cursor-pointer ${
                        col.visible
                          ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                          : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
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

                  {!col.isCore && (
                    <button
                      type="button"
                      onClick={() => handleDeleteColumn(col.id)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                      title="حذف کامل ستون"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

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
              onSaveColumns(list);
              onClose();
            }}
            className="rounded-lg bg-slate-900 px-5 py-2 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer"
          >
            اعمال ساختار جدول
          </button>
        </div>
      </div>
    </div>
  );
};
