import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { rollForward } from '../core/actions';
import { today } from '../core/dates';
import { buildForecast, type Forecast } from '../core/forecast';
import { emptyData, type KeepwiseData } from '../core/types';

const KEY = 'keepwise:data:v1';

interface Store {
  ready: boolean;
  data: KeepwiseData;
  forecast: Forecast;
  todayISO: string;
  /** Apply a change. Takes a pure function from src/core/actions. */
  update: (fn: (d: KeepwiseData, todayISO: string) => KeepwiseData) => void;
  replace: (d: KeepwiseData) => void;
  isEmpty: boolean;
}

const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<KeepwiseData>(emptyData);
  const [ready, setReady] = useState(false);
  const [todayISO, setToday] = useState(today());
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((raw) => {
        if (raw) setData(rollForward(JSON.parse(raw) as KeepwiseData, today()));
      })
      .catch(() => {})
      .finally(() => setReady(true));
    // Coming back to the app the next day refreshes "today".
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') setToday(today());
    });
    return () => sub.remove();
  }, []);

  useEffect(() => {
    if (!ready) return;
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      AsyncStorage.setItem(KEY, JSON.stringify(data)).catch(() => {});
    }, 250);
  }, [data, ready]);

  useEffect(() => {
    if (ready) setData((d) => rollForward(d, todayISO));
  }, [todayISO, ready]);

  const update = useCallback((fn: (d: KeepwiseData, t: string) => KeepwiseData) => setData((d) => fn(d, today())), []);
  const replace = useCallback((d: KeepwiseData) => setData(rollForward(d, today())), []);
  const forecast = useMemo(() => buildForecast(data, todayISO), [data, todayISO]);
  const isEmpty = data.incomes.length === 0 && data.bills.length === 0 && data.cards.length === 0 && data.balance.amount === 0;

  const value = useMemo(() => ({ ready, data, forecast, todayISO, update, replace, isEmpty }), [ready, data, forecast, todayISO, update, replace, isEmpty]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore(): Store {
  const s = useContext(Ctx);
  if (!s) throw new Error('useStore must be used inside StoreProvider');
  return s;
}
