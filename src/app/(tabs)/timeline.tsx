import { router } from 'expo-router';
import { View } from 'react-native';
import { dayName, fmtDay, fromISO, monthName } from '../../core/dates';
import type { Period } from '../../core/forecast';
import { useStore } from '../../state/store';
import { BalanceChart, ChartLegend } from '../../ui/BalanceChart';
import { Card, Chip, H2, Row, Screen, Segmented, T } from '../../ui/kit';
import { C, money } from '../../ui/theme';

export default function Timeline() {
  const { forecast: f, data, update } = useStore();
  const max = Math.max(1, ...f.periods.map((p) => Math.max(p.moneyIn, p.moneyOut)));

  let lastMonth = -1;
  return (
    <Screen title="Timeline" maxWidth={760}>
      <Card pad={14}>
        <H2>{`Balance, next ${data.settings.horizonDays} days`}</H2>
        <T muted size={13}>Bills pull it down, paydays bring it back.</T>
        <View style={{ marginTop: 10 }}>
          <BalanceChart f={f} />
        </View>
        <ChartLegend f={f} />
      </Card>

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

      <H2>Day by day</H2>
      <Card pad={14}>
        {f.events.length === 0 ? <T muted>Nothing scheduled yet. Add paychecks and bills to see your timeline.</T> : null}
        {f.events.map((e, i) => {
          const m = fromISO(e.date).getMonth();
          const header = m !== lastMonth ? <T key={`m${e.key}`} muted size={13} weight="semibold" style={{ letterSpacing: 0.8, paddingTop: i ? 14 : 0 }}>{monthName(m).toUpperCase()}</T> : null;
          lastMonth = m;
          const low = e.date === f.lowest.date && e.balanceAfter === f.lowest.amount;
          return (
            <View key={e.key}>
              {header}
              <View style={low ? { borderWidth: 1, borderColor: C.gold, borderRadius: 10, paddingHorizontal: 8, marginHorizontal: -8, backgroundColor: C.goldSoft } : undefined}>
                <Row
                  label={e.label}
                  sub={`${low ? 'Lowest point · ' : ''}${e.sub}`}
                  onPress={e.type !== 'spending' && e.type !== 'income' ? () => router.push({ pathname: e.type === 'card' ? '/card-payment' : '/mark-paid', params: { key: e.key } }) : undefined}
                  left={
                    <View style={{ width: 40, alignItems: 'center' }}>
                      <T muted size={11}>{dayName(e.date).toUpperCase()}</T>
                      <T weight="semibold" size={16}>{String(fromISO(e.date).getDate())}</T>
                    </View>
                  }
                  right={
                    <View style={{ alignItems: 'flex-end' }}>
                      <T weight="semibold" color={e.amount > 0 ? C.green : e.overdue ? C.red : C.text}>{money(e.amount, { sign: true })}</T>
                      <T muted size={12}>{money(e.balanceAfter)}</T>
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
          <T weight="semibold" size={14}>{p.label}</T>
          {p.isCurrent ? <Chip text="Now" gold /> : null}
        </View>
        <T muted size={12}>{`${p.paychecks} paycheck${p.paychecks === 1 ? '' : 's'}, ${p.payments} payment${p.payments === 1 ? '' : 's'}`}</T>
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
      <T muted size={12} style={{ width: 28 }}>{label}</T>
      <View style={{ flex: 1, height: 6, borderRadius: 3, backgroundColor: C.line }}>
        <View style={{ height: 6, borderRadius: 3, backgroundColor: color, width: `${Math.max(2, (value / max) * 100)}%` }} />
      </View>
      <T size={12} weight="semibold" color={label === 'In' ? C.green : C.text} style={{ width: 72, textAlign: 'right' }}>{text}</T>
    </View>
  );
}
