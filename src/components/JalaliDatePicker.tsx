import React, {useEffect, useMemo, useRef, useState} from 'react';
import {createPortal} from 'react-dom';
import {Calendar, ChevronLeft, ChevronRight, X} from 'lucide-react';
import {toPersianDigits} from '../utils/dateAndFormat';
import {
  JALALI_MONTH_NAMES,
  JALALI_WEEKDAY_SHORT,
  formatJalaliDateParts,
  getCurrentJalaliDate,
  getJalaliMonthLength,
  getPersianWeekdayIndex,
  getTodayLocalIso,
  isoToJalaliDate,
  jalaliDateToIso,
  parseJalaliInputToIso,
} from '../utils/jalali';

interface JalaliDatePickerProps {
  value: string; // Canonical ISO YYYY-MM-DD or ''
  onChange: (isoDate: string) => void;
  placeholder?: string;
  allowClear?: boolean;
  disabled?: boolean;
  id?: string;
  name?: string;
  ariaLabel?: string;
  required?: boolean;
  className?: string;
  inputClassName?: string;
  compact?: boolean;
}

export const JalaliDatePicker: React.FC<JalaliDatePickerProps> = ({
  value,
  onChange,
  placeholder = 'مثلاً ۱۴۰۵/۱۰/۰۵',
  allowClear = false,
  disabled = false,
  id,
  name,
  ariaLabel = 'انتخاب تاریخ شمسی',
  required = false,
  className = '',
  inputClassName = '',
  compact = false,
}) => {
  const [open, setOpen] = useState(false);
  const [draftText, setDraftText] = useState('');
  const [parseError, setParseError] = useState('');
  const [isTyping, setIsTyping] = useState(false);

  const initialCal = useMemo(() => {
    const parsed = isoToJalaliDate(value);
    return parsed ?? getCurrentJalaliDate();
  }, [value]);

  const [viewYear, setViewYear] = useState(initialCal.year);
  const [viewMonth, setViewMonth] = useState(initialCal.month);
  const [popoverPos, setPopoverPos] = useState<{top: number; left: number; width: number}>({
    top: 0,
    left: 0,
    width: 280,
  });

  const containerRef = useRef<HTMLDivElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);

  const formattedValue = useMemo(() => {
    const j = isoToJalaliDate(value);
    if (!j) return '';
    return formatJalaliDateParts(j, true, '/');
  }, [value]);

  useEffect(() => {
    if (!isTyping) {
      setDraftText(formattedValue);
      setParseError('');
    }
  }, [formattedValue, isTyping]);

  useEffect(() => {
    if (open) {
      const target = isoToJalaliDate(value) ?? getCurrentJalaliDate();
      setViewYear(target.year);
      setViewMonth(target.month);
    }
  }, [open, value]);

  useEffect(() => {
    if (!open) return;

    const updatePos = () => {
      if (!containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const width = 286;
      const estimatedHeight = 325;
      const vw = window.innerWidth;
      const vh = window.innerHeight;

      let left = rect.right - width;
      if (left < 8) left = 8;
      if (left + width > vw - 8) left = vw - width - 8;

      const openUp = rect.bottom + estimatedHeight > vh && rect.top > estimatedHeight;
      const top = openUp ? rect.top - estimatedHeight - 6 : rect.bottom + 6;
      setPopoverPos({top: Math.max(8, top), left, width});
    };

    updatePos();

    const onOutside = (e: MouseEvent) => {
      const t = e.target as Node;
      if (containerRef.current?.contains(t) || popoverRef.current?.contains(t)) return;
      setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setOpen(false);
      }
    };

    document.addEventListener('mousedown', onOutside);
    document.addEventListener('keydown', onKey, true);
    window.addEventListener('resize', updatePos);
    window.addEventListener('scroll', updatePos, true);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('keydown', onKey, true);
      window.removeEventListener('resize', updatePos);
      window.removeEventListener('scroll', updatePos, true);
    };
  }, [open]);

  const commitTextInput = () => {
    setIsTyping(false);
    const trimmed = draftText.trim();
    if (!trimmed) {
      setParseError('');
      if (allowClear || !required) {
        onChange('');
      } else {
        setDraftText(formattedValue);
      }
      return;
    }
    const iso = parseJalaliInputToIso(trimmed);
    if (!iso) {
      setParseError('تاریخ شمسی نامعتبر است (فرمت: ۱۴۰۵/۱۰/۰۵)');
      return;
    }
    setParseError('');
    onChange(iso);
  };

  const handleSelectDay = (day: number) => {
    const iso = jalaliDateToIso(viewYear, viewMonth, day);
    if (!iso) return;
    setParseError('');
    setIsTyping(false);
    onChange(iso);
    setOpen(false);
  };

  const handlePrevMonth = () => {
    if (viewMonth === 1) {
      setViewYear((y) => y - 1);
      setViewMonth(12);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 12) {
      setViewYear((y) => y + 1);
      setViewMonth(1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleSelectToday = () => {
    const todayIso = getTodayLocalIso();
    const todayJ = getCurrentJalaliDate();
    setViewYear(todayJ.year);
    setViewMonth(todayJ.month);
    setParseError('');
    setIsTyping(false);
    onChange(todayIso);
    setOpen(false);
  };

  const selectedJ = isoToJalaliDate(value);
  const todayJ = getCurrentJalaliDate();
  const daysInMonth = getJalaliMonthLength(viewYear, viewMonth);
  const firstWeekdayOffset = getPersianWeekdayIndex(viewYear, viewMonth, 1);

  const calendarCells: Array<number | null> = [];
  for (let i = 0; i < firstWeekdayOffset; i += 1) {
    calendarCells.push(null);
  }
  for (let d = 1; d <= daysInMonth; d += 1) {
    calendarCells.push(d);
  }

  const currentYear = todayJ.year;
  const yearOptions = useMemo(() => {
    const list: number[] = [];
    for (let y = currentYear - 15; y <= currentYear + 10; y += 1) {
      list.push(y);
    }
    if (!list.includes(viewYear)) {
      list.push(viewYear);
      list.sort((a, b) => a - b);
    }
    return list;
  }, [currentYear, viewYear]);

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <div className="relative flex items-center">
        <input
          id={id}
          name={name}
          type="text"
          dir="ltr"
          disabled={disabled}
          required={required}
          aria-label={ariaLabel}
          value={draftText}
          onFocus={() => setIsTyping(true)}
          onChange={(e) => {
            setIsTyping(true);
            setDraftText(e.target.value);
            if (parseError) setParseError('');
          }}
          onBlur={commitTextInput}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              commitTextInput();
            } else if (e.key === 'ArrowDown' && !open) {
              e.preventDefault();
              setOpen(true);
            }
          }}
          placeholder={placeholder}
          className={`w-full rounded-lg border border-slate-200 bg-slate-50 text-center text-slate-900 tabular-nums focus:border-indigo-400 focus:bg-white focus:outline-none disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 ${
            compact ? 'px-2 py-1 text-[13px] pr-7' : 'px-3 py-2 text-xs pr-8'
          } ${allowClear && value ? 'pl-7' : ''} ${
            parseError ? 'border-rose-400 focus:border-rose-500' : ''
          } ${inputClassName}`}
        />
        <button
          type="button"
          disabled={disabled}
          onClick={() => setOpen((prev) => !prev)}
          aria-label="باز کردن تقویم شمسی"
          title="انتخاب از تقویم شمسی"
          className={`absolute right-1.5 rounded p-1 text-slate-400 transition hover:bg-slate-200/70 hover:text-slate-700 disabled:opacity-50 dark:hover:bg-slate-700 dark:hover:text-slate-200 cursor-pointer`}
        >
          <Calendar className={compact ? 'h-3.5 w-3.5' : 'h-4 w-4'} />
        </button>
        {allowClear && value && !disabled && (
          <button
            type="button"
            onClick={() => {
              setParseError('');
              setDraftText('');
              setIsTyping(false);
              onChange('');
            }}
            aria-label="پاک کردن تاریخ"
            title="پاک کردن تاریخ"
            className="absolute left-1.5 rounded p-1 text-slate-400 hover:bg-slate-200/70 hover:text-rose-600 dark:hover:bg-slate-700 cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {parseError && (
        <p className="mt-1 text-[11px] font-medium text-rose-600 dark:text-rose-400">
          {parseError}
        </p>
      )}

      {open &&
        createPortal(
          <div
            ref={popoverRef}
            dir="rtl"
            role="dialog"
            aria-label="تقویم شمسی"
            style={{
              position: 'fixed',
              top: popoverPos.top,
              left: popoverPos.left,
              width: popoverPos.width,
              zIndex: 80,
            }}
            className="rounded-xl border border-slate-200 bg-white p-3 shadow-2xl dark:border-slate-700 dark:bg-slate-900"
          >
            {/* Header Month/Year Navigation */}
            <div className="mb-2.5 flex items-center justify-between gap-1">
              <button
                type="button"
                onClick={handlePrevMonth}
                aria-label="ماه قبل"
                className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
              >
                <ChevronRight className="h-4 w-4" />
              </button>

              <div className="flex items-center gap-1.5">
                <select
                  value={viewMonth}
                  onChange={(e) => setViewMonth(Number(e.target.value))}
                  aria-label="انتخاب ماه شمسی"
                  className="rounded-md border border-slate-200 bg-slate-50 px-1.5 py-1 text-xs font-semibold text-slate-800 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                >
                  {JALALI_MONTH_NAMES.map((name, idx) => (
                    <option key={name} value={idx + 1}>
                      {name}
                    </option>
                  ))}
                </select>
                <select
                  value={viewYear}
                  onChange={(e) => setViewYear(Number(e.target.value))}
                  aria-label="انتخاب سال شمسی"
                  className="rounded-md border border-slate-200 bg-slate-50 px-1.5 py-1 text-xs font-semibold text-slate-800 tabular-nums focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                >
                  {yearOptions.map((y) => (
                    <option key={y} value={y}>
                      {toPersianDigits(y)}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                onClick={handleNextMonth}
                aria-label="ماه بعد"
                className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
            </div>

            {/* Weekdays */}
            <div className="mb-1 grid grid-cols-7 gap-0.5 text-center text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              {JALALI_WEEKDAY_SHORT.map((wd) => (
                <div key={wd} className="py-1">
                  {wd}
                </div>
              ))}
            </div>

            {/* Days Grid */}
            <div className="grid grid-cols-7 gap-0.5">
              {calendarCells.map((day, idx) => {
                if (day === null) {
                  return <div key={`empty_${idx}`} className="h-8" />;
                }
                const isSelected =
                  selectedJ &&
                  selectedJ.year === viewYear &&
                  selectedJ.month === viewMonth &&
                  selectedJ.day === day;
                const isToday =
                  todayJ.year === viewYear &&
                  todayJ.month === viewMonth &&
                  todayJ.day === day;

                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() => handleSelectDay(day)}
                    className={`flex h-8 w-full items-center justify-center rounded-lg text-xs tabular-nums transition cursor-pointer ${
                      isSelected
                        ? 'bg-accent font-bold text-white shadow-xs'
                        : isToday
                          ? 'border border-indigo-400 bg-indigo-50 font-bold text-indigo-700 dark:border-indigo-500 dark:bg-indigo-950/60 dark:text-indigo-300'
                          : 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800'
                    }`}
                  >
                    {toPersianDigits(day)}
                  </button>
                );
              })}
            </div>

            {/* Footer Actions */}
            <div className="mt-2.5 flex items-center justify-between border-t border-slate-100 pt-2 dark:border-slate-800">
              <button
                type="button"
                onClick={handleSelectToday}
                className="rounded-md bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 cursor-pointer"
              >
                امروز ({formatJalaliDateParts(todayJ, true, '/')})
              </button>
              <div className="flex items-center gap-1">
                {allowClear && (
                  <button
                    type="button"
                    onClick={() => {
                      onChange('');
                      setOpen(false);
                    }}
                    className="rounded-md px-2 py-1 text-[11px] text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/50 cursor-pointer"
                  >
                    پاک کردن
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="rounded-md px-2 py-1 text-[11px] text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 cursor-pointer"
                >
                  بستن
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
};
