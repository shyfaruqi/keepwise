import { addDays, addMonths, daysBetween, fromISO, type ISODate, toISO } from './dates';
import { nextDueDate } from './forecast';
import { defaultSettings, type KeepwiseData, type LedgerEntry } from './types';

/** Example household used for "Try it with sample data" and in tests. Matches the design mockup. */
export function sampleData(todayISO: ISODate): KeepwiseData {
  const amexDue = nextDueDate(20, todayISO);
  const payments =
    daysBetween(todayISO, amexDue) <= 7
      ? [
          {
            id: 'p-amex',
            targetType: 'card' as const,
            targetId: 'amex',
            dueDate: amexDue,
            amount: 35,
            paidOn: addDays(todayISO, -4),
            cleared: true,
            kind: 'minimum' as const,
          },
        ]
      : [];

  const ledger: LedgerEntry[] = [];
  const putToWork = [900, 650, 1050, 1300, 1500, 1200];
  const d = fromISO(todayISO);
  for (let i = 5; i >= 0; i--) {
    const m = toISO(new Date(d.getFullYear(), d.getMonth() - i, 10));
    ledger.push({
      id: `l-pay1-${i}`,
      date: addDays(m, -2),
      kind: 'income',
      label: 'Your paycheck',
      amount: i >= 2 ? 3050 : 2800,
      putToWork: 0,
    });
    ledger.push({ id: `l-sp-${i}`, date: addDays(m, 5), kind: 'income', label: "Spouse's paycheck", amount: 4100, putToWork: 0 });
    ledger.push({
      id: `l-mort-${i}`,
      date: addMonths(m, 0).slice(0, 8) + '01',
      kind: 'bill',
      label: 'Mortgage',
      amount: -2100,
      putToWork: 0,
    });
    ledger.push({
      id: `l-visa-${i}`,
      date: m,
      kind: 'card',
      label: 'Visa',
      amount: -(1100 + i * 20),
      putToWork: 0,
      note: 'Statement, paid in full',
    });
    ledger.push({
      id: `l-ptw-${i}`,
      date: addDays(m, 6),
      kind: 'savings',
      label: 'Put to work',
      amount: -putToWork[5 - i],
      putToWork: putToWork[5 - i],
    });
  }

  const months = Array.from({ length: 6 }, (_, i) => toISO(new Date(d.getFullYear(), d.getMonth() - 5 + i, 1)).slice(0, 7));
  const totals = [1150, 1400, 1650, 1950, 2250, 2580];

  return {
    version: 1,
    reviewed: true,
    balance: { amount: 4200, asOf: new Date().toISOString() },
    incomes: [
      {
        id: 'you',
        name: 'Your paycheck',
        amount: 2800,
        cadence: { kind: 'biweekly', anchor: '2027-01-08' },
        changes: [
          { from: '2026-10-16', amount: 3050, note: 'Past the Social Security tax cap' },
          { from: '2027-01-01', amount: 2800, note: 'Cap resets, back to usual' },
        ],
        weekend: 'before',
      },
      {
        id: 'spouse',
        name: "Spouse's paycheck",
        amount: 4100,
        cadence: { kind: 'monthly', day: 15 },
        changes: [],
        weekend: 'before',
      },
    ],
    bills: [
      {
        id: 'mortgage',
        name: 'Mortgage',
        amount: 2100,
        cadence: { kind: 'monthly', day: 1 },
        autopay: true,
        estimate: false,
        weekend: 'none',
      },
      {
        id: 'power',
        name: 'Power',
        amount: 180,
        cadence: { kind: 'monthly', day: 26 },
        autopay: false,
        estimate: true,
        weekend: 'none',
      },
      {
        id: 'internet',
        name: 'Internet',
        amount: 80,
        cadence: { kind: 'monthly', day: 22 },
        autopay: true,
        estimate: false,
        weekend: 'none',
      },
    ],
    cards: [
      {
        id: 'visa',
        name: 'Visa',
        apr: 24.99,
        statementBalance: 1340,
        fullBalance: 1610,
        minimum: 35,
        dueDay: 10,
        plan: 'statement',
        active: true,
      },
      {
        id: 'amex',
        name: 'Amex',
        apr: 22.99,
        promoApr: 0,
        promoUntil: '2027-03-31',
        statementBalance: 2400,
        fullBalance: 2400,
        minimum: 35,
        dueDay: 20,
        plan: 'minimum',
        active: true,
      },
    ],
    loans: [
      { id: 'car', name: 'Car loan', apr: 8, balance: 14800, payment: 412, dueDay: 12, paymentsLeft: 38, totalPayments: 60 },
    ],
    oneTimes: [],
    payments,
    savings: {
      accounts: [{ id: 'hys', name: 'High-yield savings', balance: 2580, apr: 4 }],
      goals: [
        { id: 'ef', name: 'Emergency fund', target: 4000, saved: 1980, monthly: 500 },
        { id: 'ins', name: 'Car insurance (June)', target: 1200, saved: 600, monthly: 100 },
      ],
      history: months.map((month, i) => ({ month, total: totals[i] })),
    },
    ledger,
    settings: { ...defaultSettings, groupBy: 'half' },
  };
}
