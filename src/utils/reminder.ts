import {RecordReminder, ResearchRecord} from '../types/research';
import {toAsciiDigits, toPersianDigits} from './dateAndFormat';
import {
  addCalendarDays,
  diffCalendarDays,
  getTodayLocalIso,
  parseIsoDateOnlyParts,
} from './jalali';

export type ReminderState =
  | 'none'
  | 'disabled'
  | 'completed'
  | 'upcoming'
  | 'due_today'
  | 'overdue';

export interface ReminderEvaluation {
  state: ReminderState;
  isOverdue: boolean;
  daysRemaining: number | null;
  daysOverdue: number;
  label: string;
  dueDate?: string;
}

export function parseReminderDays(raw: string | number): {
  ok: boolean;
  days?: number;
  error?: string;
} {
  const cleaned = toAsciiDigits(String(raw ?? '')).trim();
  if (!cleaned) {
    return {ok: false, error: 'لطفاً تعداد روز یادآور را وارد کنید.'};
  }
  if (!/^\d+$/.test(cleaned)) {
    return {ok: false, error: 'تعداد روز باید یک عدد صحیح مثبت باشد.'};
  }
  const n = Number(cleaned);
  if (!Number.isInteger(n) || n < 0 || n > 3650) {
    return {ok: false, error: 'تعداد روز باید بین ۰ تا ۳۶۵۰ باشد.'};
  }
  return {ok: true, days: n};
}

export function createReminderFromDays(params: {
  days: number;
  startDate?: string;
  note?: string;
  enabled?: boolean;
}): RecordReminder {
  const startDate =
    params.startDate && parseIsoDateOnlyParts(params.startDate)
      ? params.startDate
      : getTodayLocalIso();
  const safeDays = Math.max(0, Math.min(3650, Math.trunc(params.days)));
  const dueDate = addCalendarDays(startDate, safeDays);
  const now = new Date().toISOString();

  return {
    enabled: params.enabled ?? true,
    days: safeDays,
    startDate,
    dueDate,
    completed: false,
    ...(params.note?.trim() ? {note: params.note.trim()} : {}),
    updatedAt: now,
  };
}

export function normalizeReminder(raw: unknown): RecordReminder | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const r = raw as Partial<RecordReminder>;
  const days = Number(r.days);
  const startDate =
    typeof r.startDate === 'string' && parseIsoDateOnlyParts(r.startDate)
      ? r.startDate
      : undefined;
  const dueDate =
    typeof r.dueDate === 'string' && parseIsoDateOnlyParts(r.dueDate)
      ? r.dueDate
      : startDate && Number.isFinite(days)
        ? addCalendarDays(startDate, Math.max(0, Math.min(3650, Math.trunc(days))))
        : undefined;

  if (!dueDate) return undefined;
  const safeStart = startDate ?? dueDate;
  const safeDays = Number.isFinite(days)
    ? Math.max(0, Math.min(3650, Math.trunc(days)))
    : Math.max(0, diffCalendarDays(safeStart, dueDate));

  return {
    enabled: Boolean(r.enabled),
    days: safeDays,
    startDate: safeStart,
    dueDate,
    completed: Boolean(r.completed),
    ...(typeof r.completedAt === 'string' && !Number.isNaN(Date.parse(r.completedAt))
      ? {completedAt: r.completedAt}
      : {}),
    ...(typeof r.note === 'string' && r.note.trim() ? {note: r.note.trim()} : {}),
    ...(typeof r.updatedAt === 'string' && !Number.isNaN(Date.parse(r.updatedAt))
      ? {updatedAt: r.updatedAt}
      : {}),
  };
}

export function evaluateReminder(
  reminder?: RecordReminder,
  todayIso: string = getTodayLocalIso(),
): ReminderEvaluation {
  if (!reminder) {
    return {
      state: 'none',
      isOverdue: false,
      daysRemaining: null,
      daysOverdue: 0,
      label: 'بدون یادآور',
    };
  }

  if (reminder.completed) {
    return {
      state: 'completed',
      isOverdue: false,
      daysRemaining: null,
      daysOverdue: 0,
      label: 'تکمیل‌شده',
      dueDate: reminder.dueDate,
    };
  }

  if (!reminder.enabled) {
    return {
      state: 'disabled',
      isOverdue: false,
      daysRemaining: null,
      daysOverdue: 0,
      label: 'غیرفعال',
      dueDate: reminder.dueDate,
    };
  }

  const diff = diffCalendarDays(todayIso, reminder.dueDate);
  if (diff > 0) {
    return {
      state: 'upcoming',
      isOverdue: false,
      daysRemaining: diff,
      daysOverdue: 0,
      label: `${toPersianDigits(diff)} روز مانده`,
      dueDate: reminder.dueDate,
    };
  }

  if (diff === 0) {
    return {
      state: 'due_today',
      isOverdue: true,
      daysRemaining: 0,
      daysOverdue: 0,
      label: 'موعد امروز',
      dueDate: reminder.dueDate,
    };
  }

  const overdueDays = Math.abs(diff);
  return {
    state: 'overdue',
    isOverdue: true,
    daysRemaining: 0,
    daysOverdue: overdueDays,
    label: `${toPersianDigits(overdueDays)} روز گذشته`,
    dueDate: reminder.dueDate,
  };
}

export function isRecordReminderOverdue(
  record: Pick<ResearchRecord, 'reminder'>,
  todayIso: string = getTodayLocalIso(),
): boolean {
  return evaluateReminder(record.reminder, todayIso).isOverdue;
}
