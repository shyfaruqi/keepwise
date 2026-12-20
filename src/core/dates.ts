// Plain calendar dates as 'YYYY-MM-DD' strings, always in the phone's local time.
// Keeping dates as strings avoids time-zone bugs where a bill "moves" a day.

export type ISODate = string;

export function toISO(d: Date): ISODate {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function fromISO(s: ISODate): Date {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function today(): ISODate {
  return toISO(new Date());
}

export function addDays(s: ISODate, n: number): ISODate {
  const d = fromISO(s);
  d.setDate(d.getDate() + n);
  return toISO(d);
}

export function daysBetween(a: ISODate, b: ISODate): number {
  const ms = fromISO(b).getTime() - fromISO(a).getTime();
  return Math.round(ms / 86400000);
}

export function daysInMonth(year: number, month0: number): number {
  return new Date(year, month0 + 1, 0).getDate();
}

/** A day-of-month clamped to the month's length (the 31st becomes the 30th or 28th). */
export function dateInMonth(year: number, month0: number, day: number): ISODate {
  return toISO(new Date(year, month0, Math.min(day, daysInMonth(year, month0))));
}

export function addMonths(s: ISODate, n: number): ISODate {
  const d = fromISO(s);
  const day = d.getDate();
  const target = new Date(d.getFullYear(), d.getMonth() + n, 1);
  return dateInMonth(target.getFullYear(), target.getMonth(), day);
}

export function weekday(s: ISODate): number {
  return fromISO(s).getDay();
}

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTHS_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export function fmtShort(s: ISODate): string {
  const d = fromISO(s);
  return `${MONTHS[d.getMonth()]} ${d.getDate()}`;
}

export function fmtDay(s: ISODate): string {
  const d = fromISO(s);
  return `${DAYS[d.getDay()]}, ${MONTHS[d.getMonth()]} ${d.getDate()}`;
}

export function fmtMonthYear(s: ISODate): string {
  const d = fromISO(s);
  return `${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

export function fmtLong(s: ISODate): string {
  const d = fromISO(s);
  return `${['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][d.getDay()]}, ${MONTHS_LONG[d.getMonth()]} ${d.getDate()}`;
}

export function monthName(month0: number): string {
  return MONTHS[month0];
}

export function dayName(s: ISODate): string {
  return DAYS[weekday(s)];
}
