import React, {useEffect, useRef, useState} from 'react';
import {createPortal} from 'react-dom';
import {
  AlertTriangle,
  Check,
  ChevronDown,
  Clock,
  Plus,
  Settings2,
  UserPlus,
  X,
} from 'lucide-react';
import {StatusOption} from '../types/research';
import {calculateDwellDays, toPersianDigits} from '../utils/dateAndFormat';

interface AdvancedStatusCellProps {
  currentOptionId: string;
  options: StatusOption[];
  assignees: string[];
  changedAt: string;
  delayThresholdDays?: number;
  onSelectStatus: (newStatusId: string) => void;
  onUpdateAssignees: (newAssignees: string[]) => void;
  onOpenOptionsManager: () => void;
}

export const AdvancedStatusCell: React.FC<AdvancedStatusCellProps> = ({
  currentOptionId,
  options,
  assignees,
  changedAt,
  delayThresholdDays = 10,
  onSelectStatus,
  onUpdateAssignees,
  onOpenOptionsManager,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [addingTag, setAddingTag] = useState(false);
  const [tagDraft, setTagDraft] = useState('');
  const [menuPos, setMenuPos] = useState<{top: number; left: number; width: number}>({
    top: 0,
    left: 0,
    width: 280,
  });

  const triggerRef = useRef<HTMLDivElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const tagInputRef = useRef<HTMLInputElement>(null);

  const currentOption =
    options.find((o) => o.id === currentOptionId) ??
    options[0] ?? {
      id: 'unknown',
      label: 'نامشخص',
      bgColor: '#E2E8F0',
      textColor: '#1E293B',
    };

  const dwellDays = calculateDwellDays(changedAt);
  const isOverdue = dwellDays > delayThresholdDays;

  useEffect(() => {
    if (addingTag) {
      tagInputRef.current?.focus();
    }
  }, [addingTag]);

  useEffect(() => {
    if (!isOpen) return;

    const updatePosition = () => {
      if (!triggerRef.current) return;
      const rect = triggerRef.current.getBoundingClientRect();
      const menuWidth = Math.max(285, rect.width);
      const viewportWidth = window.innerWidth;
      const viewportHeight = window.innerHeight;

      let left = rect.right - menuWidth;
      if (left < 12) left = 12;
      if (left + menuWidth > viewportWidth - 12) {
        left = viewportWidth - menuWidth - 12;
      }

      const estimatedHeight = 340;
      const openUpward = rect.bottom + estimatedHeight > viewportHeight && rect.top > estimatedHeight;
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
  }, [isOpen]);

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

      {/* Bottom Meta Line: Dwell Days Counter + Quick Add Person */}
      <div className="flex items-center justify-between gap-2 text-[14px]">
        <span
          className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 tabular-nums font-medium text-[14px] ${
            isOverdue
              ? 'border border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-300'
              : 'text-slate-500 dark:text-slate-400'
          }`}
          title={
            isOverdue
              ? `توقف بیش از ${toPersianDigits(delayThresholdDays)} روز در این مرحله (نیاز به پیگیری)`
              : 'مدت ماندگاری در مرحله فعلی'
          }
        >
          {isOverdue ? (
            <AlertTriangle className="h-3.5 w-3.5 text-rose-600 shrink-0" />
          ) : (
            <Clock className="h-3.5 w-3.5 text-slate-400 shrink-0" />
          )}
          <span>{toPersianDigits(dwellDays)} روز</span>
        </span>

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
            <div className="max-h-60 overflow-y-auto p-1.5 space-y-1">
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

            {/* Manage Options Footer */}
            <div className="border-t border-slate-100 p-1.5 dark:border-slate-800">
              <button
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  onOpenOptionsManager();
                }}
                className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-slate-50 px-3 py-2 text-[14px] font-medium text-slate-700 transition hover:bg-slate-100 hover:text-slate-900 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 cursor-pointer"
              >
                <Settings2 className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                <span>مدیریت گزینه‌ها و رنگ‌ها</span>
              </button>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
};
