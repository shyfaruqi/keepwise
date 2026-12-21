import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { total as sum } from '../core/money';
import { recordUse } from '../core/actions';
import { suggestUse } from '../core/advice';
import { useStore } from '../state/store';
import { Btn, Card, Pill, Screen, T } from '../ui/kit';
import { C, money } from '../ui/theme';

const STEP = 50;

export default function UseMoney() {
  const { data, forecast, update, todayISO } = useStore();
  const total = forecast.safeToUse;
  const choices = {
    interest: 'Highest rate',
    smallest: 'Smallest balance',
    emergency: 'Emergency first',
    balanced: 'Equal split',
    custom: 'Custom order',
  } as const;
  const [strategy, setStrategy] = useState(data.settings.strategy ?? 'interest');
  const [priority, setPriority] = useState(data.settings.priority ?? []);
  const [{ items, skipped }, setPlan] = useState(() => suggestUse(data, total, todayISO));
  function select(key: typeof strategy, order = priority) {
    const next = suggestUse({ ...data, settings: { ...data.settings, strategy: key, priority: order } }, total, todayISO);
    setPlan(next);
    setAmounts(next.items.map((t) => t.amount));
    setStrategy(key);
    setPriority(order);
  }
  const [amounts, setAmounts] = useState(items.map((i) => i.amount));
  const left = sum([total, -sum(amounts)]);

  const change = (i: number, delta: number) =>
    setAmounts((a) => {
      const n = [...a];
      const room = delta > 0 ? Math.min(delta, left, items[i].max - n[i]) : Math.max(delta, -n[i]);
      n[i] = Math.max(0, sum([n[i], room]));
      return n;
    });

  const save = () => {
    update((d, t) =>
      recordUse(
        { ...d, settings: { ...d.settings, strategy, priority } },
        items.map((it, i) => ({ targetType: it.targetType, targetId: it.targetId, name: it.name, amount: amounts[i] })),
        t,
      ),
    );
    router.back();
  };

  return (
    <Screen
      back="Today"
      title="Allocate money"
      footer={<Btn title="Record these payments" onPress={save} disabled={left === total || left < 0 || !data.reviewed} />}
    >
      <T muted>
        {money(total)} available. Choose a strategy to compare suggested amounts. Record only payments you actually made.
      </T>
      <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
        {(Object.keys(choices) as (keyof typeof choices)[]).map((k) => (
          <Pill key={k} title={choices[k]} on={strategy === k} onPress={() => select(k)} />
        ))}
      </View>
      <Card>
        {items.map((it, i) => (
          <View
            key={it.targetType + it.targetId + it.name}
            style={[
              { paddingVertical: 12, gap: 10 },
              i < items.length - 1 && { borderBottomWidth: 1, borderBottomColor: C.line },
            ]}
          >
            <View style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start' }}>
              <View
                style={{
                  width: 24,
                  height: 24,
                  borderRadius: 12,
                  backgroundColor: C.line,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <T size={12} weight="semibold">
                  {String(i + 1)}
                </T>
              </View>
              <View style={{ flex: 1 }}>
                <T weight="medium">{it.name}</T>
                <T muted size={13}>
                  {it.why}
                </T>
              </View>
              <T weight="semibold" size={17}>
                {money(amounts[i])}
              </T>
            </View>
            <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap', paddingLeft: 34 }}>
              {strategy === 'custom' && i > 0 && (
                <Step
                  text="↑"
                  label={'Prioritize ' + it.name}
                  onPress={() => select('custom', [it.name, ...items.filter((item) => item !== it).map((item) => item.name)])}
                />
              )}
              <Step label={`Less to ${it.name}`} text={`−${STEP}`} onPress={() => change(i, -STEP)} />
              <Step label={`More to ${it.name}`} text={`+${STEP}`} onPress={() => change(i, STEP)} />
              <Step label={`Everything left to ${it.name}`} text="Rest" onPress={() => change(i, left)} />
            </View>
          </View>
        ))}
        {skipped.length ? (
          <T muted size={13} style={{ paddingTop: 12 }}>
            {skipped.join(' ')}
          </T>
        ) : null}
      </Card>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <T muted>Left over</T>
        <T weight="semibold">{money(left)}</T>
      </View>
      <T muted size={12} style={{ textAlign: 'center' }}>
        Guidance, not financial advice. Recording moves the money out of Safe to use.
      </T>
    </Screen>
  );
}

function Step({ text, label, onPress }: { text: string; label: string; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={{
        minHeight: 36,
        minWidth: 56,
        paddingHorizontal: 12,
        borderRadius: 18,
        borderWidth: 1,
        borderColor: C.line,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <T size={13} weight="semibold">
        {text}
      </T>
    </Pressable>
  );
}
