import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { dayName, fmtDay, fmtMonthYear, fromISO, monthName } from '../../core/dates';
import type { Period } from '../../core/forecast';
import { useStore } from '../../state/store';
import { BalanceChart, ChartLegend } from '../../ui/BalanceChart';
import { Card, Chip, H2, Row, Pill, Screen, Segmented, T } from '../../ui/kit';
import { C, money } from '../../ui/theme';

export default function Timeline() {
  const { forecast: f, data, update } = useStore();
  const max = Math.max(1, ...f.periods.map((p) => Math.max(p.moneyIn, p.moneyOut)));

  const [mode, setMode] = useState<'period' | 'month' | 'list'>('period');
  const [selected, setSelected] = useState(f.today);
  const events = mode === 'month' ? f.events.filter((e) => e.date === selected) : f.events;
  const day = f.daily.find((d) => d.date === selected);
  const months = [...new Set(f.daily.map((d) => d.date.slice(0, 7)))];
  return (
    <Screen title="Calendar" maxWidth={960}>
      <Card pad={14}>
        <H2>{`Balance, next ${data.settings.horizonDays} days`}</H2>
        <T muted size={13}>
          Tap the graph to inspect a day. Changing the range updates your plan’s forecast.
        </T>
        <View style={{ marginTop: 10 }}>
          <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
            {[30, 60, 90, 120].map((n) => (
              <Pill
                key={n}
                title={n + 'd'}
                on={data.settings.horizonDays === n}
                onPress={() => {
                  setSelected(f.today);
                  update((d) => ({ ...d, settings: { ...d.settings, horizonDays: n } }));
                }}
              />
            ))}
          </View>
          <BalanceChart
            f={f}
            selected={selected}
            onSelect={(date) => {
              setSelected(date);
              setMode('month');
            }}
          />
          {day && (
            <T size={13} color={C.gold}>
              {fmtDay(day.date) + ' · Low ' + money(day.low) + ' · Close ' + money(day.balance)}
            </T>
          )}
        </View>
        <ChartLegend f={f} />
      </Card>

      <Segmented
        label="View"
        value={mode}
        onChange={setMode}
        options={[
          { value: 'period', label: 'Periods' },
          { value: 'month', label: 'Calendar' },
          { value: 'list', label: 'List' },
        ]}
      />
      {mode === 'month' && (
        <>
          <T muted>
            Choose a date to see transactions. Red indicates a dip below your buffer, even if the closing balance recovers.
          </T>
          {months.map((month) => {
            const days = f.daily.filter((d) => d.date.startsWith(month));
            return (
              <Card key={month} pad={10}>
                <H2>{fmtMonthYear(days[0].date)}</H2>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
                  {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((d) => (
                    <View key={d} style={{ width: '14.28%' }}>
                      <T muted style={{ textAlign: 'center' }}>
                        {d}
                      </T>
                    </View>
                  ))}
                  {Array.from({ length: fromISO(days[0].date).getDay() }, (_, i) => (
                    <View key={i} style={{ width: '14.28%' }} />
                  ))}
                  {days.map((d) => (
                    <Pressable
                      key={d.date}
                      accessibilityRole="button"
                      accessibilityLabel={fmtDay(d.date) + ' closes ' + money(d.balance) + ' low ' + money(d.low)}
                      onPress={() => setSelected(d.date)}
                      style={{
                        width: '14.28%',
                        alignItems: 'center',
                        paddingVertical: 9,
                        borderRadius: 8,
                        backgroundColor: selected === d.date ? C.goldSoft : undefined,
                      }}
                    >
                      <T color={d.low < f.floor ? C.red : C.text}>{fromISO(d.date).getDate()}</T>
                      <T size={10} color={d.low < f.floor ? C.red : C.muted}>
                        {Math.abs(d.balance) >= 1000 ? (d.balance / 1000).toFixed(1) + 'k' : Math.round(d.balance)}
                      </T>
                    </Pressable>
                  ))}
                </View>
              </Card>
            );
          })}
          {day && <T>{fmtDay(day.date) + ' · Close ' + money(day.balance) + ' · Low ' + money(day.low)}</T>}
        </>
      )}
      {mode === 'period' && (
        <>
          <Segmented
            label="Group the timeline by"
            value={data.settings.groupBy}
            onChange={(v) => update((d) => ({ ...d, settings: { ...d.settings, groupBy: v } }))}
            options={[
              { value: 'paycheck', label: 'Paycheck' },
              { value: 'half', label: 'Half-month' },
              { value: 'month', label: 'Month' },
            ]}
          />
          {f.periods.map((p) => (
            <PeriodCard key={p.start + p.label} p={p} max={max} />
          ))}
        </>
      )}
      <H2>{mode === 'month' ? fmtDay(selected) : 'Transactions'}</H2>
      <Card pad={14}>
        {events.length === 0 ? <T muted>Nothing scheduled yet. Add paychecks and bills to see your timeline.</T> : null}
        {events.map((e, i) => {
          const m = fromISO(e.date).getMonth();
          const header =
            i === 0 || m !== fromISO(events[i - 1].date).getMonth() ? (
              <T key={`m${e.key}`} muted size={13} weight="semibold" style={{ letterSpacing: 0.8, paddingTop: i ? 14 : 0 }}>
                {monthName(m).toUpperCase()}
              </T>
            ) : null;

          const low = e.date === f.lowest.date && e.balanceAfter === f.lowest.amount;
          return (
            <View key={e.key}>
              {header}
              <View
                style={
                  low
                    ? {
                        borderWidth: 1,
                        borderColor: C.gold,
                        borderRadius: 10,
                        paddingHorizontal: 8,
                        marginHorizontal: -8,
                        backgroundColor: C.goldSoft,
                      }
                    : undefined
                }
              >
                <Row
                  label={e.label}
                  sub={`${low ? 'Lowest point · ' : ''}${e.sub}${e.estimate ? ' · estimate' : ''}`}
                  onPress={
                    e.type !== 'spending' && e.amount < 0
                      ? () =>
                          router.push({ pathname: e.type === 'card' ? '/card-payment' : '/mark-paid', params: { key: e.key } })
                      : undefined
                  }
                  left={
                    <View style={{ width: 40, alignItems: 'center' }}>
                      <T muted size={11}>
                        {dayName(e.date).toUpperCase()}
                      </T>
                      <T weight="semibold" size={16}>
                        {String(fromISO(e.date).getDate())}
                      </T>
                    </View>
                  }
                  right={
                    <View style={{ alignItems: 'flex-end' }}>
                      <T weight="semibold" color={e.amount > 0 ? C.green : e.overdue ? C.red : C.text}>
                        {money(e.amount, { sign: true })}
                      </T>
                      <T muted size={12}>
                        {money(e.balanceAfter)}
                      </T>
                    </View>
                  }
                  last={i === f.events.length - 1}
                  accessibilityLabel={`${fmtDay(e.date)}, ${e.label}, ${money(e.amount, { sign: true })}, balance after ${money(e.balanceAfter)}`}
                />
              </View>
            </View>
          );
        })}
      </Card>
    </Screen>
  );
}

function PeriodCard({ p, max }: { p: Period; max: number }) {
  return (
    <Card pad={14}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
          <T weight="semibold" size={14}>
            {p.label}
          </T>
          {p.isCurrent ? <Chip text="Now" gold /> : null}
        </View>
        <T
          muted
          size={12}
        >{`${p.paychecks} paycheck${p.paychecks === 1 ? '' : 's'}, ${p.payments} payment${p.payments === 1 ? '' : 's'}`}</T>
      </View>
      <Bar label="In" value={p.moneyIn} max={max} color={C.green} text={money(p.moneyIn, { sign: true })} />
      <Bar label="Out" value={p.moneyOut} max={max} color={C.gold} text={money(-p.moneyOut)} />
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 }}>
        <T muted size={12}>{`Starts ${money(p.startBalance)}`}</T>
        <T size={12} weight="semibold">{`Ends with ${money(p.endBalance)}`}</T>
      </View>
    </Card>
  );
}

function Bar({ label, value, max, color, text }: { label: string; value: number; max: number; color: string; text: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 8 }}>
      <T muted size={12} style={{ width: 28 }}>
        {label}
      </T>
      <View style={{ flex: 1, height: 6, borderRadius: 3, backgroundColor: C.line }}>
        <View style={{ height: 6, borderRadius: 3, backgroundColor: color, width: `${Math.max(2, (value / max) * 100)}%` }} />
      </View>
      <T size={12} weight="semibold" color={label === 'In' ? C.green : C.text} style={{ width: 72, textAlign: 'right' }}>
        {text}
      </T>
    </View>
  );
}
