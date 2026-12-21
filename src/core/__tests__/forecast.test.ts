import { describe, expect, it } from 'vitest';
import { buildForecast, incomeAmountOn, interestCost } from '../forecast';
import { occurrences, shiftForWeekend } from '../schedule';
import { sampleData } from '../sample';
import { suggestUse, loanEndDate } from '../advice';
import type { KeepwiseData } from '../types';

const TODAY = '2026-12-19'; // a Saturday

function sample(): KeepwiseData {
  const d = sampleData(TODAY);
  d.balance.asOf = '2026-12-19T14:40:00';
  return d;
}

describe('schedules', () => {
  it('finds every-2-weeks paydays from an anchor in the future', () => {
    expect(occurrences({ kind: 'biweekly', anchor: '2027-01-08' }, '2026-12-19', '2027-02-10')).toEqual([
      '2026-12-25',
      '2027-01-08',
      '2027-01-22',
      '2027-02-05',
    ]);
  });
  it('clamps the 31st to short months', () => {
    expect(occurrences({ kind: 'monthly', day: 31 }, '2027-02-01', '2027-02-28')).toEqual(['2027-02-28']);
  });
  it('moves a Saturday payday to Friday', () => {
    expect(shiftForWeekend('2027-05-15', 'before')).toBe('2027-05-14');
  });
});

describe('the mockup example', () => {
  const data = sample();
  // The sample anchors paydays on Jan 8, so Dec 25 is a payday too. Remove it to match the mockup's simpler story.
  data.incomes[0].cadence = { kind: 'biweekly', anchor: '2027-01-08' };
  data.payments.push({
    id: 'x',
    targetType: 'income',
    targetId: 'you',
    dueDate: '2026-12-25',
    amount: 0.01,
    paidOn: TODAY,
    cleared: true,
    kind: 'regular',
  });
  const f = buildForecast(data, TODAY);

  it('finds the lowest point after the mortgage', () => {
    expect(f.lowest).toEqual({ amount: 1840, date: '2027-01-01' });
  });
  it('gives $1,340 safe to use until payday Jan 8', () => {
    expect(f.safeToUse).toBe(1340);
    expect(f.safeUntil).toBe('2027-01-08');
    expect(f.keep).toBe(2860);
  });
  it('lists the bills to keep money for', () => {
    expect(f.keepItems.map((e) => [e.label, -e.amount])).toEqual([
      ['Internet', 80],
      ['Power', 180],
      ['Mortgage', 2100],
    ]);
  });
  it('builds half-months', () => {
    const [dec, jan1] = f.periods;
    expect([dec.label, dec.moneyOut, dec.endBalance]).toEqual(['Dec 19 to 31', 260, 3940]);
    expect([jan1.label, jan1.moneyIn, jan1.moneyOut, jan1.endBalance]).toEqual(['Jan 1 to 15', 6900, 3852, 6988]);
  });
  it('never lets a paycheck raise today’s number', () => {
    expect(f.safeToUse).toBeLessThanOrEqual(f.start - f.floor);
  });
});

describe('paid bills', () => {
  it('drops a paid bill and holds the money until it clears', () => {
    const data = sample();
    data.payments.push({
      id: 'p',
      targetType: 'bill',
      targetId: 'internet',
      dueDate: '2026-12-22',
      amount: 80,
      paidOn: TODAY,
      cleared: false,
      kind: 'regular',
    });
    const f = buildForecast(data, TODAY);
    expect(f.events.find((e) => e.refId === 'internet' && e.due === '2026-12-22')).toBeUndefined();
    expect(f.start).toBe(4120);
  });
  it('keeps the rest of a partly paid bill', () => {
    const data = sample();
    data.payments.push({
      id: 'p',
      targetType: 'bill',
      targetId: 'power',
      dueDate: '2026-12-26',
      amount: 100,
      paidOn: TODAY,
      cleared: true,
      kind: 'regular',
    });
    const f = buildForecast(data, TODAY);
    expect(f.events.find((e) => e.refId === 'power' && e.due === '2026-12-26')?.amount).toBe(-80);
  });
  it('flags a manual bill that came due after the last balance update', () => {
    const data = sample();
    data.balance.asOf = '2026-12-20T09:00:00';
    const f = buildForecast(data, '2026-12-27');
    const power = f.events.find((e) => e.refId === 'power' && e.overdue);
    expect(power?.date).toBe('2026-12-27');
  });
});

describe('cards and pay changes', () => {
  it('uses the dated paycheck amount', () => {
    const inc = sample().incomes[0];
    expect(incomeAmountOn(inc, '2026-12-25')).toBe(3050);
    expect(incomeAmountOn(inc, '2027-01-08')).toBe(2800);
  });
  it('works out the interest cost of paying only the minimum', () => {
    const visa = sample().cards[0];
    expect(interestCost(visa, 35)).toBe(27);
    expect(interestCost(visa, 1340)).toBe(0);
  });
  it('suggests the 8% car loan before savings and skips the 0% promo card', () => {
    const { items, skipped } = suggestUse(sample(), 1340, TODAY);
    expect(items[0].name).toMatch(/Visa|Car loan/);
    expect(items.some((i) => i.name.startsWith('Car loan'))).toBe(true);
    expect(skipped.join(' ')).toMatch(/Amex/);
    expect(items.reduce((a, i) => a + i.amount, 0)).toBe(1340);
  });
  it('works out when the car loan ends', () => {
    expect(loanEndDate(sample().loans[0], TODAY).slice(0, 7)).toBe('2030-02');
  });
});
