import React, {useEffect, useRef, useState} from 'react';
import {createPortal} from 'react-dom';
import {
  Check,
  ChevronDown,
  ClipboardCheck,
  Plus,
  Settings2,
  UserPlus,
  X,
} from 'lucide-react';
import {COLOR_PALETTE} from '../data/defaults';
import {StatusOption} from '../types/research';

interface AdvancedStatusCellProps {
  currentOptionId: string;
  options: StatusOption[];
  assignees: string[];
  onSelectStatus: (newStatusId: string) => void;
  onUpdateAssignees: (newAssignees: string[]) => void;
  onQuickCreateOption: (payload: {
    label: string;
    bgColor: string;
    textColor: string;
  }) => {ok: boolean; message?: string};
  onOpenOptionsManager: () => void;
  onOpenDelivery?: (defaultTitle: string, defaultAssignee: string) => void;
}

export const AdvancedStatusCell: React.FC<AdvancedStatusCellProps> = ({
  currentOptionId,
  options,
  assignees,
  onSelectStatus,
  onUpdateAssignees,
  onQuickCreateOption,
  onOpenOptionsManager,
  onOpenDelivery,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [addingTag, setAddingTag] = useState(false);
  const [tagDraft, setTagDraft] = useState('');

  // Quick-add status option directly inside dropdown
  const [creatingOption, setCreatingOption] = useState(false);
  const [newOptionLabel, setNewOptionLabel] = useState('');
  const [newOptionBg, setNewOptionBg] = useState(COLOR_PALETTE[0].bgColor);
  const [newOptionText, setNewOptionText] = useState(COLOR_PALETTE[0].textColor);
  const [createError, setCreateError] = useState('');

  const [menuPos, setMenuPos] = useState<{top: number; left: number; width: number}>({
    top: 0,
    left: 0,
    width: 300,
  });

  const triggerRef = useRef<HTMLDivElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const tagInputRef = useRef<HTMLInputElement>(null);
  const newOptionInputRef = useRef<HTMLInputElement>(null);

  const currentOption =
    options.find((o) => o.id === currentOptionId) ??
    options[0] ?? {
      id: 'unknown',
      label: 'نامشخص',
      bgColor: '#E2E8F0',
      textColor: '#1E293B',
    };

  useEffect(() => {
    if (addingTag) {
      tagInputRef.current?.focus();
    }
  }, [addingTag]);

  useEffect(() => {
    if (creatingOption) {
      newOptionInputRef.current?.focus();
    }
  }, [creatingOption]);

  useEffect(() => {
    if (!isOpen) {
      setCreatingOption(false);
      setCreateError('');
      return;
    }

    const updatePosition = () => {
      if (!triggerRef.current) return;
      const rect = triggerRef.current.getBoundingClientRect();
      const menuWidth = Math.max(305, rect.width);
      const viewportWidth = window.innerWidth;
      const viewportHeight = window.innerHeight;

      let left = rect.right - menuWidth;
      if (left < 12) left = 12;
      if (left + menuWidth > viewportWidth - 12) {
        left = viewportWidth - menuWidth - 12;
      }

      const estimatedHeight = creatingOption ? 440 : 370;
      const openUpward =
        rect.bottom + estimatedHeight > viewportHeight && rect.top > estimatedHeight;
      const top = openUpward ? rect.top - estimatedHeight - 4 : rect.bottom + 6;

      setMenuPos({top: Math.max(8, top), left, width: menuWidth});
    };

    updatePosition();

    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        triggerRef.current?.contains(target) ||
        dropdownRef.current?.contains(target)
      ) {
        return;
      }
      setIsOpen(false);
    };

    const handleScrollOrResize = () => updatePosition();

    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('resize', handleScrollOrResize);
    window.addEventListener('scroll', handleScrollOrResize, true);

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('resize', handleScrollOrResize);
      window.removeEventListener('scroll', handleScrollOrResize, true);
    };
  }, [isOpen, creatingOption]);

  const handleAddAssignee = () => {
    const trimmed = tagDraft.trim();
    if (!trimmed) {
      setAddingTag(false);
      return;
    }
    const splitNames = trimmed
      .split(/[،,]/)
      .map((n) => n.trim())
      .filter(Boolean);
    const merged = Array.from(new Set([...assignees, ...splitNames]));
    onUpdateAssignees(merged);
    setTagDraft('');
    setAddingTag(false);
  };

  const handleRemoveAssignee = (name: string) => {
    onUpdateAssignees(assignees.filter((a) => a !== name));
  };

  const handleCommitNewOption = () => {
    const trimmed = newOptionLabel.trim();
    if (!trimmed) {
      setCreateError('عنوان گزینه نمی‌تواند خالی باشد.');
      return;
    }
    const res = onQuickCreateOption({
      label: trimmed,
      bgColor: newOptionBg,
      textColor: newOptionText,
    });
    if (!res.ok) {
      setCreateError(res.message || 'امکان افزودن گزینه وجود ندارد.');
      return;
    }
    setNewOptionLabel('');
    setCreateError('');
    setCreatingOption(false);
    setIsOpen(false);
  };

  return (
    <div ref={triggerRef} className="flex flex-col gap-1.5 min-w-[235px] text-[14px]">
      {/* Unified Cell Status + Assignees Container */}
      <div className="flex flex-wrap items-center gap-1">
        <div
          className="inline-flex max-w-full items-center rounded-lg border border-black/10 text-[14px] font-medium shadow-2xs transition"
          style={{
            backgroundColor: currentOption.bgColor,
            color: currentOption.textColor,
          }}
        >
          <button
            type="button"
            onClick={() => setIsOpen((prev) => !prev)}
            className="flex items-center gap-1.5 px-2.5 py-1.5 text-right text-[14px] cursor-pointer"
          >
            <span className="leading-snug">{currentOption.label}</span>
            <ChevronDown className="h-3.5 w-3.5 shrink-0 opacity-75" />
          </button>

          {assignees.length > 0 && (
            <div className="flex flex-wrap items-center gap-1 border-r border-current/25 pr-2 pl-2 py-1 text-[14px] font-normal">
              {assignees.map((person) => (
                <span
                  key={person}
                  className="inline-flex items-center gap-0.5 rounded bg-black/10 px-1.5 py-0.5 leading-none text-[14px]"
                >
                  <span>{person}</span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleRemoveAssignee(person);
                    }}
                    title="حذف نام"
                    className="rounded hover:bg-black/15 p-0.5 cursor-pointer"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Bottom Meta Line: Record Delivery Action + Quick Add Person */}
      <div className="flex flex-wrap items-center justify-between gap-1.5 text-[14px]">
        {onOpenDelivery ? (
          <button
            type="button"
            onClick={() => onOpenDelivery(currentOption.label, assignees[0] ?? '')}
            title="ثبت دائمی تحویل ارزیابی یا وظیفه با تاریخ واقعی شمسی"
            className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[14px] text-emerald-700 transition hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-950/50 cursor-pointer"
          >
            <ClipboardCheck className="h-3.5 w-3.5 shrink-0" />
            <span>ثبت تحویل</span>
          </button>
        ) : (
          <span />
        )}

        {addingTag ? (
          <div className="flex items-center gap-1">
            <input
              ref={tagInputRef}
              type="text"
              value={tagDraft}
              onChange={(e) => setTagDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddAssignee();
                } else if (e.key === 'Escape') {
                  setAddingTag(false);
                  setTagDraft('');
                }
              }}
              placeholder="نام استاد/فرد..."
              className="w-32 rounded border border-slate-300 bg-white px-2 py-0.5 text-[14px] text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
            <button
              type="button"
              onClick={handleAddAssignee}
              className="rounded bg-accent p-1.5 text-white cursor-pointer"
              title="ثبت نام"
            >
              <Check className="h-3 w-3" />
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setAddingTag(true)}
            className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[14px] text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200 cursor-pointer"
          >
            <UserPlus className="h-3.5 w-3.5" />
            <span>درج نام استاد</span>
          </button>
        )}
      </div>

      {/* Portal Dropdown Menu */}
      {isOpen &&
        createPortal(
          <div
            ref={dropdownRef}
            dir="rtl"
            style={{
              position: 'fixed',
              top: menuPos.top,
              left: menuPos.left,
              width: menuPos.width,
              zIndex: 60,
            }}
            className="rounded-xl border border-slate-200 bg-white shadow-xl dark:border-slate-700 dark:bg-slate-900 text-[14px]"
          >
            <div className="max-h-56 overflow-y-auto p-1.5 space-y-1">
              {options.map((opt) => {
                const selected = opt.id === currentOptionId;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      onSelectStatus(opt.id);
                      setIsOpen(false);
                    }}
                    className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-right text-[14px] transition cursor-pointer ${
                      selected
                        ? 'bg-slate-100 font-semibold dark:bg-slate-800'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/70'
                    }`}
                  >
                    <span
                      className="inline-flex items-center rounded-md px-2.5 py-0.5 text-[14px] font-medium"
                      style={{backgroundColor: opt.bgColor, color: opt.textColor}}
                    >
                      {opt.label}
                    </span>
                    {selected && (
                      <Check className="h-4 w-4 text-slate-900 dark:text-slate-100 shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Direct Inline Add New Status Option Inside Dropdown */}
            <div className="border-t border-slate-100 px-2.5 py-2 dark:border-slate-800">
              {creatingOption ? (
                <div className="space-y-2 rounded-lg border border-indigo-200 bg-indigo-50/40 p-2 dark:border-indigo-900/60 dark:bg-indigo-950/30">
                  <div className="flex items-center justify-between">
                    <span className="text-[14px] font-semibold text-slate-800 dark:text-slate-200">
                      گزینه وضعیت جدید
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setCreatingOption(false);
                        setCreateError('');
                      }}
                      className="rounded p-0.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <input
                    ref={newOptionInputRef}
                    type="text"
                    value={newOptionLabel}
                    onChange={(e) => {
                      setNewOptionLabel(e.target.value);
                      if (createError) setCreateError('');
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleCommitNewOption();
                      } else if (e.key === 'Escape') {
                        setCreatingOption(false);
                        setCreateError('');
                      }
                    }}
                    placeholder="عنوان وضعیت جدید..."
                    className="w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-[14px] text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  />
                  <div className="flex flex-wrap items-center gap-1.5">
                    {COLOR_PALETTE.slice(0, 8).map((swatch) => (
                      <button
                        key={swatch.name}
                        type="button"
                        onClick={() => {
                          setNewOptionBg(swatch.bgColor);
                          setNewOptionText(swatch.textColor);
                        }}
                        title={swatch.name}
                        className={`h-5 w-5 rounded border transition cursor-pointer ${
                          newOptionBg === swatch.bgColor
                            ? 'ring-2 ring-slate-900 ring-offset-1 dark:ring-slate-200'
                            : 'border-black/15'
                        }`}
                        style={{backgroundColor: swatch.bgColor}}
                      />
                    ))}
                    <input
                      type="color"
                      value={newOptionBg}
                      onChange={(e) => setNewOptionBg(e.target.value)}
                      title="انتخاب رنگ دلخواه"
                      className="h-5 w-5 cursor-pointer rounded border-0 bg-transparent p-0"
                    />
                  </div>
                  {createError && (
                    <p className="text-[12px] font-medium text-rose-600 dark:text-rose-400">
                      {createError}
                    </p>
                  )}
                  <button
                    type="button"
                    onClick={handleCommitNewOption}
                    className="flex w-full items-center justify-center gap-1 rounded-md bg-accent px-3 py-1.5 text-[14px] font-semibold text-white cursor-pointer"
                  >
                    <Check className="h-4 w-4" />
                    <span>ثبت و انتخاب این گزینه</span>
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setCreatingOption(true)}
                  className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-slate-300 px-2.5 py-1.5 text-[14px] font-medium text-indigo-700 transition hover:border-indigo-400 hover:bg-indigo-50/60 dark:border-slate-700 dark:text-indigo-400 dark:hover:bg-indigo-950/40 cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                  <span>افزودن گزینه جدید به این منو</span>
                </button>
              )}
            </div>

            {/* Inline Quick Add Assignee Inside Dropdown */}
            <div className="border-t border-slate-100 px-2.5 py-2 dark:border-slate-800">
              <label className="block text-[14px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                افزودن سریع استاد / فرد مرتبط
              </label>
              <div className="flex items-center gap-1">
                <input
                  type="text"
                  value={tagDraft}
                  onChange={(e) => setTagDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddAssignee();
                    }
                  }}
                  placeholder="مثلاً: استاد جعفری"
                  className="flex-1 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-[14px] text-slate-900 focus:border-slate-400 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
                <button
                  type="button"
                  onClick={handleAddAssignee}
                  className="rounded-md bg-accent p-1.5 text-white cursor-pointer"
                  title="افزودن"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Delivery & Manage Options Footer */}
            <div className="border-t border-slate-100 p-1.5 space-y-1 dark:border-slate-800">
              {onOpenDelivery && (
                <button
                  type="button"
                  onClick={() => {
                    setIsOpen(false);
                    onOpenDelivery(currentOption.label, assignees[0] ?? '');
                  }}
                  className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-emerald-50 px-3 py-2 text-[14px] font-medium text-emerald-800 transition hover:bg-emerald-100 dark:bg-emerald-950/50 dark:text-emerald-300 dark:hover:bg-emerald-950 cursor-pointer"
                >
                  <ClipboardCheck className="h-4 w-4" />
                  <span>ثبت تحویل در تاریخچه ارزیابی</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  onOpenOptionsManager();
                }}
                className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-slate-50 px-3 py-2 text-[14px] font-medium text-slate-700 transition hover:bg-slate-100 hover:text-slate-900 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 cursor-pointer"
              >
                <Settings2 className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                <span>مدیریت همه گزینه‌ها و رنگ‌ها</span>
              </button>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
};
