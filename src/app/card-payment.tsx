import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { validMoney } from '../core/money';
import { markPaid } from '../core/actions';
import { fmtDay, fmtShort } from '../core/dates';
import { interestCost, nextDueDate, paymentKey, plannedCardPayment } from '../core/forecast';
import type { PaymentKind } from '../core/types';
import { useStore } from '../state/store';
import { Btn, Card, Field, H2, Note, Row, Screen, Segmented, T } from '../ui/kit';
import { C, money, parseMoney } from '../ui/theme';

export default function CardPayment() {
  const params = useLocalSearchParams<{ id?: string; key?: string }>();
  const { data, forecast, update, todayISO } = useStore();
  const ev = params.key
    ? forecast.events.find((e) => e.key === params.key)
    : forecast.events.find((e) => e.type === 'card' && e.refId === params.id && !e.estimate);
  const id = params.id ?? ev?.refId;
  const card = data.cards.find((c) => c.id === id);
  const due = ev?.due ?? (card ? nextDueDate(card.dueDay, todayISO) : todayISO);
  const planned = ev ? Math.abs(ev.amount) : card ? plannedCardPayment(card) : 0;
  const [kind, setKind] = useState<PaymentKind>(card?.plan ?? 'statement');
  const [amt, setAmt] = useState(String(planned));
  const [cleared, setCleared] = useState<'yes' | 'no'>('no');

  if (!card) {
    return (
      <Screen back="Back" title="Card not found">
        <T muted>This card may have been removed.</T>
      </Screen>
    );
  }
  const paid = parseMoney(amt);
  const pick = (k: PaymentKind, v: number) => {
    setKind(k);
    setAmt(String(v));
  };
  const cost = interestCost(card, paid, due);
  const already = data.payments.some((p) => paymentKey('card', card.id, due) === paymentKey(p.targetType, p.targetId, p.dueDate));
  const history = [
    ...data.payments
      .filter((p) => p.targetType === 'card' && p.targetId === card.id)
      .map((p) => ({ date: p.paidOn, amount: p.amount, note: kindLabel(p.kind) })),
    ...data.ledger
      .filter(
        (l) =>
          l.kind === 'card' && l.label === card.name && !data.payments.some((p) => p.paidOn === l.date && p.targetId === card.id),
      )
      .map((l) => ({ date: l.date, amount: -l.amount, note: l.note ?? '' })),
  ]
    .sort((a, b) => (a.date < b.date ? 1 : -1))
    .slice(0, 6);

  const save = () => {
    update((d) =>
      markPaid(d, {
        targetType: 'card',
        targetId: card.id,
        dueDate: due,
        amount: paid,
        paidOn: todayISO,
        cleared: cleared === 'yes',
        kind: kind === 'custom' && paid === card.minimum ? 'minimum' : kind,
        label: card.name,
      }),
    );
    router.back();
  };
  const diff = planned - paid;

  return (
    <Screen back="Back" title="Record a payment">
      <T muted>{`${card.name} · ${card.apr}% APR · due ${fmtDay(due)}`}</T>
      <Card pad={14}>
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <Stat label="Statement" value={money(card.statementBalance)} sub={`due ${fmtShort(due)}`} />
          <Stat
            label="Full balance"
            value={money(card.fullBalance)}
            sub={
              card.fullBalance > card.statementBalance
                ? `incl. ${money(card.fullBalance - card.statementBalance)} new`
                : 'all billed'
            }
          />
          <Stat label="Minimum" value={money(card.minimum)} sub={`due ${fmtShort(due)}`} />
        </View>
      </Card>
      <T weight="medium">How much did you pay?</T>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        <Option
          label="Minimum"
          value={money(card.minimum)}
          on={kind === 'minimum'}
          onPress={() => pick('minimum', card.minimum)}
        />
        <Option
          label="Statement"
          value={money(card.statementBalance)}
          on={kind === 'statement'}
          onPress={() => pick('statement', card.statementBalance)}
        />
        <Option
          label="Full balance"
          value={money(card.fullBalance)}
          on={kind === 'full'}
          onPress={() => pick('full', card.fullBalance)}
        />
        <Option label="Other amount" value="Type it" on={kind === 'custom'} onPress={() => setKind('custom')} />
      </View>
      <Field
        label="Amount paid"
        value={amt}
        onChangeText={(v) => {
          setAmt(v);
          setKind('custom');
        }}
        keyboard="decimal-pad"
        big
      />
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
      {cost > 0 ? (
        <Note icon="alert" color={C.red} title={`About ${money(cost)} in interest next month`}>
          {`You'd leave ${money(card.statementBalance - paid)} of the statement unpaid at ${card.apr}%.${diff > 0 ? ` ${money(diff)} stays reserved toward this payment.` : ''}`}
        </Note>
      ) : (
        <Note title="No estimated interest">
          {card.fullBalance > card.statementBalance && paid < card.fullBalance
            ? `Paying the statement in full means the ${money(card.fullBalance - card.statementBalance)} in new charges waits for your next statement, with no interest.`
            : 'Check your statement for the exact interest charge.'}
        </Note>
      )}
      {already ? (
        <T muted size={13}>
          You already recorded a payment for this due date. This adds another one.
        </T>
      ) : null}
      <Btn title="Save payment" onPress={save} disabled={!validMoney(amt) || paid <= 0 || paid > card.fullBalance} />
      {history.length ? (
        <Card pad={14}>
          <H2>Past payments</H2>
          {history.map((h, i) => (
            <Row key={i} label={fmtDay(h.date)} sub={h.note} amount={money(h.amount)} last={i === history.length - 1} />
          ))}
        </Card>
      ) : null}
    </Screen>
  );
}

function kindLabel(k: PaymentKind) {
  return k === 'minimum'
    ? 'Minimum'
    : k === 'statement'
      ? 'Statement, paid in full'
      : k === 'full'
        ? 'Full balance'
        : 'Custom amount';
}

function Stat({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <View style={{ flex: 1, minWidth: 0 }}>
      <T muted size={12}>
        {label}
      </T>
      <T size={17} weight="semibold">
        {value}
      </T>
      <T muted size={12}>
        {sub}
      </T>
    </View>
  );
}

function Option({ label, value, on, onPress }: { label: string; value: string; on: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ checked: on }}
      style={{
        flexBasis: '48%',
        flexGrow: 1,
        minHeight: 56,
        borderRadius: 12,
        padding: 10,
        borderWidth: 1,
        borderColor: on ? C.gold : C.line,
        backgroundColor: on ? C.goldSoft : C.surface,
      }}
    >
      <T muted size={13}>
        {label}
      </T>
      <T weight="semibold" size={16}>
        {value}
      </T>
    </Pressable>
  );
}
