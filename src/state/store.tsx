import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, type ReactNode, useContext, useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { useSyncExternalStoreWithSelector } from 'use-sync-external-store/with-selector';
import { single } from '../core/accounts';
import { rollForward } from '../core/actions';
import { today } from '../core/dates';
import { buildForecast } from '../core/forecast';
import { decode, portfolioSchema, type Portfolio } from '../core/schema';
import { sampleData } from '../core/sample';
import type { KeepwiseData } from '../core/types';
import { commit, readPlan } from './database';
import { schedule } from './reminders';

function createStore() {
  const listeners = new Set<() => void>();
  let revision = 0;
  let purge = false;
  let cleanupLegacy = false;
  let actual = single();
  let previous: string | null = null;
  let busy = false;
  let loaded = false;
  let draft: Portfolio | undefined;
  let failure = '';
  let reminderError = '';
  let date = today();
  let demo: Portfolio | undefined;
  let cached: KeepwiseData | undefined;
  let cachedDate = '';
  let forecast = buildForecast(actual.accounts[0], date);
  function snapshot() {
    // Only surface a new balance after the database acknowledges its revision.
    // Keep the draft private for retries and for composing queued edits.
    const portfolio = demo ?? actual;
    const data = portfolio.accounts[portfolio.active];
    if (cached !== data || cachedDate !== date) {
      forecast = buildForecast(data, date);
      cached = data;
      cachedDate = date;
    }
    return {
      ready: loaded,
      saving: busy,
      failure,
      unsaved: !!draft,
      reminderError,
      recoverable: !!previous,
      recoverFile,
      portfolio,
      data,
      forecast,
      todayISO: date,
      update,
      erase,
      change,
      restore,
      retry,
      recover,
      demo: !!demo,
      toggleDemo,
    };
  }
  let state = snapshot();
  function notify() {
    state = snapshot();
    listeners.forEach((fn) => fn());
  }
  function toggleDemo() {
    demo = demo ? undefined : single(sampleData(date));
    notify();
  }
  function refresh(p: Portfolio): Portfolio {
    const accounts = p.accounts.map((a) => rollForward(a, date));
    return accounts.some((a, i) => p.accounts[i] !== a) ? { ...p, accounts } : p;
  }
  async function load() {
    if (busy || loaded) return;
    busy = true;
    failure = '';
    notify();
    try {
      const row = await readPlan();
      revision = row.revision;
      previous = row.previous;
      const raw = row.body ?? (await AsyncStorage.getItem('keepwise:data:v1'));
      const original = raw === null ? single() : decode(raw);
      actual = refresh(original);
      loaded = true;
      if (original !== actual || row.body === null) draft = actual;
      cleanupLegacy = row.body === null && raw !== null;
    } catch {
      failure = 'Could not read your plan. Your stored data has been left intact.';
    } finally {
      busy = false;
      notify();
    }
    if (loaded) void save();
  }
  // One writer. Edits during an in-flight write are included in the next revision.
  async function save() {
    if (busy || !loaded || failure) return;
    busy = true;
    notify();
    try {
      while (draft) {
        const next = draft;
        const body = JSON.stringify(portfolioSchema.parse(next));
        const clearPrevious = purge;
        await commit(revision, body, clearPrevious);
        if (clearPrevious) {
          purge = false;
          cleanupLegacy = true;
        }
        previous = clearPrevious || !revision ? null : JSON.stringify(actual);
        actual = next;
        revision++;
        if (draft === next) draft = undefined;
      }
      if (cleanupLegacy) {
        try {
          await AsyncStorage.removeItem('keepwise:data:v1');
          cleanupLegacy = false;
        } catch {
          failure = 'Plan saved. Could not remove the older local copy. Retry cleanup.';
        }
      }
      void schedule(actual, date)
        .then(() => {
          reminderError = '';
          notify();
        })
        .catch(() => {
          reminderError = 'Check notification permissions. Reminders could not be scheduled.';
          notify();
        });
    } catch (error) {
      failure =
        error instanceof Error && error.message.startsWith('Plan changed')
          ? error.message
          : 'Changes are not saved. Keep this window open and retry.';
    } finally {
      busy = false;
      notify();
      if (draft && !failure) void save();
    }
  }
  function change(fn: (p: Portfolio) => Portfolio) {
    if (!loaded || failure) return;
    const current = demo ?? draft ?? actual;
    const next = fn(current);
    if (next === current) return;
    if (demo) demo = next;
    else draft = next;
    notify();
    if (!demo) void save();
  }
  function restore(p: Portfolio) {
    change(() => refresh(p));
  }
  function erase() {
    if (failure) return;
    if (!demo) purge = true;
    restore(single());
  }
  function update(fn: (d: KeepwiseData, t: string) => KeepwiseData) {
    change((p) => ({ ...p, accounts: p.accounts.map((a, i) => (i === p.active ? fn(a, date) : a)) }));
  }
  function retry() {
    failure = '';
    if (loaded) void save();
    else void load();
  }
  function recoverFile(portfolio: Portfolio) {
    if (loaded || busy) return;
    loaded = true;
    failure = '';
    restore(portfolio);
  }
  function recover() {
    if (!previous || busy) return;
    try {
      const recovered = decode(previous);
      loaded = true;
      failure = '';
      restore(recovered);
    } catch {
      failure = 'Previous data could not be read. No changes made.';
      notify();
    }
  }
  function tick() {
    if (!loaded || date === today()) return;
    date = today();
    change(refresh);
  }
  return {
    load,
    tick,
    get: () => state,
    subscribe: (fn: () => void) => {
      listeners.add(fn);
      return () => {
        listeners.delete(fn);
      };
    },
  };
}
type Engine = ReturnType<typeof createStore>;
type State = ReturnType<Engine['get']>;
const Ctx = createContext<Engine | null>(null);
export function StoreProvider({ children }: { children: ReactNode }) {
  const [store] = useState(createStore);
  useEffect(() => {
    void store.load();
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') store.tick();
    });
    const timer = setInterval(store.tick, 30000);
    return () => {
      sub.remove();
      clearInterval(timer);
    };
  }, [store]);
  return <Ctx.Provider value={store}>{children}</Ctx.Provider>;
}
export function usePlan<T>(select: (state: State) => T) {
  const store = useContext(Ctx);
  if (!store) throw new Error('Missing store');
  return useSyncExternalStoreWithSelector(store.subscribe, store.get, store.get, select);
}
export function useStore() {
  return usePlan((s) => s);
}
