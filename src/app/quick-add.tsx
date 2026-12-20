import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { addOneTime } from '../core/actions';
import { fmtDay } from '../core/dates';
import { buildForecast, periodBounds } from '../core/forecast';
import { useStore } from '../state/store';
import { Btn, Card, Field, H2, Note, Pill, Row, Screen, Segmented, T } from '../ui/kit';
import { C, money, parseMoney } from '../ui/theme';

export default function QuickAdd() {
  const { data, forecast, update, todayISO } = useStore();
  const [dir, setDir] = useState<'out' | 'in'>('out');
  const [amt, setAmt] = useState('');
  const [name, setName] = useState('');
  const half = periodBounds(todayISO, data.settings.splitDay, 'half');
  const month = periodBounds(todayISO, data.settings.splitDay, 'month');
  const [when, setWhen] = useState<'today' | 'half' | 'month'>('today');
  const date = when === 'today' ? todayISO : when === 'half' ? half.end : month.end;
  const value = parseMoney(amt) * (dir === 'out' ? -1 : 1);

  const preview = useMemo(() => {
    if (!value) return null;
    const next = buildForecast(addOneTime(data, name || 'One-time item', value, date), todayISO);
    return next;
  }, [data, value, date, name, todayISO]);

  const save = () => {
    update((d) => addOneTime(d, name.trim() || (dir === 'in' ? 'Money in' : 'One-time item'), value, date));
    router.back();
  };
  const recent = [...data.oneTimes].sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, 4);

  return (
    <Screen back="Cancel" title="Add a one-time item" footer={<Btn title="Add to plan" onPress={save} disabled={!value} />}>
      <Segmented label="Money in or out" value={dir} onChange={setDir} options={[{ value: 'out', label: 'Money out' }, { value: 'in', label: 'Money in' }]} />
      <Field label="Amount" value={amt} onChangeText={setAmt} keyboard="decimal-pad" big placeholder="$0" autoFocus />
      <Field label="What is it?" value={name} onChangeText={setName} placeholder={dir === 'in' ? 'From a friend' : 'HOA dues'} />
      <View style={{ gap: 8 }}>
        <T muted size={13}>When?</T>
        <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
          <Pill title="Today" on={when === 'today'} onPress={() => setWhen('today')} />
          <Pill title={`By ${fmtDay(half.end)}`} on={when === 'half'} onPress={() => setWhen('half')} />
          {month.end !== half.end ? <Pill title={`By ${fmtDay(month.end)}`} on={when === 'month'} onPress={() => setWhen('month')} /> : null}
        </View>
      </View>
      {preview ? (
        preview.safeToUse === forecast.safeToUse ? (
          <Note title={`Safe to use stays ${money(forecast.safeToUse)}`}>{`Your lowest point is still ${fmtDay(preview.lowest.date)}.`}</Note>
        ) : (
          <Note icon={preview.safeToUse < forecast.safeToUse ? 'alert' : 'check'} color={preview.safeToUse < forecast.safeToUse ? C.gold : C.green} title={`Safe to use becomes ${money(preview.safeToUse)}`}>
            {`It was ${money(forecast.safeToUse)}.`}
          </Note>
        )
      ) : null}
      {recent.length ? (
        <Card pad={14}>
          <H2>Recent one-time items</H2>
          {recent.map((o, i) => (
            <Row key={o.id} label={o.name} sub={fmtDay(o.date)} amount={money(o.amount, { sign: true })} amountColor={o.amount > 0 ? C.green : undefined} last={i === recent.length - 1} />
          ))}
        </Card>
      ) : null}
    </Screen>
  );
}
