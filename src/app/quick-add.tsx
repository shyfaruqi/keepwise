import { router } from 'expo-router';
import { useState } from 'react';
import { addOneTime } from '../core/actions';
import { fmtDay } from '../core/dates';
import { buildForecast } from '../core/forecast';
import { validMoney } from '../core/money';
import { useStore } from '../state/store';
import { BalanceChart } from '../ui/BalanceChart';
import { DateField } from '../ui/DateField';
import { Btn, Card, Field, H2, Note, Row, Screen, Segmented, T } from '../ui/kit';
import { C, money, parseMoney } from '../ui/theme';

export default function QuickAdd() {
  const { data, forecast, update, todayISO } = useStore();
  const [dir, setDir] = useState<'out' | 'in'>('out');
  const [amt, setAmt] = useState('');
  const [name, setName] = useState('');
  const [date, setDate] = useState(todayISO);
  const value = parseMoney(amt) * (dir === 'in' ? 1 : -1);
  const label = name.trim() || (dir === 'in' ? 'Deposit' : 'Purchase');
  const max = forecast.daily[forecast.daily.length - 1].date;
  const preview =
    validMoney(amt) && value && date >= todayISO && date <= max
      ? buildForecast({ ...data, oneTimes: [...data.oneTimes, { id: 'preview', amount: value, name: label, date }] }, todayISO)
      : null;
  const save = () => {
    if (!preview) return;
    update((d) => addOneTime(d, label, value, date));
    router.back();
  };
  return (
    <Screen back="Discard" title="Try a purchase" footer={<Btn title="Add to plan" onPress={save} disabled={!preview} />}>
      <T muted>Preview only. Nothing changes until you add this to your plan.</T>
      <Segmented
        label="Direction"
        value={dir}
        onChange={setDir}
        options={[
          { value: 'out', label: 'Purchase' },
          { value: 'in', label: 'Deposit' },
        ]}
      />
      <Field label="How much?" value={amt} onChangeText={setAmt} keyboard="decimal-pad" big autoFocus placeholder="$0" />
      <DateField label="When?" min={todayISO} max={max} value={date} onChange={setDate} />
      {preview && (
        <Card>
          <H2>{preview.shortfall ? 'Below your buffer' : 'Available after this change'}</H2>
          <T size={34} weight="bold" color={preview.shortfall ? C.red : C.green}>
            {money(preview.shortfall?.amount ?? preview.safeToUse)}
          </T>
          <BalanceChart f={preview} baseline={forecast} height={160} />
          <T muted size={13}>
            ┄ Current plan{' '}
            <T color={C.gold} size={13}>
              ━ With {dir === 'in' ? 'deposit' : 'purchase'}
            </T>
          </T>
          <Row label="Available" amount={money(forecast.safeToUse) + ' → ' + money(preview.safeToUse)} />
          <Row
            label="Lowest balance"
            sub={fmtDay(preview.lowest.date)}
            amount={money(forecast.lowest.amount) + ' → ' + money(preview.lowest.amount)}
          />
          <Row label="Safety buffer" amount={money(preview.floor)} last />
          {preview.shortfall && (
            <Note title={'Short on ' + fmtDay(preview.shortfall.date)} icon="alert" color={C.red}>
              Try a different date or amount.
            </Note>
          )}
        </Card>
      )}
      <Field
        label="Description (optional)"
        value={name}
        onChangeText={setName}
        placeholder={dir === 'in' ? 'Refund' : 'New appliance'}
      />
    </Screen>
  );
}
