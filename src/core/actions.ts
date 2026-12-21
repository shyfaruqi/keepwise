// Pure changes to the data. The app's store calls these; tests can too.
import { paymentKey, scheduledEvents } from './forecast';
import { total } from './money';
import { toISO, addDays, type ISODate } from './dates';
import { savingsTotal } from './advice';
import { occurrences } from './schedule';
import type { CreditCard, KeepwiseData, LedgerEntry, Loan, Payment, PaymentKind, TargetType } from './types';

let counter = 0;
export const newId = (prefix = 'id') => `${prefix}-${Date.now().toString(36)}-${(counter++).toString(36)}`;

const clone = (d: KeepwiseData): KeepwiseData => JSON.parse(JSON.stringify(d));

function log(d: KeepwiseData, e: Omit<LedgerEntry, 'id'>) {
  d.ledger.push({ id: newId('l'), ...e });
}

export function setBalance(data: KeepwiseData, amount: number, todayISO: ISODate, clearedPending: string[]): KeepwiseData {
  const d = clone(rollForward(data, todayISO));
  const prev = d.balance.amount;
  d.balance = { amount, asOf: toISO(new Date()) === todayISO ? new Date().toISOString() : todayISO + 'T12:00:00' };
  for (const p of d.payments) if (clearedPending.includes(p.id)) p.cleared = true;
  log(d, {
    date: todayISO,
    kind: 'balance',
    label: 'Balance updated',
    amount: 0,
    putToWork: 0,
    note: `From $${prev.toFixed(2)} to $${amount.toFixed(2)}`,
  });
  return d;
}

export function markPaid(
  data: KeepwiseData,
  p: {
    targetType: TargetType;
    targetId: string;
    dueDate: ISODate;
    amount: number;
    paidOn: ISODate;
    cleared: boolean;
    kind?: PaymentKind;
    label: string;
  },
): KeepwiseData {
  const d = clone(data);
  const key = paymentKey(p.targetType, p.targetId, p.dueDate);
  const existing = d.obligations?.find((e) => e.key === key);
  const event = existing ?? scheduledEvents(d, addDays(p.dueDate, -3), addDays(p.dueDate, 3)).find((e) => e.key === key);
  if (event && !existing) (d.obligations ??= []).push(event);
  const incoming = p.targetType === 'income' || (event?.amount ?? 0) > 0;
  const prior = total(d.payments.filter((x) => paymentKey(x.targetType, x.targetId, x.dueDate) === key).map((x) => x.amount));
  const pay: Payment = {
    label: p.label,
    incoming,
    id: newId('p'),
    targetType: p.targetType,
    targetId: p.targetId,
    dueDate: p.dueDate,
    amount: p.amount,
    paidOn: p.paidOn,
    cleared: p.cleared,
    kind: p.kind ?? 'regular',
  };
  d.payments.push(pay);
  let putToWork = 0;
  if (p.targetType === 'card') {
    const c = d.cards.find((x) => x.id === p.targetId);
    if (c) {
      putToWork = Math.max(0, p.amount - c.minimum);
      applyCardPayment(c, p.amount);
    }
  }
  if (p.targetType === 'loan') {
    const l = d.loans.find((x) => x.id === p.targetId);
    if (l) {
      putToWork = Math.max(0, p.amount - l.payment);
      const cumulative = total([prior, p.amount]);
      if (prior < l.payment && cumulative >= l.payment) applyLoanPayment(l, cumulative);
    }
  }
  const note = p.targetType === 'card' ? kindNote(pay.kind) : undefined;
  log(d, {
    date: p.paidOn,
    kind: p.targetType === 'oneTime' ? 'oneTime' : p.targetType === 'income' ? 'income' : p.targetType,
    label: p.label,
    amount: incoming ? p.amount : -p.amount,
    putToWork,
    note,
  });
  return d;
}

function kindNote(k: PaymentKind) {
  return k === 'minimum'
    ? 'Minimum'
    : k === 'statement'
      ? 'Statement, paid in full'
      : k === 'full'
        ? 'Full balance'
        : 'Custom amount';
}

export function applyCardPayment(c: CreditCard, amount: number) {
  c.statementBalance = Math.max(0, round(c.statementBalance - amount));
  c.fullBalance = Math.max(0, round(c.fullBalance - amount));
}

export function applyLoanPayment(l: Loan, amount: number) {
  const interest = (l.balance * l.apr) / 100 / 12;
  l.balance = Math.max(0, round(l.balance - Math.max(0, amount - interest)));
  if (amount >= l.payment) l.paymentsLeft = Math.max(0, l.paymentsLeft - 1);
  // An extra payment shortens the loan.
  if (l.balance <= 0) l.paymentsLeft = 0;
}

/** Autopay loan payments that came due since we last looked count down by themselves. */
export function rollForward(data: KeepwiseData, todayISO: ISODate): KeepwiseData {
  let changed = false;
  const d = clone(data);
  const start = d.trackedFrom ?? addDays(toISO(new Date(d.balance.asOf)), 1);
  if (start < todayISO) {
    const frozen = new Map((d.obligations ?? []).map((e) => [e.key, e]));
    for (const event of scheduledEvents(d, start, addDays(todayISO, -1))) {
      if (!frozen.has(event.key)) frozen.set(event.key, event);
    }
    d.obligations = [...frozen.values()];
    d.trackedFrom = todayISO;
    changed = true;
  } else if (!d.trackedFrom) {
    d.trackedFrom = todayISO;
    changed = true;
  }
  for (const l of d.loans) {
    const since = l.countedThrough ?? addDays(start, -1);
    const dues = occurrences({ kind: 'monthly', day: l.dueDay }, addDays(since, 1), addDays(todayISO, -1));
    for (const due of dues) {
      if (d.payments.some((p) => p.targetType === 'loan' && p.targetId === l.id && p.dueDate === due)) continue;
      if (l.paymentsLeft > 0) applyLoanPayment(l, l.payment);
      changed = true;
    }
    if (addDays(todayISO, -1) > since) {
      l.countedThrough = addDays(todayISO, -1);
      changed = true;
    }
  }
  const month = todayISO.slice(0, 7);
  const saved = savingsTotal(d);
  const snap = d.savings.history.find((h) => h.month === month);
  if (!snap) {
    d.savings.history.push({ month, total: saved });
    changed = true;
  } else if (snap.total !== saved) {
    snap.total = saved;
    changed = true;
  }
  return changed ? d : data;
}

export function addOneTime(data: KeepwiseData, name: string, amount: number, date: ISODate): KeepwiseData {
  const d = clone(data);
  d.oneTimes.push({ id: newId('o'), name, amount, date });
  return d;
}

type Collection = 'bills' | 'cards' | 'loans' | 'incomes' | 'oneTimes';
export function upsert<K extends Collection>(data: KeepwiseData, key: K, item: KeepwiseData[K][number]): KeepwiseData {
  const d = clone(data);
  const list = d[key] as { id: string }[];
  const i = list.findIndex((x) => x.id === (item as { id: string }).id);
  if (i >= 0) list[i] = item as { id: string };
  else list.push(item as { id: string });
  return d;
}

export function remove(data: KeepwiseData, key: Collection, id: string): KeepwiseData {
  const d = clone(data);
  (d[key] as { id: string }[]) = (d[key] as { id: string }[]).filter((x) => x.id !== id);
  // Deleting a schedule must never cancel a pending bank debit.
  return d;
}

/** Record money you moved to cards, loans or savings from Use my free money. */
export function recordUse(
  data: KeepwiseData,
  items: { targetType: 'card' | 'loan' | 'goal' | 'savings'; targetId: string; name: string; amount: number }[],
  todayISO: ISODate,
): KeepwiseData {
  const d = clone(data);
  if (!d.savings.accounts.length && items.some((i) => ['goal', 'savings'].includes(i.targetType) && i.amount > 0)) {
    d.savings.accounts.push({ id: newId('s'), name: 'Savings', balance: 0, apr: 0 });
  }
  for (const it of items) {
    if (it.amount <= 0) continue;
    if (it.targetType === 'card') {
      const c = d.cards.find((x) => x.id === it.targetId);
      if (c) applyCardPayment(c, it.amount);
    } else if (it.targetType === 'loan') {
      const l = d.loans.find((x) => x.id === it.targetId);
      if (l) {
        l.balance = total([l.balance, -it.amount]);
        if (l.balance <= 0) {
          l.balance = 0;
          l.paymentsLeft = 0;
        }
      }
    } else if (it.targetType === 'goal') {
      const g = d.savings.goals.find((x) => x.id === it.targetId);
      if (g) g.saved = round(g.saved + it.amount);
      const a = [...d.savings.accounts].sort((x, y) => y.apr - x.apr)[0];
      if (a) a.balance = round(a.balance + it.amount);
    } else {
      const a = d.savings.accounts.find((x) => x.id === it.targetId) ?? [...d.savings.accounts].sort((x, y) => y.apr - x.apr)[0];
      if (a) a.balance = round(a.balance + it.amount);
    }
    // It leaves checking now: a one-time item today, already counted as paid.
    const id = newId('o');
    d.oneTimes.push({ id, name: it.name, amount: -it.amount, date: todayISO });
    d.payments.push({
      id: newId('p'),
      targetType: 'oneTime',
      targetId: id,
      label: it.name,
      dueDate: todayISO,
      amount: it.amount,
      paidOn: todayISO,
      cleared: false,
      kind: 'regular',
    });
    log(d, {
      date: todayISO,
      kind: it.targetType === 'goal' ? 'savings' : it.targetType,
      label: it.name,
      amount: -it.amount,
      putToWork: it.amount,
    });
  }
  return d;
}

const round = (n: number) => Math.round(n * 100) / 100;
