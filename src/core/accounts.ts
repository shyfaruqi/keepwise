import { newId } from './actions';
import { total } from './money';
import type { Portfolio } from './schema';
import { emptyData, type KeepwiseData } from './types';

export function single(data: KeepwiseData = emptyData()): Portfolio {
  return { version: 2, active: 0, accounts: [data] };
}
export function transfer(p: Portfolio, to: number, amount: number, date: string): Portfolio {
  if (!p.accounts[to] || to === p.active || !Number.isFinite(amount) || amount <= 0) return p;
  const id = newId('transfer');
  return {
    ...p,
    accounts: p.accounts.map((a, i) => {
      if (i !== to && i !== p.active) return a;
      const other = p.accounts[i === to ? p.active : to];
      const label = (i === to ? 'From ' : 'To ') + (other.accountName ?? 'Checking');
      const delta = i === to ? amount : -amount;
      return {
        ...a,
        balance: { ...a.balance, amount: total([a.balance.amount, delta]) },
        ledger: [...a.ledger, { id, date, label, amount: delta, kind: 'oneTime' as const, putToWork: 0 }],
      };
    }),
  };
}
