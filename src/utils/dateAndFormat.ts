import {
  JALALI_MONTH_NAMES,
  formatIsoDateOnly,
  formatJalaliDateParts,
  getTodayLocalIso,
  isoToJalaliDate,
  parseIsoDateOnlyParts,
  parseJalaliInputToIso,
} from './jalali';

const PERSIAN_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];

let activeNumeralSystem: 'fa' | 'en' = 'fa';

export function setActiveNumeralSystem(system: 'fa' | 'en'): void {
  activeNumeralSystem = system;
}

export function getActiveNumeralSystem(): 'fa' | 'en' {
  return activeNumeralSystem;
}

export function toAsciiDigits(value: string | number): string {
  return String(value)
    .replace(/[۰-۹]/g, (ch) => String(ch.charCodeAt(0) - 0x06f0))
    .replace(/[٠-٩]/g, (ch) => String(ch.charCodeAt(0) - 0x0660));
}

export function normalizePersianText(val: string): string {
  return String(val ?? '')
    .replace(/ي/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/\u200c+/g, '\u200c')
    .replace(/\s+/g, ' ')
    .trim();
}

export function toPersianDigits(value: string | number): string {
  const str = String(value);
  if (activeNumeralSystem === 'en') {
    return str;
  }
  return str.replace(/\d/g, (d) => PERSIAN_DIGITS[Number(d)] ?? d);
}

export function formatCurrencyToman(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  const locale = activeNumeralSystem === 'en' ? 'en-US' : 'fa-IR';
  const formatted = new Intl.NumberFormat(locale).format(safe);
  return `${formatted} تومان`;
}

/**
 * Parses YYYY-MM-DD as a local calendar date (avoiding UTC midnight shifting back a day).
 * Also accepts Jalali strings such as 1405/09/28 when needed.
 */
export function parseDateSafely(dateString?: string): Date | null {
  if (!dateString || typeof dateString !== 'string') return null;
  const trimmed = toAsciiDigits(dateString).trim();
  const dateOnlyMatch = trimmed.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/);
  if (dateOnlyMatch) {
    const year = Number(dateOnlyMatch[1]);
    const month = Number(dateOnlyMatch[2]);
    const day = Number(dateOnlyMatch[3]);
    if (year >= 1200 && year <= 1600) {
      const iso = parseJalaliInputToIso(trimmed);
      if (!iso) return null;
      const parts = parseIsoDateOnlyParts(iso);
      return parts ? new Date(parts.year, parts.month - 1, parts.day) : null;
    }
    if (month < 1 || month > 12 || day < 1 || day > 31) return null;
    const d = new Date(year, month - 1, day);
    if (
      d.getFullYear() !== year ||
      d.getMonth() !== month - 1 ||
      d.getDate() !== day
    ) {
      return null;
    }
    return d;
  }
  const parsed = new Date(trimmed);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export function isValidIsoDateOnly(value: string): boolean {
  const ascii = toAsciiDigits(value).trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(ascii)) return false;
  return parseIsoDateOnlyParts(ascii) !== null;
}

export function normalizeDateOnlyInput(value?: string): string {
  if (!value) return getTodayLocalIso();
  const ascii = toAsciiDigits(value).trim();
  const match = ascii.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/);
  if (match) {
    const y = Number(match[1]);
    if (y >= 1200 && y <= 1600) {
      return parseJalaliInputToIso(ascii) ?? '';
    }
    const candidate = `${match[1]}-${match[2].padStart(2, '0')}-${match[3].padStart(2, '0')}`;
    if (parseIsoDateOnlyParts(candidate)) return candidate;
    return '';
  }
  const parsed = parseDateSafely(ascii);
  if (!parsed) return '';
  return formatIsoDateOnly({
    year: parsed.getFullYear(),
    month: parsed.getMonth() + 1,
    day: parsed.getDate(),
  });
}

export function calculateDwellDays(isoDateString?: string): number {
  const changed = parseDateSafely(isoDateString);
  if (!changed) return 0;
  const diffMs = Date.now() - changed.getTime();
  return Math.max(0, Math.floor(diffMs / (1000 * 60 * 60 * 24)));
}

/**
 * Formats any canonical ISO date or timestamp strictly in the Persian (Jalali/Shamsi) calendar.
 */
export function formatPersianDate(isoString?: string): string {
  if (!isoString) return '—';
  const jalali = isoToJalaliDate(isoString);
  if (!jalali) return isoString;
  return formatJalaliDateParts(jalali, activeNumeralSystem !== 'en', '/');
}

/**
 * Formats any ISO datetime strictly in the Persian (Jalali/Shamsi) calendar with local HH:mm time.
 */
export function formatPersianDateTime(isoString?: string): string {
  if (!isoString) return '—';
  const parsed = parseDateSafely(isoString);
  if (!parsed) return isoString;
  const jalali = isoToJalaliDate(isoString);
  if (!jalali) return isoString;
  const monthName = JALALI_MONTH_NAMES[jalali.month - 1] ?? '';
  const hh = String(parsed.getHours()).padStart(2, '0');
  const mm = String(parsed.getMinutes()).padStart(2, '0');
  const raw = `${jalali.day} ${monthName} ${jalali.year}، ساعت ${hh}:${mm}`;
  return toPersianDigits(raw);
}

export function generateId(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().replace(/-/g, '').slice(0, 12)}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export {getTodayLocalIso} from './jalali';
