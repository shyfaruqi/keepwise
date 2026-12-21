import { router } from 'expo-router';
import { Pressable, View } from 'react-native';
import { loanEndDate } from '../../core/advice';
import { fmtMonthYear, fmtShort } from '../../core/dates';
import { nextDueDate, plannedCardPayment } from '../../core/forecast';
import { cadenceLabel, ordinal } from '../../core/schedule';
import { useStore } from '../../state/store';
import { Card, Chip, H2, IconBtn, Progress, Row, Screen, T } from '../../ui/kit';
import { C, money } from '../../ui/theme';

const edit = (kind: string, id?: string) => router.push({ pathname: '/edit', params: id ? { kind, id } : { kind } });

function AddLink({ kind, label }: { kind: string; label: string }) {
  return (
    <Pressable onPress={() => edit(kind)} accessibilityRole="button" hitSlop={8}>
      <T size={13} weight="semibold" color={C.gold}>
        {label}
      </T>
    </Pressable>
  );
}

export default function Bills() {
  const { data, todayISO } = useStore();
  const monthly = data.bills.filter((b) => b.cadence.kind === 'monthly').reduce((a, b) => a + b.amount, 0);
  const nextOff = [...data.loans].filter((l) => l.paymentsLeft > 0).sort((a, b) => a.paymentsLeft - b.paymentsLeft)[0];

  return (
    <Screen title="Plan" right={<IconBtn icon="plus" label="Add a bill" filled onPress={() => edit('bill')} />}>
      <Card>
        <H2>Checking and income</H2>
        <Row
          label={data.accountName ?? 'Checking'}
          sub={(data.owner ?? 'Household') + ' · Accounts and transfers'}
          amount={money(data.balance.amount)}
          onPress={() => router.push('/accounts')}
        />
        <Row
          label="Paychecks"
          sub={data.incomes.map((i) => i.name).join(', ') || 'Add income and pay changes'}
          onPress={() => router.push('/income')}
          last
        />
      </Card>
      <Card pad={14}>
        <H2 right={<AddLink kind="bill" label="Add bill" />}>Cash bills</H2>
        {data.bills.length === 0 ? (
          <T muted size={13} style={{ paddingVertical: 8 }}>
            Rent, mortgage, power, phone: anything paid from checking.
          </T>
        ) : null}
        {data.bills.map((b, i) => (
          <Row
            key={b.id}
            label={b.name}
            sub={`${cadenceLabel(b.cadence)}${b.autopay ? ' · autopay' : ''}${b.estimate ? ' · estimate' : ''}`}
            amount={`${b.estimate ? '~' : ''}${money(b.amount)}`}
            onPress={() => edit('bill', b.id)}
            last={i === data.bills.length - 1}
          />
        ))}
        {monthly > 0 ? <T muted size={12} style={{ marginTop: 6 }}>{`${money(monthly)} a month in monthly bills`}</T> : null}
      </Card>

      <Card pad={14}>
        <H2 right={<AddLink kind="card" label="Add card" />}>Credit cards</H2>
        {data.cards.length === 0 ? (
          <T muted size={13} style={{ paddingVertical: 8 }}>
            Add cards to plan payments and see interest costs.
          </T>
        ) : null}
        {data.cards.map((c, i) => {
          const promo = c.promoUntil && todayISO <= c.promoUntil;
          const due = nextDueDate(c.dueDay, todayISO);
          return (
            <View
              key={c.id}
              style={[
                { paddingVertical: 10, gap: 4 },
                i < data.cards.length - 1 && { borderBottomWidth: 1, borderBottomColor: C.line },
              ]}
            >
              <Pressable
                onPress={() => edit('card', c.id)}
                accessibilityRole="button"
                accessibilityLabel={`${c.name}, full balance ${money(c.fullBalance)}. Edit.`}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}
              >
                <View style={{ flex: 1, gap: 4 }}>
                  <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
                    <T weight="medium">{c.name}</T>
                    {promo ? (
                      <Chip text={`${c.promoApr ?? 0}% until ${fmtMonthYear(c.promoUntil!)}`} gold />
                    ) : (
                      <Chip text={`${c.apr}% APR`} />
                    )}
                    {!c.active ? <Chip text="Paused" /> : null}
                  </View>
                  <T
                    muted
                    size={13}
                  >{`Statement ${money(c.statementBalance)} · min ${money(c.minimum)} · due ${fmtShort(due)}`}</T>
                  <T
                    muted
                    size={13}
                  >{`Plan: ${c.plan === 'statement' ? 'pay the statement' : c.plan === 'full' ? 'pay it all' : c.plan === 'minimum' ? 'minimum' : money(plannedCardPayment(c))}`}</T>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <T weight="semibold">{money(c.fullBalance)}</T>
                  <T muted size={11}>
                    full balance
                  </T>
                </View>
              </Pressable>
              <Pressable
                onPress={() => router.push({ pathname: '/card-payment', params: { id: c.id } })}
                accessibilityRole="button"
                accessibilityLabel={`Record a ${c.name} payment`}
                style={{ minHeight: 36, justifyContent: 'center', alignSelf: 'flex-start' }}
              >
                <T size={13} weight="semibold" color={C.gold}>
                  Record payment
                </T>
              </Pressable>
            </View>
          );
        })}
      </Card>

      <Card pad={14}>
        <H2 right={<AddLink kind="loan" label="Add loan" />}>Loans</H2>
        {data.loans.length === 0 ? (
          <T muted size={13} style={{ paddingVertical: 8 }}>
            Car, student loan, financed phone.
          </T>
        ) : null}
        {data.loans.map((l, i) => {
          const made = l.totalPayments ? l.totalPayments - l.paymentsLeft : 0;
          return (
            <Pressable
              key={l.id}
              onPress={() => edit('loan', l.id)}
              accessibilityRole="button"
              style={[
                { paddingVertical: 10, gap: 6 },
                i < data.loans.length - 1 && { borderBottomWidth: 1, borderBottomColor: C.line },
              ]}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <View style={{ flex: 1, gap: 4 }}>
                  <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}>
                    <T weight="medium">{l.name}</T>
                    <Chip text={`${l.apr}% APR`} />
                  </View>
                  <T
                    muted
                    size={13}
                  >{`${money(l.payment)} on the ${ordinal(l.dueDay)} · ${l.paymentsLeft} payments left · ends ${fmtMonthYear(loanEndDate(l, todayISO))}`}</T>
                </View>
                <T weight="semibold">{money(l.balance)}</T>
              </View>
              {l.totalPayments ? (
                <Progress
                  pct={(made / l.totalPayments) * 100}
                  color={C.gold}
                  label={`${made} of ${l.totalPayments} payments made`}
                />
              ) : null}
            </Pressable>
          );
        })}
      </Card>

      {nextOff ? (
        <Card pad={14}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <View>
              <T muted size={13}>
                Next to fall off
              </T>
              <T weight="medium">{`${nextOff.name} ends ${fmtMonthYear(loanEndDate(nextOff, todayISO))}`}</T>
            </View>
            <T weight="semibold" color={C.green}>{`+${money(nextOff.payment)}/mo`}</T>
          </View>
        </Card>
      ) : null}
    </Screen>
  );
}
