const PERSIAN_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];

let activeNumeralSystem: 'fa' | 'en' = 'fa';

export function setActiveNumeralSystem(system: 'fa' | 'en'): void {
  activeNumeralSystem = system;
}

export function toPersianDigits(value: string | number): string {
  const str = String(value);
  if (activeNumeralSystem === 'en') {
    return str;
  }
  return str.replace(/\d/g, (d) => PERSIAN_DIGITS[Number(d)] ?? d);
}

export function formatCurrencyToman(amount: number): string {
  const locale = activeNumeralSystem === 'en' ? 'en-US' : 'fa-IR';
  const formatted = new Intl.NumberFormat(locale).format(Math.round(amount || 0));
  return `${formatted} تومان`;
}

export function calculateDwellDays(isoDateString?: string): number {
  if (!isoDateString) return 0;
  const changed = new Date(isoDateString).getTime();
  if (Number.isNaN(changed)) return 0;
  const diffMs = Date.now() - changed;
  return Math.max(0, Math.floor(diffMs / (1000 * 60 * 60 * 24)));
}

export function formatPersianDate(isoString?: string): string {
  if (!isoString) return '—';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  const locale = activeNumeralSystem === 'en' ? 'fa-IR-u-ca-persian-nu-latn' : 'fa-IR-u-ca-persian';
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
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  const locale = activeNumeralSystem === 'en' ? 'fa-IR-u-ca-persian-nu-latn' : 'fa-IR-u-ca-persian';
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

