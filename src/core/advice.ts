import { addMonths, type ISODate } from './dates';
import { nextDueDate, plannedCardPayment } from './forecast';
import type { KeepwiseData, Loan } from './types';

export interface Suggestion {
  targetType: 'card' | 'loan' | 'goal' | 'savings';
  targetId: string;
  name: string;
  why: string;
  amount: number;
  max: number;
  rate: number;
}

/** The interest rate your savings earns: the best rate among your savings accounts. */
export function savingsRate(data: KeepwiseData): number {
  return data.savings.accounts.reduce((m, a) => Math.max(m, a.apr), 0);
}

export function savingsTotal(data: KeepwiseData): number {
  return data.savings.accounts.reduce((a, s) => a + s.balance, 0);
}

/**
 * Where extra money does the most good, highest interest first:
 * cards with interest (beyond what's already planned), loans that cost more than savings earns,
 * the emergency fund until it reaches its goal, then savings.
 */
export function suggestUse(data: KeepwiseData, amount: number, todayISO: ISODate): { items: Suggestion[]; skipped: string[] } {
  const rate = savingsRate(data);
  const targets: Suggestion[] = [];
  const skipped: string[] = [];

  for (const c of data.cards.filter((c) => c.active)) {
    const left = Math.max(0, c.fullBalance - plannedCardPayment(c));
    const promo = c.promoUntil && todayISO <= c.promoUntil;
    const apr = promo ? (c.promoApr ?? 0) : c.apr;
    if (left <= 0) {
      if (c.fullBalance > 0) skipped.push(`${c.name} is already being paid in full.`);
      continue;
    }
    if (apr <= rate) {
      skipped.push(promo ? `${c.name} is skipped: its ${apr}% promo runs to ${monthYear(c.promoUntil!)}.` : `${c.name} costs less than your savings earns.`);
      continue;
    }
    targets.push({ targetType: 'card', targetId: c.id, name: `${c.name}, extra payment`, why: `${apr}% card interest is the most expensive money you owe.`, amount: 0, max: left, rate: apr });
  }

  for (const l of data.loans) {
    if (l.balance <= 0) continue;
    if (l.apr <= rate) {
      skipped.push(`${l.name} at ${l.apr}% costs less than your savings earns (${rate}%).`);
      continue;
    }
    const sooner = monthsSaved(l, 840);
    targets.push({ targetType: 'loan', targetId: l.id, name: `${l.name}, extra payment`, why: `${l.apr}% loan beats ${rate}% savings.${sooner > 0 ? ' Pays it off sooner.' : ''}`, amount: 0, max: l.balance, rate: l.apr });
  }

  targets.sort((a, b) => b.rate - a.rate);

  const ef = data.savings.goals.find((g) => /emergency/i.test(g.name));
  const efGap = ef ? Math.max(0, ef.target - ef.saved) : Math.max(0, data.settings.emergencyGoal - savingsTotal(data));
  if (efGap > 0) {
    // A starter emergency fund comes before anything but card interest.
    const efTarget: Suggestion = { targetType: ef ? 'goal' : 'savings', targetId: ef?.id ?? 'savings', name: 'Emergency fund', why: `Builds a cushion toward your ${money(ef?.target ?? data.settings.emergencyGoal)} goal.`, amount: 0, max: efGap, rate: rate };
    const firstNonCard = targets.findIndex((t) => t.targetType !== 'card');
    targets.splice(firstNonCard === -1 ? targets.length : firstNonCard + 1, 0, efTarget);
  }
  const acct = data.savings.accounts[0];
  targets.push({ targetType: 'savings', targetId: acct?.id ?? 'savings', name: acct?.name ?? 'Savings', why: rate > 0 ? `Earns ${rate}%.` : 'Kept for later.', amount: 0, max: Number.MAX_SAFE_INTEGER, rate });

  // Fill in order, leaving a third for the next target when there is one, so the split is easy to see and change.
  let left = Math.floor(amount);
  targets.forEach((t, i) => {
    if (left <= 0) return;
    const share = i < targets.length - 1 && targets.length > 1 ? Math.ceil((left * 0.63) / 10) * 10 : left;
    t.amount = Math.min(t.max, share, left);
    left -= t.amount;
  });
  return { items: targets.filter((t) => t.amount > 0 || t.targetType !== 'savings'), skipped };
}

/** Months sooner a loan ends if you pay `extra` once now. */
export function monthsSaved(l: Loan, extra: number): number {
  return Math.max(0, l.paymentsLeft - payoffMonths(Math.max(0, l.balance - extra), l.apr, l.payment));
}

export function payoffMonths(balance: number, apr: number, payment: number): number {
  const r = apr / 100 / 12;
  let b = balance;
  let n = 0;
  while (b > 0.5 && n < 1200) {
    b = b * (1 + r) - payment;
    n++;
  }
  return n;
}

export function loanEndDate(l: Loan, todayISO: ISODate): ISODate {
  return addMonths(nextDueDate(l.dueDay, todayISO), Math.max(0, l.paymentsLeft - 1));
}

function money(n: number) {
  return '$' + Math.round(n).toLocaleString('en-US');
}

function monthYear(d: ISODate) {
  const [y, m] = d.split('-').map(Number);
  return `${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][m - 1]} ${y}`;
}
