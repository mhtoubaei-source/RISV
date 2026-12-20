/**
 * Pure, zero-dependency, exact Jalali (Shamsi / Solar Hijri) <-> Gregorian calendar conversion.
 * Based on the standard Julian Day Number (JDN) algorithms (Farsi/Khayyam astronomical leap-year cycle).
 * All calendar math runs purely on integer (year, month, day) tuples to avoid timezone/DST off-by-one bugs.
 */

export interface CalendarDate {
  year: number;
  month: number; // 1..12
  day: number; // 1..31
}

export const JALALI_MONTH_NAMES = [
  'فروردین',
  'اردیبهشت',
  'خرداد',
  'تیر',
  'مرداد',
  'شهریور',
  'مهر',
  'آبان',
  'آذر',
  'دی',
  'بهمن',
  'اسفند',
] as const;

export const JALALI_WEEKDAY_SHORT = ['ش', 'ی', 'د', 'س', 'چ', 'پ', 'ج'] as const;

const PERSIAN_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];

function div(a: number, b: number): number {
  return Math.trunc(a / b);
}

function mod(a: number, b: number): number {
  return a - Math.trunc(a / b) * b;
}

const BREAKS = [
  -61, 9, 38, 199, 426, 686, 756, 818, 1111, 1181, 1210, 1635, 2060, 2097,
  2192, 2262, 2324, 2394, 2456, 3178,
];

function jalCal(jy: number): {leap: number; gy: number; march: number} {
  const gy = jy + 621;
  let leapJ = -14;
  let jp = BREAKS[0];
  let jm = 0;
  let jump = 0;

  if (jy < jp || jy >= BREAKS[BREAKS.length - 1]) {
    throw new Error(`Invalid Jalali year: ${jy}`);
  }

  for (let i = 1; i < BREAKS.length; i += 1) {
    jm = BREAKS[i];
    jump = jm - jp;
    if (jy < jm) break;
    leapJ = leapJ + div(jump, 33) * 8 + div(mod(jump, 33), 4);
    jp = jm;
  }

  let n = jy - jp;
  leapJ = leapJ + div(n, 33) * 8 + div(mod(n, 33) + 3, 4);
  if (mod(jump, 33) === 4 && jump - n === 4) {
    leapJ += 1;
  }

  const leapG = div(gy, 4) - div((div(gy, 100) + 1) * 3, 4) - 150;
  const march = 20 + leapJ - leapG;

  if (jump - n < 6) {
    n = n - jump + div(jump + 4, 33) * 33;
  }
  let leap = mod(mod(n + 1, 33) - 1, 4);
  if (leap === -1) {
    leap = 4;
  }

  return {leap, gy, march};
}

function g2d(gy: number, gm: number, gd: number): number {
  let d =
    div((gy + div(gm - 8, 6) + 100100) * 1461, 4) +
    div(153 * mod(gm + 9, 12) + 2, 5) +
    gd -
    34840408;
  d = d - div(div(gy + 100100 + div(gm - 8, 6), 100) * 3, 4) + 752;
  return d;
}

function d2g(jdn: number): CalendarDate {
  let j = 4 * jdn + 139361631;
  j = j + div(div(4 * jdn + 183187720, 146097) * 3, 4) * 4 - 3908;
  const i = div(mod(j, 1461), 4) * 5 + 308;
  const gd = div(mod(i, 153), 5) + 1;
  const gm = mod(div(i, 153), 12) + 1;
  const gy = div(j, 1461) - 100100 + div(8 - gm, 6);
  return {year: gy, month: gm, day: gd};
}

function j2d(jy: number, jm: number, jd: number): number {
  const r = jalCal(jy);
  return g2d(r.gy, 3, r.march) + (jm - 1) * 31 - div(jm, 7) * (jm - 7) + jd - 1;
}

function d2j(jdn: number): CalendarDate {
  const g = d2g(jdn);
  let jy = g.year - 621;
  const r = jalCal(jy);
  const jdn1f = g2d(g.year, 3, r.march);
  let k = jdn - jdn1f;

  if (k >= 0) {
    if (k <= 185) {
      const jm = 1 + div(k, 31);
      const jd = mod(k, 31) + 1;
      return {year: jy, month: jm, day: jd};
    }
    k -= 186;
  } else {
    jy -= 1;
    k += 179;
    if (r.leap === 1) k += 1;
  }

  const jm = 7 + div(k, 30);
  const jd = mod(k, 30) + 1;
  return {year: jy, month: jm, day: jd};
}

export function isLeapJalaliYear(jy: number): boolean {
  try {
    return jalCal(jy).leap === 0;
  } catch {
    return false;
  }
}

export function getJalaliMonthLength(jy: number, jm: number): number {
  if (jm < 1 || jm > 12) return 0;
  if (jm <= 6) return 31;
  if (jm <= 11) return 30;
  return isLeapJalaliYear(jy) ? 30 : 29;
}

export function isValidJalaliDate(jy: number, jm: number, jd: number): boolean {
  if (!Number.isInteger(jy) || !Number.isInteger(jm) || !Number.isInteger(jd)) return false;
  if (jy < 1200 || jy > 1600) return false;
  if (jm < 1 || jm > 12) return false;
  const maxDay = getJalaliMonthLength(jy, jm);
  return jd >= 1 && jd <= maxDay;
}

export function gregorianToJalali(gy: number, gm: number, gd: number): CalendarDate {
  return d2j(g2d(gy, gm, gd));
}

export function jalaliToGregorian(jy: number, jm: number, jd: number): CalendarDate {
  return d2g(j2d(jy, jm, jd));
}

export function parseIsoDateOnlyParts(iso?: string): CalendarDate | null {
  if (!iso || typeof iso !== 'string') return null;
  const ascii = iso
    .replace(/[۰-۹]/g, (ch) => String(ch.charCodeAt(0) - 0x06f0))
    .replace(/[٠-٩]/g, (ch) => String(ch.charCodeAt(0) - 0x0660))
    .trim();
  const match = ascii.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const d = new Date(year, month - 1, day);
  if (d.getFullYear() !== year || d.getMonth() !== month - 1 || d.getDate() !== day) {
    return null;
  }
  return {year, month, day};
}

export function formatIsoDateOnly(parts: CalendarDate): string {
  return `${String(parts.year).padStart(4, '0')}-${String(parts.month).padStart(2, '0')}-${String(parts.day).padStart(2, '0')}`;
}

export function getTodayLocalIso(): string {
  const now = new Date();
  return formatIsoDateOnly({
    year: now.getFullYear(),
    month: now.getMonth() + 1,
    day: now.getDate(),
  });
}

export function getCurrentJalaliDate(): CalendarDate {
  const now = new Date();
  return gregorianToJalali(now.getFullYear(), now.getMonth() + 1, now.getDate());
}

/**
 * Pure calendar day arithmetic on canonical YYYY-MM-DD (no UTC/DST drift).
 */
export function addCalendarDays(isoDateOnly: string, days: number): string {
  const parts = parseIsoDateOnlyParts(isoDateOnly);
  if (!parts) return isoDateOnly;
  const jdn = g2d(parts.year, parts.month, parts.day) + Math.trunc(days);
  return formatIsoDateOnly(d2g(jdn));
}

/**
 * Returns (b - a) in whole calendar days using integer JDN math.
 */
export function diffCalendarDays(fromIso: string, toIso: string): number {
  const a = parseIsoDateOnlyParts(fromIso);
  const b = parseIsoDateOnlyParts(toIso);
  if (!a || !b) return 0;
  return g2d(b.year, b.month, b.day) - g2d(a.year, a.month, a.day);
}

/**
 * Returns Persian weekday index where Saturday = 0, Sunday = 1, ..., Friday = 6.
 */
export function getPersianWeekdayIndex(jy: number, jm: number, jd: number): number {
  const g = jalaliToGregorian(jy, jm, jd);
  const jsDay = new Date(g.year, g.month - 1, g.day).getDay(); // Sun=0..Sat=6
  return (jsDay + 1) % 7;
}

export function isoToJalaliDate(iso?: string): CalendarDate | null {
  if (!iso) return null;
  const dateOnly = parseIsoDateOnlyParts(iso);
  if (dateOnly) {
    return gregorianToJalali(dateOnly.year, dateOnly.month, dateOnly.day);
  }
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return null;
  return gregorianToJalali(parsed.getFullYear(), parsed.getMonth() + 1, parsed.getDate());
}

export function jalaliDateToIso(jy: number, jm: number, jd: number): string | null {
  if (!isValidJalaliDate(jy, jm, jd)) return null;
  return formatIsoDateOnly(jalaliToGregorian(jy, jm, jd));
}

export function formatJalaliDateParts(
  parts: CalendarDate,
  usePersianDigits = true,
  separator = '/',
): string {
  const raw = `${String(parts.year).padStart(4, '0')}${separator}${String(parts.month).padStart(2, '0')}${separator}${String(parts.day).padStart(2, '0')}`;
  if (!usePersianDigits) return raw;
  return raw.replace(/\d/g, (d) => PERSIAN_DIGITS[Number(d)] ?? d);
}

export function formatJalaliDateLong(
  iso?: string,
  usePersianDigits = true,
): string {
  const j = isoToJalaliDate(iso);
  if (!j) return iso || '—';
  const monthName = JALALI_MONTH_NAMES[j.month - 1] ?? '';
  const text = `${j.day} ${monthName} ${j.year}`;
  if (!usePersianDigits) return text;
  return text.replace(/\d/g, (d) => PERSIAN_DIGITS[Number(d)] ?? d);
}

/**
 * Parses a user-entered Jalali date string like "1405/09/28", "۱۴۰۵/۹/۲۸", or "1405-09-28"
 * and returns canonical ISO Gregorian YYYY-MM-DD (or null if invalid).
 */
export function parseJalaliInputToIso(input: string): string | null {
  const ascii = String(input ?? '')
    .replace(/[۰-۹]/g, (ch) => String(ch.charCodeAt(0) - 0x06f0))
    .replace(/[٠-٩]/g, (ch) => String(ch.charCodeAt(0) - 0x0660))
    .trim();
  const match = ascii.match(/^(\d{4})[/\-.](\d{1,2})[/\-.](\d{1,2})$/);
  if (!match) return null;
  const jy = Number(match[1]);
  const jm = Number(match[2]);
  const jd = Number(match[3]);
  // If user entered a Gregorian date accidentally (e.g. year >= 1900), convert cleanly as ISO date
  if (jy >= 1900 && jy <= 2200) {
    const candidate = `${String(jy).padStart(4, '0')}-${String(jm).padStart(2, '0')}-${String(jd).padStart(2, '0')}`;
    return parseIsoDateOnlyParts(candidate) ? candidate : null;
  }
  return jalaliDateToIso(jy, jm, jd);
}

export function normalizeAnyDateInputToIso(input: string): string | null {
  return parseJalaliInputToIso(input);
}

export function isoToLocalDateParts(iso?: string): CalendarDate | null {
  if (!iso) return null;
  const dateOnly = parseIsoDateOnlyParts(iso);
  if (dateOnly) return dateOnly;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return {year: d.getFullYear(), month: d.getMonth() + 1, day: d.getDate()};
}
