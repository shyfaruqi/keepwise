import type { ISODate } from './dates';

/** How often something repeats. */
export type Cadence =
  | { kind: 'once'; date: ISODate }
  | { kind: 'weekly'; anchor: ISODate }
  | { kind: 'biweekly'; anchor: ISODate }
  | { kind: 'semimonthly'; days: [number, number] }
  | { kind: 'monthly'; day: number }
  | { kind: 'quarterly'; anchor: ISODate }
  | { kind: 'yearly'; anchor: ISODate };

/** What to do when a date lands on a weekend. */
export type WeekendRule = 'before' | 'after' | 'none';

export interface PayChange {
  from: ISODate;
  amount: number;
  note?: string;
}

export interface Income {
  id: string;
  name: string;
  amount: number;
  cadence: Cadence;
  /** Dated amount changes, e.g. after the Social Security wage cap. */
  changes: PayChange[];
  weekend: WeekendRule;
}

export interface Bill {
  startDate?: ISODate;
  id: string;
  name: string;
  amount: number;
  cadence: Cadence;
  autopay: boolean;
  estimate: boolean;
  endDate?: ISODate;
  weekend: WeekendRule;
}

export type CardPlan = 'minimum' | 'statement' | 'full' | 'custom';

export interface CreditCard {
  id: string;
  name: string;
  apr: number; // percent, e.g. 24.99
  promoApr?: number;
  promoUntil?: ISODate;
  statementBalance: number;
  fullBalance: number;
  minimum: number;
  dueDay: number;
  plan: CardPlan;
  planAmount?: number;
  active: boolean;
}

export interface Loan {
  id: string;
  name: string;
  apr: number;
  balance: number;
  payment: number;
  dueDay: number;
  paymentsLeft: number;
  totalPayments?: number;
  /** Payments up to this date are already counted in paymentsLeft and balance. */
  countedThrough?: ISODate;
}

export interface OneTimeItem {
  id: string;
  name: string;
  /** Positive is money in, negative is money out. */
  amount: number;
  date: ISODate;
}

export type PaymentKind = 'minimum' | 'statement' | 'full' | 'custom' | 'regular';
export type TargetType = 'bill' | 'card' | 'loan' | 'oneTime' | 'income';

/** A payment you recorded against one scheduled occurrence. */
export interface Payment {
  id: string;
  targetType: TargetType;
  targetId: string;
  /** The due date of the occurrence this pays. */
  dueDate: ISODate;
  amount: number;
  paidOn: ISODate;
  /** True once it shows in your bank balance. Until then Keepwise subtracts it for you. */
  cleared: boolean;
  kind: PaymentKind;
  label?: string;
  incoming?: boolean;
}

export interface SavingsAccount {
  id: string;
  name: string;
  balance: number;
  apr: number;
}

export interface SavingsGoal {
  id: string;
  name: string;
  target: number;
  saved: number;
  monthly: number;
}

export interface SavingsSnapshot {
  month: string; // 'YYYY-MM'
  total: number;
}

export type LedgerKind = 'balance' | 'bill' | 'card' | 'loan' | 'income' | 'oneTime' | 'savings';

/** Everything that happened, kept for History and exports. */
export interface LedgerEntry {
  id: string;
  date: ISODate;
  kind: LedgerKind;
  label: string;
  /** Signed: money in is positive, money out is negative. */
  amount: number;
  /** Money sent to cards above the minimum, loans above the payment, or savings. */
  putToWork: number;
  note?: string;
}

export type GroupBy = 'half' | 'paycheck' | 'month';

export type Strategy = 'interest' | 'smallest' | 'emergency' | 'balanced' | 'custom';
export interface Settings {
  strategy?: Strategy;
  priority?: string[];
  notifications?: boolean;
  safetyFloor: number;
  horizonDays: number;
  groupBy: GroupBy;
  splitDay: number;
  countPaychecks: 'expected' | 'arrived';
  /** Weekly everyday spending from checking, or 0 when cards cover it. */
  weeklySpending: number;
  emergencyGoal: number;
  reminders: { billsDue: boolean; payday: boolean; shortfall: boolean };
  appLock: boolean;
}

export interface KeepwiseData {
  version: 1;
  reviewed?: boolean;
  accountName?: string;
  owner?: string;
  obligations?: import('./forecast').RawEvent[];
  trackedFrom?: ISODate;
  balance: { amount: number; asOf: string };
  incomes: Income[];
  bills: Bill[];
  cards: CreditCard[];
  loans: Loan[];
  oneTimes: OneTimeItem[];
  payments: Payment[];
  savings: { accounts: SavingsAccount[]; goals: SavingsGoal[]; history: SavingsSnapshot[] };
  ledger: LedgerEntry[];
  settings: Settings;
}

export const defaultSettings: Settings = {
  safetyFloor: 500,
  horizonDays: 60,
  groupBy: 'paycheck',
  splitDay: 15,
  countPaychecks: 'expected',
  weeklySpending: 0,
  emergencyGoal: 4000,
  reminders: { billsDue: true, payday: true, shortfall: true },
  appLock: false,
};

export function emptyData(): KeepwiseData {
  return {
    version: 1,
    balance: { amount: 0, asOf: new Date().toISOString() },
    incomes: [],
    bills: [],
    cards: [],
    loans: [],
    oneTimes: [],
    payments: [],
    savings: { accounts: [], goals: [], history: [] },
    ledger: [],
    settings: { ...defaultSettings },
  };
}
