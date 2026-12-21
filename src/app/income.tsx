import { DateField } from '../ui/DateField';
import { validMoney } from '../core/money';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { fmtDay, fmtLong } from '../core/dates';
import { incomeAmountOn } from '../core/forecast';
import { cadenceLabel } from '../core/schedule';
import { useStore } from '../state/store';
import { Btn, Card, Field, H2, IconBtn, Row, Screen, T } from '../ui/kit';
import { C, money, parseMoney } from '../ui/theme';

export default function IncomeScreen() {
  const { data, forecast, update, todayISO } = useStore();
  const [adding, setAdding] = useState<string | null>(null);
  const [from, setFrom] = useState(todayISO);
  const [amt, setAmt] = useState('');
  const [note, setNote] = useState('');

  const addChange = (id: string) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(from) || !parseMoney(amt)) return;
    update((d) => ({
      ...d,
      incomes: d.incomes.map((i) =>
        i.id === id
          ? {
              ...i,
              changes: [...i.changes, { from, amount: parseMoney(amt), note: note || undefined }].sort((a, b) =>
                a.from < b.from ? -1 : 1,
              ),
            }
          : i,
      ),
    }));
    setAdding(null);
    setFrom(todayISO);
    setAmt('');
    setNote('');
  };
  const removeChange = (id: string, idx: number) =>
    update((d) => ({
      ...d,
      incomes: d.incomes.map((i) => (i.id === id ? { ...i, changes: i.changes.filter((_, j) => j !== idx) } : i)),
    }));

  return (
    <Screen
      back="Settings"
      title="Income"
      right={
        <IconBtn
          icon="plus"
          label="Add a paycheck"
          filled
          onPress={() => router.push({ pathname: '/edit', params: { kind: 'income' } })}
        />
      }
    >
      {data.incomes.length === 0 ? (
        <T muted>Add each paycheck in your household. Any mix works: weekly, every 2 weeks, twice a month or monthly.</T>
      ) : null}
      {data.incomes.map((inc) => {
        const next = forecast.events.find((e) => e.type === 'income' && e.refId === inc.id);
        return (
          <Card key={inc.id}>
            <Pressable
              onPress={() => router.push({ pathname: '/edit', params: { kind: 'income', id: inc.id } })}
              accessibilityRole="button"
              style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}
            >
              <View style={{ flex: 1 }}>
                <T size={17} weight="semibold">
                  {inc.name}
                </T>
                <T muted size={13}>{`${cadenceLabel(inc.cadence)}${next ? ` · next ${fmtDay(next.date)}` : ''}`}</T>
              </View>
              <T size={17} weight="semibold" color={C.green}>
                {money(incomeAmountOn(inc, todayISO))}
              </T>
            </Pressable>
            {inc.changes.length ? (
              <View style={{ marginTop: 10 }}>
                <H2>Pay changes</H2>
                {inc.changes.map((c, i) => (
                  <Row
                    key={i}
                    label={`${c.from <= todayISO ? 'Since' : 'From'} ${fmtLong(c.from).split(', ')[1]}, ${c.from.slice(0, 4)}`}
                    sub={c.note}
                    amount={money(c.amount)}
                    last={i === inc.changes.length - 1}
                    right={
                      <Pressable
                        onPress={() => removeChange(inc.id, i)}
                        accessibilityRole="button"
                        accessibilityLabel="Remove this pay change"
                        hitSlop={8}
                      >
                        <T muted size={13}>
                          Remove
                        </T>
                      </Pressable>
                    }
                  />
                ))}
              </View>
            ) : null}
            {adding === inc.id ? (
              <View style={{ gap: 10, marginTop: 10 }}>
                <DateField label="Starting on" value={from} onChange={setFrom} />
                <Field label="New take-home amount" value={amt} onChangeText={setAmt} keyboard="decimal-pad" />
                <Field label="Why (optional)" value={note} onChangeText={setNote} placeholder="Social Security cap resets" />
                <Btn
                  title="Add pay change"
                  disabled={!validMoney(amt) || parseMoney(amt) <= 0}
                  onPress={() => addChange(inc.id)}
                />
              </View>
            ) : (
              <Pressable
                onPress={() => setAdding(inc.id)}
                accessibilityRole="button"
                style={{
                  marginTop: 10,
                  minHeight: 44,
                  borderRadius: 12,
                  borderWidth: 1,
                  borderStyle: 'dashed',
                  borderColor: C.line,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <T weight="semibold" color={C.gold}>
                  Add a pay change
                </T>
              </Pressable>
            )}
          </Card>
        );
      })}
      <Card pad={14}>
        <T weight="medium">When does my check go up?</T>
        <T muted size={13} style={{ marginTop: 4 }}>
          Social Security tax stops once your pay for the year passes the wage cap ($184,500 in 2026, $192,300 in 2027), so your
          take-home goes up for the rest of the year and drops back on January 1. Add both as pay changes and Keepwise handles the
          rest.
        </T>
      </Card>
    </Screen>
  );
}
