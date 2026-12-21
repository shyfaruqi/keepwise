import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { validMoney } from '../core/money';
import { markPaid } from '../core/actions';
import { addDays, fmtDay } from '../core/dates';
import { useStore } from '../state/store';
import { Btn, Card, Field, Note, Pill, Screen, Segmented, T } from '../ui/kit';
import { money, parseMoney } from '../ui/theme';

export default function MarkPaid() {
  const { key } = useLocalSearchParams<{ key: string }>();
  const { forecast, update, todayISO } = useStore();
  const e = forecast.events.find((x) => x.key === key);
  const [amt, setAmt] = useState(e ? String(Math.abs(e.amount)) : '');
  const [day, setDay] = useState<'today' | 'yesterday'>('today');
  const [cleared, setCleared] = useState<'yes' | 'no'>('no');

  if (!e) {
    return (
      <Screen back="Back" title="Already paid">
        <T muted>This item is already marked paid or is no longer on your plan.</T>
      </Screen>
    );
  }
  const paid = parseMoney(amt);
  const full = Math.abs(e.amount);
  const save = () => {
    update((d) =>
      markPaid(d, {
        targetType: e.type as Exclude<typeof e.type, 'spending'>,
        targetId: e.refId,
        dueDate: e.due,
        amount: paid,
        paidOn: day === 'today' ? todayISO : addDays(todayISO, -1),
        cleared: cleared === 'yes',
        label: e.label,
      }),
    );
    router.back();
  };
  const balanceNow = forecast.bankBalance - forecast.pending - (cleared === 'no' ? paid : 0);

  return (
    <Screen
      back="Back"
      title="Mark as paid"
      footer={<Btn title="Mark as paid" onPress={save} disabled={!validMoney(amt) || paid <= 0 || paid > full} />}
    >
      <Card>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <View>
            <T size={17} weight="semibold">
              {e.label}
            </T>
            <T muted size={13}>{`Due ${fmtDay(e.due)}${e.autopay ? ' · autopay' : ''}`}</T>
          </View>
          <T size={17} weight="semibold">
            {money(full)}
          </T>
        </View>
      </Card>
      <Field
        label="Amount paid"
        value={amt}
        onChangeText={setAmt}
        keyboard="decimal-pad"
        big
        hint={
          paid > full
            ? 'Enter up to the amount due.'
            : paid < full
              ? `The other ${money(full - paid)} stays on your list as still due.`
              : 'Paid less? The rest stays on your list as still due.'
        }
      />
      <View style={{ gap: 8 }}>
        <T muted size={13}>
          Paid on
        </T>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Pill title={`Today, ${fmtDay(todayISO).split(', ')[1]}`} on={day === 'today'} onPress={() => setDay('today')} />
          <Pill title="Yesterday" on={day === 'yesterday'} onPress={() => setDay('yesterday')} />
        </View>
      </View>
      <View style={{ gap: 8 }}>
        <T weight="medium">Included in your last Keepwise balance?</T>
        <Segmented
          label="Included in your last Keepwise balance?"
          value={cleared}
          onChange={setCleared}
          options={[
            { value: 'yes', label: "Yes, it's in my balance" },
            { value: 'no', label: 'Not yet' },
          ]}
        />
      </View>
      <Note title="Never counted twice">
        {cleared === 'no'
          ? `Keepwise takes ${money(paid)} off your ${money(forecast.bankBalance - forecast.pending)} now, so you'll see ${money(balanceNow)} until it clears.`
          : `Your bank balance already shows it, so Keepwise just moves ${e.label} to Paid.`}
      </Note>
    </Screen>
  );
}
