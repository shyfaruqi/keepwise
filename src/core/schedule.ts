import { addDays, addMonths, dateInMonth, daysBetween, fromISO, type ISODate, weekday } from './dates';
import type { Cadence, WeekendRule } from './types';

/** Every date a cadence lands on between from and to (both included), before weekend shifts. */
export function occurrences(c: Cadence, from: ISODate, to: ISODate): ISODate[] {
  const out: ISODate[] = [];
  const push = (d: ISODate) => {
    if (d >= from && d <= to) out.push(d);
  };
  switch (c.kind) {
    case 'once':
      push(c.date);
      break;
    case 'weekly':
    case 'biweekly': {
      const step = c.kind === 'weekly' ? 7 : 14;
      // Jump to the first occurrence on or after `from`.
      // Works whether the anchor is before or after `from`.
      let d = addDays(c.anchor, Math.ceil(daysBetween(c.anchor, from) / step) * step);
      while (d < from) d = addDays(d, step);
      for (; d <= to; d = addDays(d, step)) push(d);
      break;
    }
    case 'monthly':
    case 'semimonthly': {
      const days = c.kind === 'monthly' ? [c.day] : [...c.days].sort((a, b) => a - b);
      const start = fromISO(from);
      let y = start.getFullYear();
      let m = start.getMonth() - 1; // look one month back so weekend shifts into range are kept
      while (dateInMonth(y, m, 1) <= to) {
        for (const day of days) push(dateInMonth(y, m, day));
        m++;
        if (m > 11) {
          m = 0;
          y++;
        }
        if (dateInMonth(y, m, 1) > to) break;
      }
      break;
    }
    case 'quarterly':
    case 'yearly': {
      const step = c.kind === 'quarterly' ? 3 : 12;
      let i = 0;
      while (addMonths(c.anchor, step * i) > from && i > -400) i--;
      let d = addMonths(c.anchor, step * i);
      while (d < from && i < 400) {
        i++;
        d = addMonths(c.anchor, step * i);
      }
      for (; d <= to && i < 400; i++, d = addMonths(c.anchor, step * i)) push(d);
      break;
    }
  }
  return [...new Set(out)].sort();
}

/** Payday on a Saturday usually lands Friday; bills due on a weekend usually stay due. */
export function shiftForWeekend(d: ISODate, rule: WeekendRule): ISODate {
  if (rule === 'none') return d;
  const w = weekday(d);
  if (w === 6) return addDays(d, rule === 'before' ? -1 : 2);
  if (w === 0) return addDays(d, rule === 'before' ? -2 : 1);
  return d;
}

/** Dates in range after weekend shifts. We look a few days past the edges so shifted dates aren't lost. */
export function shiftedOccurrences(c: Cadence, rule: WeekendRule, from: ISODate, to: ISODate): { due: ISODate; on: ISODate }[] {
  return occurrences(c, addDays(from, -3), addDays(to, 3))
    .map((due) => ({ due, on: shiftForWeekend(due, rule) }))
    .filter((o) => o.on >= from && o.on <= to);
}

export function cadenceLabel(c: Cadence): string {
  switch (c.kind) {
    case 'once':
      return 'One time';
    case 'weekly':
      return 'Every week';
    case 'biweekly':
      return 'Every 2 weeks';
    case 'semimonthly':
      return `The ${ordinal(c.days[0])} and ${ordinal(c.days[1])}`;
    case 'monthly':
      return `${cap(ordinal(c.day))} of each month`;
    case 'quarterly':
      return 'Every 3 months';
    case 'yearly':
      return 'Every year';
  }
}

export function ordinal(n: number): string {
  const s = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
}

function cap(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
