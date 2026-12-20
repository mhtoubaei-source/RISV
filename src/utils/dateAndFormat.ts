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
 */
export function parseDateSafely(dateString?: string): Date | null {
  if (!dateString || typeof dateString !== 'string') return null;
  const trimmed = toAsciiDigits(dateString).trim();
  const dateOnlyMatch = trimmed.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/);
  if (dateOnlyMatch) {
    const year = Number(dateOnlyMatch[1]);
    const month = Number(dateOnlyMatch[2]);
    const day = Number(dateOnlyMatch[3]);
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
  return parseDateSafely(ascii) !== null;
}

export function normalizeDateOnlyInput(value?: string): string {
  if (!value) return new Date().toISOString().slice(0, 10);
  const ascii = toAsciiDigits(value).trim();
  const slashMatch = ascii.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/);
  if (slashMatch) {
    const [, y, m, d] = slashMatch;
    const candidate = `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
    if (parseDateSafely(candidate)) return candidate;
  }
  const parsed = parseDateSafely(ascii);
  if (!parsed) return '';
  return parsed.toISOString().slice(0, 10);
}

export function calculateDwellDays(isoDateString?: string): number {
  const changed = parseDateSafely(isoDateString);
  if (!changed) return 0;
  const diffMs = Date.now() - changed.getTime();
  return Math.max(0, Math.floor(diffMs / (1000 * 60 * 60 * 24)));
}

export function formatPersianDate(isoString?: string): string {
  if (!isoString) return '—';
  const date = parseDateSafely(isoString);
  if (!date) return isoString;
  const locale =
    activeNumeralSystem === 'en' ? 'fa-IR-u-ca-persian-nu-latn' : 'fa-IR-u-ca-persian';
  try {
    return new Intl.DateTimeFormat(locale, {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(date);
  } catch {
    return date.toLocaleDateString('fa-IR');
  }
}

export function formatPersianDateTime(isoString?: string): string {
  if (!isoString) return '—';
  const date = parseDateSafely(isoString);
  if (!date) return isoString;
  const locale =
    activeNumeralSystem === 'en' ? 'fa-IR-u-ca-persian-nu-latn' : 'fa-IR-u-ca-persian';
  try {
    return new Intl.DateTimeFormat(locale, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  } catch {
    return date.toLocaleString('fa-IR');
  }
}

export function generateId(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().replace(/-/g, '').slice(0, 12)}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}
