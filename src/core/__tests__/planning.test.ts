import { it, expect } from 'vitest';
import { suggestUse } from '../advice';
import { emptyData } from '../types';
import { sampleData } from '../sample';
import { single, transfer } from '../accounts';
import { decode } from '../schema';
import { backupJson } from '../exporter';
import { buildForecast } from '../forecast';
import { addOneTime, recordUse } from '../actions';
import { total } from '../money';
const day = '2026-12-19';
it.each(['interest', 'smallest', 'emergency', 'balanced', 'custom'] as const)('allocates cents once with %s', (strategy) => {
  const a = sampleData(day);
  a.settings.strategy = strategy;
  a.settings.priority = ['Emergency fund'];
  const { items } = suggestUse(a, 1340.19, day);
  expect(total(items.map((i) => i.amount))).toBe(1340.19);
  if (strategy === 'emergency' || strategy === 'custom') expect(items[0].name).toBe('Emergency fund');
  if (strategy === 'interest') expect(items[0].name).toContain('Visa');
});
it('records savings even on an empty plan', () => {
  const d = emptyData();
  const a = recordUse(d, suggestUse(d, 55, day).items, day);
  expect(a.savings.accounts[0].balance).toBe(55);
});
it('migrates v1 and preserves both sides of a transfer through backup', () => {
  const p = decode(backupJson(sampleData(day)));
  p.accounts.push(emptyData());
  const b = transfer(p, 1, 250.37, day);
  expect(b.accounts.map((a) => a.balance.amount)).toEqual([3949.63, 250.37]);
  expect(decode(backupJson(b))).toEqual(b);
  expect(p.accounts[0].balance.amount).toBe(4200);
});
it('rejects invalid nested dates, settings and active account indices', () => {
  const p = single(sampleData(day));
  expect(() => decode(backupJson({ ...p, active: 1 }))).toThrow();
  p.accounts[0].settings.horizonDays = 0;
  expect(() => decode(backupJson(p))).toThrow();
  p.accounts[0].settings.horizonDays = 90;
  p.accounts[0].incomes[0].cadence = { kind: 'once', date: '2027-02-29' };
  expect(() => decode(backupJson(p))).toThrow();
});
it('a scenario leaves the source plan untouched and preserves cents', () => {
  const d = emptyData();
  d.balance = { amount: 2000.2, asOf: day + 'T09:00:00' };
  const f = buildForecast(addOneTime(d, 'test', -750.13, day), day);
  expect(f.safeToUse).toBe(750.07);
  expect(f.safeUntil).toBeNull();
  expect(d.oneTimes).toEqual([]);
});
