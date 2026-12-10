import type { LocaleCode, MonumentDigits } from '../types/archive';

const PERSIAN_MONTHS_EN = [
  'Farvardin',
  'Ordibehesht',
  'Khordad',
  'Tir',
  'Mordad',
  'Shahrivar',
  'Mehr',
  'Aban',
  'Azar',
  'Dey',
  'Bahman',
  'Esfand',
];

const PERSIAN_MONTHS_FA = [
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
];

const PERSIAN_MONTHS_AR = [
  'فروردين',
  'أرديبهشت',
  'خرداد',
  'تير',
  'مرداد',
  'شهريور',
  'مهر',
  'آبان',
  'آذر',
  'دي',
  'بهمن',
  'إسفند',
];

export const RTL_LOCALES: readonly LocaleCode[] = ['fa', 'ar'];

export function isRtlLocale(locale: LocaleCode): boolean {
  return locale === 'fa' || locale === 'ar';
}

export function getMonumentDigitsForLocale(locale: LocaleCode): MonumentDigits {
  return isRtlLocale(locale) ? '1819' : '89';
}

export interface ShahanshahiDateParts {
  year: number;
  month: number; // 1..12
  day: number; // 1..31
}

/**
 * Converts a Gregorian YYYY-MM-DD date string into Shahanshahi calendar parts.
 * Reference anchor: 2026-01-08 is 18 Dey 2584 Shahanshahi (1404 Jalali + 1180).
 * After Nowruz 2026 (2026-03-21) is 2585; after Nowruz 2027 (2027-03-21) is 2586.
 */
export function gregorianToShahanshahi(isoDate: string): ShahanshahiDateParts {
  const parts = isoDate.split('T')[0].split('-').map(Number);
  const gy = parts[0] || 2026;
  const gm = parts[1] || 1;
  const gd = parts[2] || 8;

  const gDaysInMonth = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
  let gy2 = gm > 2 ? gy + 1 : gy;
  let days =
    355666 +
    365 * gy +
    Math.floor((gy2 + 3) / 4) -
    Math.floor((gy2 + 99) / 100) +
    Math.floor((gy2 + 399) / 400) +
    gd +
    gDaysInMonth[gm - 1];

  let jy = -1595 + 33 * Math.floor(days / 12053);
  days %= 12053;
  jy += 4 * Math.floor(days / 1461);
  days %= 1461;
  if (days > 365) {
    jy += Math.floor((days - 1) / 365);
    days = (days - 1) % 365;
  }

  let jm: number;
  let jd: number;
  if (days < 186) {
    jm = 1 + Math.floor(days / 31);
    jd = 1 + (days % 31);
  } else {
    jm = 7 + Math.floor((days - 186) / 30);
    jd = 1 + ((days - 186) % 30);
  }

  return {
    year: jy + 1180,
    month: jm,
    day: jd,
  };
}

export function formatPersianDigits(value: string | number): string {
  const map = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
  return String(value).replace(/\d/g, (d) => map[Number(d)]);
}

export function formatShahanshahiDate(
  isoDate: string,
  locale: LocaleCode,
  includeGregorian = false,
): string {
  const s = gregorianToShahanshahi(isoDate);
  if (locale === 'fa') {
    const label = `${formatPersianDigits(s.day)} ${PERSIAN_MONTHS_FA[s.month - 1]} ${formatPersianDigits(s.year)} شاهنشاهی`;
    return includeGregorian ? `${label} (${isoDate})` : label;
  }
  if (locale === 'ar') {
    const label = `${s.day} ${PERSIAN_MONTHS_AR[s.month - 1]} ${s.year} شاهنشاهية`;
    return includeGregorian ? `${label} (${isoDate})` : label;
  }

  const label = `${s.day} ${PERSIAN_MONTHS_EN[s.month - 1]} ${s.year}`;
  if (!includeGregorian) return label;

  const date = new Date(`${isoDate.split('T')[0]}T12:00:00Z`);
  const greg = new Intl.DateTimeFormat(locale, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(date);
  return `${label} (${greg})`;
}

export function formatCurrency(amount: number, currency: 'USD' | 'EUR' | 'IRR', locale: LocaleCode): string {
  const intlLocale = locale === 'fa' ? 'fa-IR' : locale === 'ar' ? 'ar-EG' : locale;
  if (currency === 'IRR') {
    return new Intl.NumberFormat(intlLocale, {
      maximumFractionDigits: 0,
    }).format(amount) + (locale === 'fa' ? ' تومان' : ' Toman');
  }
  return new Intl.NumberFormat(intlLocale, {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}
