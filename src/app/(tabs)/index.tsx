import { router } from 'expo-router';
import { Pressable, Share, View } from 'react-native';
import { fmtDay, fmtLong, fmtShort } from '../../core/dates';
import type { ForecastEvent } from '../../core/forecast';
import { sampleData } from '../../core/sample';
import { useStore } from '../../state/store';
import { BalanceChart, ChartLegend } from '../../ui/BalanceChart';
import { Icon, Logo } from '../../ui/icons';
import { Btn, Card, H2, IconBtn, Note, Row, Screen, T, useWide } from '../../ui/kit';
import { C, money } from '../../ui/theme';

export default function Today() {
  const { data, forecast: f, isEmpty, replace, todayISO } = useStore();
  const wide = useWide();

  const share = () => {
    const until = f.safeUntil ? ` until ${fmtDay(f.safeUntil)}` : '';
    Share.share({ message: `Keepwise: ${money(f.safeToUse)} safe to use${until}.` }).catch(() => {});
  };

  const header = wide ? (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
      <View>
        <T size={26} weight="bold">Today</T>
        <T muted size={14}>{fmtLong(todayISO)}</T>
      </View>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Btn kind="secondary" title="Add one-time item" icon="plus" onPress={() => router.push('/quick-add')} />
        <Btn kind="secondary" title="Share" icon="share" onPress={share} />
      </View>
    </View>
  ) : (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <Logo size={30} />
        <T size={18} weight="semibold">Keepwise</T>
      </View>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <IconBtn icon="plus" label="Add a one-time item" onPress={() => router.push('/quick-add')} />
        <IconBtn icon="share" label="Share today's number" onPress={share} />
      </View>
    </View>
  );

  if (isEmpty) {
    return (
      <Screen maxWidth={560}>
        {header}
        <Card pad={20}>
          <T size={22} weight="bold">Know what’s safe to spend</T>
          <T muted style={{ marginTop: 8 }}>
            Enter the cash you have today, your paychecks and your bills. Keepwise looks 60 days ahead and tells you how much you can put toward cards or savings without coming up short.
          </T>
          <View style={{ gap: 10, marginTop: 18 }}>
            <Btn title="Start with my balance" onPress={() => router.push('/update-balance')} />
            <Btn kind="secondary" title="Try it with sample data" onPress={() => replace(sampleData(todayISO))} />
          </View>
        </Card>
        <T muted size={13} style={{ textAlign: 'center' }}>
          Everything stays on this device and in your own backup. No account, no bank login.
        </T>
      </Screen>
    );
  }

  const asOf = new Date(data.balance.asOf);
  const updated = `${asOf.toDateString() === new Date().toDateString() ? 'today' : fmtShort(todayFromDate(asOf))} at ${asOf.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}`;
  const paidThisHalf = data.payments.filter((p) => p.paidOn >= halfStart(todayISO, data.settings.splitDay) && p.targetType !== 'oneTime').length;

  const safeCard = (
    <Card pad={wide ? 22 : 0} style={wide ? undefined : { backgroundColor: 'transparent', borderWidth: 0 }}>
      <T muted size={16}>Safe to use</T>
      <T size={wide ? 64 : 56} weight="bold" style={{ letterSpacing: -1.5, lineHeight: wide ? 70 : 64 }} color={f.shortfall ? C.red : C.text}>
        {money(f.safeToUse)}
      </T>
      <T size={16}>
        {f.safeUntil ? 'until payday ' : 'for the next 60 days'}
        {f.safeUntil ? <T size={16} weight="semibold" color={C.gold}>{fmtDay(f.safeUntil)}</T> : null}
      </T>
      <T muted size={13} style={{ marginTop: 4 }}>
        {`Balance ${money(f.bankBalance)}, updated ${updated}`}
        {f.pending > 0 ? ` · ${money(f.pending)} paid, not cleared yet` : ''}
      </T>
      <View style={{ flexDirection: 'row', gap: 8, marginTop: 16 }}>
        <Btn title="Update balance" onPress={() => router.push('/update-balance')} style={{ flex: 1 }} />
        <Btn kind="secondary" title="Use free money" onPress={() => router.push('/use-money')} disabled={f.safeToUse <= 0} style={{ flex: 1 }} />
      </View>
    </Card>
  );

  const shortfall = f.shortfall ? (
    <Note icon="alert" color={C.red} title={`Short ${money(f.shortfall.amount)} on ${fmtDay(f.shortfall.date)}`}>
      {`Your balance is projected to dip below your ${money(f.floor)} safety floor. Move a payment, add money in, or lower the floor in Settings.`}
    </Note>
  ) : null;

  const keepCard = (
    <Card>
      <H2
        right={
          paidThisHalf > 0 ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <Icon name="check" size={14} color={C.green} stroke={2.4} />
              <T size={13} color={C.green}>{`${paidThisHalf} paid this half`}</T>
            </View>
          ) : undefined
        }
      >
        {`Keep ${money(f.keep)}${f.safeUntil ? ` before ${fmtShort(f.safeUntil)}` : ''}`}
      </H2>
      {f.keepItems.length === 0 ? <T muted size={13} style={{ paddingVertical: 8 }}>Nothing due before then.</T> : null}
      {f.keepItems.map((e) => (
        <KeepRow key={e.key} e={e} />
      ))}
      <Row label="Safety floor" sub="Never dip below this" amount={money(f.floor)} amountColor={C.muted} last left={<View style={{ width: 28 }} />} />
    </Card>
  );

  const ahead = (
    <Pressable onPress={() => router.push('/timeline')} accessibilityRole="link" accessibilityLabel={`Next 60 days. Lowest point ${money(f.lowest.amount)} on ${fmtShort(f.lowest.date)}. Open timeline.`}>
      <Card pad={14}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Icon name={f.shortfall ? 'alert' : 'check'} size={18} color={f.shortfall ? C.red : C.green} stroke={2.2} />
            <T weight="medium">{f.shortfall ? 'Shortfall ahead' : 'Next 60 days covered'}</T>
          </View>
          <T muted size={13}>{`Low ${money(f.lowest.amount)} · ${fmtShort(f.lowest.date)}`}</T>
        </View>
        <View style={{ marginTop: 8 }}>
          <BalanceChart f={f} height={wide ? 170 : 56} axes={wide} />
          {wide ? <ChartLegend f={f} /> : null}
        </View>
      </Card>
    </Pressable>
  );

  if (wide) {
    const coming = f.events.slice(0, 6);
    return (
      <Screen maxWidth={1100}>
        {header}
        {shortfall}
        <View style={{ flexDirection: 'row', gap: 20, alignItems: 'flex-start' }}>
          <View style={{ width: 400, gap: 16 }}>
            {safeCard}
            {keepCard}
          </View>
          <View style={{ flex: 1, gap: 16, minWidth: 0 }}>
            {ahead}
            <View style={{ flexDirection: 'row', gap: 12 }}>
              {f.periods.slice(0, 3).map((p) => (
                <Card key={p.start} pad={14} style={{ flex: 1, minWidth: 0 }}>
                  <T weight="semibold" size={14}>{p.label}</T>
                  <Line label="In" value={money(p.moneyIn, { sign: true })} color={C.green} />
                  <Line label="Out" value={money(-p.moneyOut)} />
                  <View style={{ borderTopWidth: 1, borderTopColor: C.line, marginTop: 8, paddingTop: 6 }}>
                    <Line label="Ends with" value={money(p.endBalance)} />
                  </View>
                </Card>
              ))}
            </View>
            <Card>
              <H2 right="Amount · balance after">Coming up</H2>
              {coming.map((e, i) => (
                <Row key={e.key} label={e.label} sub={`${fmtDay(e.date)} · ${e.sub}`} amount={money(e.amount, { sign: true })} amountColor={e.amount > 0 ? C.green : e.date === f.lowest.date ? C.gold : C.text} last={i === coming.length - 1} right={<T muted style={{ width: 80, textAlign: 'right' }}>{money(e.balanceAfter)}</T>} />
              ))}
            </Card>
          </View>
        </View>
      </Screen>
    );
  }

  return (
    <Screen>
      {header}
      {shortfall}
      {safeCard}
      {keepCard}
      {ahead}
    </Screen>
  );
}

function KeepRow({ e }: { e: ForecastEvent }) {
  const canTick = e.type !== 'spending';
  return (
    <Row
      label={e.label}
      sub={`${e.overdue ? '' : 'Due '}${e.overdue ? e.sub : `${fmtDay(e.due)}${e.autopay ? ' · autopay' : ''}`}`}
      amount={money(-e.amount)}
      amountColor={e.overdue ? C.red : undefined}
      left={
        canTick ? (
          <Pressable
            onPress={() => router.push({ pathname: e.type === 'card' ? '/card-payment' : '/mark-paid', params: { key: e.key } })}
            accessibilityRole="button"
            accessibilityLabel={`Mark ${e.label} as paid`}
            hitSlop={10}
            style={{ width: 28, height: 28, alignItems: 'center', justifyContent: 'center' }}
          >
            <View style={{ width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: e.overdue ? C.red : C.muted }} />
          </Pressable>
        ) : (
          <View style={{ width: 28 }} />
        )
      }
    />
  );
}

function Line({ label, value, color }: { label: string; value: string; color?: string }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 }}>
      <T muted size={13}>{label}</T>
      <T size={13} weight="semibold" color={color}>{value}</T>
    </View>
  );
}

function halfStart(todayISO: string, split: number) {
  const day = Number(todayISO.slice(8, 10));
  return day <= split ? `${todayISO.slice(0, 8)}01` : `${todayISO.slice(0, 8)}${String(split + 1).padStart(2, '0')}`;
}

function todayFromDate(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
