import { useState } from 'react';
import { View } from 'react-native';
import { fmtShort, fromISO, monthName } from '../core/dates';
import { historyCsv, buildWorkbook } from '../core/exporter';
import { periodBounds } from '../core/forecast';
import { useStore } from '../state/store';
import { saveFile } from '../lib/files';
import { Btn, Card, H2, Screen, Segmented, T } from '../ui/kit';
import { C, money } from '../ui/theme';

export default function History() {
  const { data, todayISO } = useStore();
  const [by, setBy] = useState<'half' | 'month'>('half');

  const groups = new Map<string, { start: string; end: string; moneyIn: number; moneyOut: number; putToWork: number; count: number }>();
  for (const e of data.ledger) {
    if (e.kind === 'balance') continue;
    const b = periodBounds(e.date, data.settings.splitDay, by);
    const g = groups.get(b.start) ?? { start: b.start, end: b.end, moneyIn: 0, moneyOut: 0, putToWork: 0, count: 0 };
    if (e.amount > 0) g.moneyIn += e.amount;
    else g.moneyOut -= e.amount;
    g.putToWork += e.putToWork;
    g.count++;
    groups.set(b.start, g);
  }
  const list = [...groups.values()].sort((a, b) => (a.start < b.start ? 1 : -1));

  const months = new Map<string, number>();
  for (const e of data.ledger) months.set(e.date.slice(0, 7), (months.get(e.date.slice(0, 7)) ?? 0) + e.putToWork);
  const bars = [...months.entries()].sort().slice(-6);
  const maxBar = Math.max(1, ...bars.map((b) => b[1]));
  const total = bars.reduce((a, b) => a + b[1], 0);

  return (
    <Screen back="Settings" title="History">
      {bars.length ? (
        <Card pad={14}>
          <H2>Put to work each month</H2>
          <T muted size={13}>{`${money(total)} sent to cards, loans and savings.`}</T>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 10, height: 150, marginTop: 12 }} accessible accessibilityLabel={bars.map(([m, v]) => `${monthName(Number(m.slice(5)) - 1)} ${money(v)}`).join(', ')}>
            {bars.map(([m, v]) => (
              <View key={m} style={{ flex: 1, alignItems: 'center', gap: 4 }}>
                <T size={11} weight="semibold">{money(v)}</T>
                <View style={{ width: '70%', height: Math.max(4, (v / maxBar) * 100), borderRadius: 6, backgroundColor: m === todayISO.slice(0, 7) ? '#8A7A5C' : C.gold }} />
                <T muted size={11}>{monthName(Number(m.slice(5)) - 1)}</T>
              </View>
            ))}
          </View>
        </Card>
      ) : null}
      <Segmented label="Group history by" value={by} onChange={setBy} options={[{ value: 'half', label: 'Half-month' }, { value: 'month', label: 'Month' }]} />
      {list.length === 0 ? <T muted>History builds up as you mark bills paid and update your balance.</T> : null}
      {list.map((g) => (
        <Card key={g.start} pad={14}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <T weight="semibold">{by === 'month' ? `${monthName(fromISO(g.start).getMonth())} ${g.start.slice(0, 4)}` : `${fmtShort(g.start)} to ${fromISO(g.end).getDate()}`}</T>
            <T muted size={12}>{`${g.count} entries`}</T>
          </View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 }}>
            <Stat label="In" value={money(g.moneyIn, { sign: true })} color={C.green} />
            <Stat label="Out" value={money(-g.moneyOut)} />
            <Stat label="Put to work" value={money(g.putToWork)} color={C.gold} />
          </View>
        </Card>
      ))}
      <H2>Export</H2>
      <Card>
        <View style={{ gap: 10 }}>
          <Btn kind="secondary" title="Spreadsheet (CSV)" onPress={() => saveFile(`Keepwise history ${todayISO}.csv`, historyCsv(data), 'text/csv')} />
          <Btn kind="secondary" title="Excel workbook (.xlsx)" onPress={() => saveFile(`Keepwise ${todayISO}.xlsx`, buildWorkbook(data), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')} />
        </View>
        <T muted size={12} style={{ marginTop: 10 }}>History stays on this device and in your backups.</T>
      </Card>
    </Screen>
  );
}

function Stat({ label, value, color }: { label: string; value: string; color?: string }) {
  return (
    <View>
      <T muted size={12}>{label}</T>
      <T weight="semibold" color={color}>{value}</T>
    </View>
  );
}
