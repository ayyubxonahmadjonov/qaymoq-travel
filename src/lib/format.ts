import type { Lang, Tour } from './types';

const MONTHS: Record<Lang, string[]> = {
  uz: ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'],
  ru: ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'],
};
const MONTHS_SHORT: Record<Lang, string[]> = {
  uz: ['yan', 'fev', 'mar', 'apr', 'may', 'iyn', 'iyl', 'avg', 'sen', 'okt', 'noy', 'dek'],
  ru: ['янв', 'фев', 'мар', 'апр', 'мая', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'],
};
const WEEKDAYS: Record<Lang, string[]> = {
  uz: ['yakshanba', 'dushanba', 'seshanba', 'chorshanba', 'payshanba', 'juma', 'shanba'],
  ru: ['воскресенье', 'понедельник', 'вторник', 'среда', 'четверг', 'пятница', 'суббота'],
};

export interface DateParts { y: number; m: number; d: number; }

export function parseDate(s: string | undefined): DateParts | null {
  if (!s) return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s.trim());
  if (!m) return null;
  return { y: +m[1], m: +m[2], d: +m[3] };
}

/** Today's date in Tashkent (UTC+5, no DST) as YYYY-MM-DD. */
export function todayTashkent(now = new Date()): string {
  const t = new Date(now.getTime() + 5 * 3600_000);
  return t.toISOString().slice(0, 10);
}

/** Milliseconds timestamp of a date + HH:MM in Tashkent time. */
export function tashkentTime(date: string, time = '00:00'): number {
  const p = parseDate(date);
  if (!p) return NaN;
  const [hh, mm] = (time || '00:00').split(':').map((x) => parseInt(x, 10) || 0);
  return Date.UTC(p.y, p.m - 1, p.d, hh - 5, mm);
}

function weekday(p: DateParts): number {
  return new Date(Date.UTC(p.y, p.m - 1, p.d)).getUTCDay();
}

export function fmtDay(date: string): string {
  const p = parseDate(date);
  return p ? String(p.d) : '';
}

export function fmtMonthShort(date: string, lang: Lang): string {
  const p = parseDate(date);
  return p ? MONTHS_SHORT[lang][p.m - 1] : '';
}

export function fmtWeekday(date: string, lang: Lang): string {
  const p = parseDate(date);
  return p ? WEEKDAYS[lang][weekday(p)] : '';
}

/** "27-dekabr, yakshanba" / "27 декабря, воскресенье"; ranges "3–4-yanvar". */
export function fmtDateLong(tour: Pick<Tour, 'date' | 'endDate'>, lang: Lang): string {
  const a = parseDate(tour.date);
  if (!a) return '';
  const b = parseDate(tour.endDate);
  const sep = lang === 'uz' ? '-' : ' ';
  if (b && (b.y !== a.y || b.m !== a.m || b.d !== a.d)) {
    if (b.m === a.m && b.y === a.y) return `${a.d}–${b.d}${sep}${MONTHS[lang][a.m - 1]}`;
    return `${a.d}${sep}${MONTHS[lang][a.m - 1]} – ${b.d}${sep}${MONTHS[lang][b.m - 1]}`;
  }
  return `${a.d}${sep}${MONTHS[lang][a.m - 1]}, ${WEEKDAYS[lang][weekday(a)]}`;
}

export function fmtPrice(n: number): string {
  if (!Number.isFinite(n)) return '';
  return Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '\u202f');
}

export function daysBetween(fromDate: string, toDate: string): number {
  return Math.round((tashkentTime(toDate) - tashkentTime(fromDate)) / 86_400_000);
}

export function escapeHtml(s: unknown): string {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
}

/** Plain text with blank-line paragraphs and single line breaks -> safe HTML. */
export function textToHtml(s: string): string {
  return String(s || '')
    .trim()
    .split(/\n{2,}/)
    .filter(Boolean)
    .map((p) => `<p>${escapeHtml(p).replace(/\n/g, '<br>')}</p>`)
    .join('');
}

export function hashString(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
