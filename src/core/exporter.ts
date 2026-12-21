import { schema, type Portfolio } from './schema';
import { savingsTotal } from './advice';
import { periodBounds, plannedCardPayment } from './forecast';
import { cadenceLabel } from './schedule';
import type { KeepwiseData } from './types';
import { buildXlsx, type Sheet, toCsv } from './xlsx';

/** The workbook saved with every backup: one tab per kind of thing, plus a summary. */
export function workbookSheets(data: KeepwiseData): Sheet[] {
  const halves = new Map<string, { start: string; end: string; moneyIn: number; moneyOut: number; putToWork: number }>();
  for (const e of data.ledger) {
    if (e.kind === 'balance') continue;
    const b = periodBounds(e.date, data.settings.splitDay, 'half');
    const h = halves.get(b.start) ?? { start: b.start, end: b.end, moneyIn: 0, moneyOut: 0, putToWork: 0 };
    if (e.amount > 0) h.moneyIn += e.amount;
    else h.moneyOut += -e.amount;
    h.putToWork += e.putToWork;
    halves.set(b.start, h);
  }
  const summary = [...halves.values()].sort((a, b) => (a.start < b.start ? 1 : -1));

  return [
    {
      name: 'Summary',
      widths: [14, 14, 14, 14, 16],
      money: [2, 3, 4],
      rows: [
        ['From', 'To', 'Money in', 'Money out', 'Put to work'],
        ...summary.map((h) => [h.start, h.end, h.moneyIn, h.moneyOut, h.putToWork]),
      ],
    },
    {
      name: 'Bills',
      widths: [24, 12, 22, 10, 10],
      money: [1],
      rows: [
        ['Bill', 'Amount', 'When', 'Autopay', 'Estimate'],
        ...data.bills.map((b) => [
          b.name,
          b.amount,
          cadenceLabel(b.cadence),
          b.autopay ? 'Yes' : 'No',
          b.estimate ? 'Yes' : 'No',
        ]),
      ],
    },
    {
      name: 'Cards',
      widths: [18, 10, 16, 14, 12, 10, 14, 16],
      money: [2, 3, 4, 6],
      rows: [
        ['Card', 'APR %', 'Statement balance', 'Full balance', 'Minimum', 'Due day', 'Planned payment', 'Promo until'],
        ...data.cards.map((c) => [
          c.name,
          c.apr,
          c.statementBalance,
          c.fullBalance,
          c.minimum,
          c.dueDay,
          plannedCardPayment(c),
          c.promoUntil ?? '',
        ]),
      ],
    },
    {
      name: 'Card payments',
      widths: [14, 18, 12, 14, 12],
      money: [2],
      rows: [
        ['Paid on', 'Card', 'Amount', 'Type', 'Cleared'],
        ...data.payments
          .filter((p) => p.targetType === 'card')
          .sort((a, b) => (a.paidOn < b.paidOn ? 1 : -1))
          .map((p) => [
            p.paidOn,
            data.cards.find((c) => c.id === p.targetId)?.name ?? p.targetId,
            p.amount,
            p.kind,
            p.cleared ? 'Yes' : 'Not yet',
          ]),
        ...data.ledger.filter((e) => e.kind === 'card').map((e) => [e.date, e.label, -e.amount, e.note ?? '', 'Yes']),
      ],
    },
    {
      name: 'Paychecks',
      widths: [22, 12, 18, 14, 14],
      money: [1, 4],
      rows: [
        ['Paycheck', 'Amount', 'How often', 'Change from', 'Changes to'],
        ...data.incomes.flatMap((i) => [
          [i.name, i.amount, cadenceLabel(i.cadence), '', ''] as (string | number)[],
          ...i.changes.map((c) => ['', '', '', c.from, c.amount]),
        ]),
      ],
    },
    {
      name: 'Savings',
      widths: [24, 14, 14, 14],
      money: [1, 2, 3],
      rows: [
        ['Account or goal', 'Balance or saved', 'Target', 'Monthly'],
        ...data.savings.accounts.map((a) => [`${a.name} (${a.apr}%)`, a.balance, '', '']),
        ...data.savings.goals.map((g) => [g.name, g.saved, g.target, g.monthly]),
        ['Total in savings', savingsTotal(data), '', ''],
      ],
    },
    {
      name: 'History',
      widths: [12, 12, 26, 12, 14, 24],
      money: [3, 4],
      rows: [
        ['Date', 'Type', 'What', 'Amount', 'Put to work', 'Note'],
        ...[...data.ledger]
          .sort((a, b) => (a.date < b.date ? 1 : -1))
          .map((e) => [e.date, e.kind, e.label, e.amount, e.putToWork || '', e.note ?? '']),
      ],
    },
  ];
}

export function buildWorkbook(data: KeepwiseData): Uint8Array {
  return buildXlsx(workbookSheets(data));
}

export function historyCsv(data: KeepwiseData): string {
  const sheet = workbookSheets(data).find((s) => s.name === 'History')!;
  return toCsv(sheet.rows);
}

/** The real backup: everything, as JSON. Restore always uses this, never the spreadsheet. */
export function backupJson(data: KeepwiseData | Portfolio): string {
  return JSON.stringify({ app: 'keepwise', exportedAt: new Date().toISOString(), data }, null, 2);
}

export function parseBackup(text: string): KeepwiseData {
  const parsed = JSON.parse(text);
  const data = parsed?.app === 'keepwise' ? parsed.data : parsed;
  const result = schema.safeParse(data);
  if (!result.success) throw new Error('This file is not a Keepwise backup.');
  return result.data;
}
