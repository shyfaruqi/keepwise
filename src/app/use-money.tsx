import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { recordUse } from '../core/actions';
import { suggestUse } from '../core/advice';
import { useStore } from '../state/store';
import { Btn, Card, Screen, T } from '../ui/kit';
import { C, money } from '../ui/theme';

const STEP = 50;

export default function UseMoney() {
  const { data, forecast, update, todayISO } = useStore();
  const total = forecast.safeToUse;
  const [{ items, skipped }] = useState(() => suggestUse(data, total, todayISO));
  const [amounts, setAmounts] = useState(items.map((i) => i.amount));
  const left = total - amounts.reduce((a, b) => a + b, 0);

  const change = (i: number, delta: number) =>
    setAmounts((a) => {
      const n = [...a];
      const room = delta > 0 ? Math.min(delta, left, items[i].max - n[i]) : Math.max(delta, -n[i]);
      n[i] = Math.max(0, n[i] + room);
      return n;
    });

  const save = () => {
    update((d, t) => recordUse(d, items.map((it, i) => ({ targetType: it.targetType, targetId: it.targetId, name: it.name, amount: amounts[i] })), t));
    router.back();
  };

  return (
    <Screen back="Today" title="Use my free money" footer={<Btn title="Record these payments" onPress={save} disabled={left === total} />}>
      <T muted>{`${money(total)} to put to work. Suggested by interest rate: the most expensive debt first.`}</T>
      <Card>
        {items.map((it, i) => (
          <View key={it.targetType + it.targetId} style={[{ paddingVertical: 12, gap: 10 }, i < items.length - 1 && { borderBottomWidth: 1, borderBottomColor: C.line }]}>
            <View style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start' }}>
              <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: C.line, alignItems: 'center', justifyContent: 'center' }}>
                <T size={12} weight="semibold">{String(i + 1)}</T>
              </View>
              <View style={{ flex: 1 }}>
                <T weight="medium">{it.name}</T>
                <T muted size={13}>{it.why}</T>
              </View>
              <T weight="semibold" size={17}>{money(amounts[i])}</T>
            </View>
            <View style={{ flexDirection: 'row', gap: 8, paddingLeft: 34 }}>
              <Step label={`Less to ${it.name}`} text={`−${STEP}`} onPress={() => change(i, -STEP)} />
              <Step label={`More to ${it.name}`} text={`+${STEP}`} onPress={() => change(i, STEP)} />
              <Step label={`Everything left to ${it.name}`} text="Rest" onPress={() => change(i, left)} />
            </View>
          </View>
        ))}
        {skipped.length ? <T muted size={13} style={{ paddingTop: 12 }}>{skipped.join(' ')}</T> : null}
      </Card>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <T muted>Left over</T>
        <T weight="semibold">{money(left)}</T>
      </View>
      <T muted size={12} style={{ textAlign: 'center' }}>Guidance, not financial advice. Recording moves the money out of Safe to use.</T>
    </Screen>
  );
}

function Step({ text, label, onPress }: { text: string; label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} style={{ minHeight: 36, minWidth: 56, paddingHorizontal: 12, borderRadius: 18, borderWidth: 1, borderColor: C.line, alignItems: 'center', justifyContent: 'center' }}>
      <T size={13} weight="semibold">{text}</T>
    </Pressable>
  );
}
