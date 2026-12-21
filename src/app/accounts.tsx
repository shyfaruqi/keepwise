import { useState } from 'react';
import { router } from 'expo-router';
import { transfer } from '../core/accounts';
import { validMoney } from '../core/money';
import { emptyData } from '../core/types';
import { useStore } from '../state/store';
import { Btn, Card, Field, H2, Row, Screen, T } from '../ui/kit';
import { money, parseMoney } from '../ui/theme';

export default function Accounts() {
  const { portfolio: p, change, todayISO } = useStore();
  const [name, setName] = useState('');
  const [owner, setOwner] = useState('');
  const [amount, setAmount] = useState('');
  const [dest, setDest] = useState<number>();
  return (
    <Screen title="Checking accounts" back="Back">
      <T muted>
        Each checking account has its own plan and safety buffer. Choose an account to work with its bills and paychecks.
      </T>
      <Card>
        {p.accounts.map((a, i) => (
          <Row
            key={i}
            label={(a.accountName ?? 'Checking') + (i === p.active ? ' ✓' : '')}
            sub={a.owner ?? 'Household'}
            amount={money(a.balance.amount)}
            onPress={() => {
              change((x) => ({ ...x, active: i }));
              router.replace('/');
            }}
          />
        ))}
      </Card>
      <Card>
        <H2>Account details</H2>
        <Field label="Account name" value={name} onChangeText={setName} placeholder="Joint checking" />
        <Field label="Owner or household" value={owner} onChangeText={setOwner} placeholder="Family" />
        <Btn
          title="Add checking account"
          disabled={!name.trim()}
          onPress={() => {
            change((x) => ({
              ...x,
              active: x.accounts.length,
              accounts: [...x.accounts, { ...emptyData(), accountName: name.trim(), owner: owner || 'Household' }],
            }));
            router.replace('/');
          }}
        />
        <Btn
          kind="secondary"
          title="Rename current account"
          disabled={!name.trim()}
          onPress={() => {
            change((x) => ({
              ...x,
              accounts: x.accounts.map((a, i) =>
                i === x.active ? { ...a, accountName: name.trim(), owner: owner || a.owner } : a,
              ),
            }));
            router.back();
          }}
        />
      </Card>
      {p.accounts.length > 1 && (
        <Card>
          <H2>Record a completed transfer</H2>
          <T muted>Only record transfers made since both balance updates. This adjusts both balances.</T>
          {p.accounts.map(
            (a, i) =>
              i !== p.active && (
                <Row
                  key={i}
                  label={'To ' + (a.accountName ?? 'Checking')}
                  amount={i === dest ? '✓' : 'Select'}
                  onPress={() => setDest(i)}
                />
              ),
          )}
          <Field label="Transfer amount" keyboard="decimal-pad" value={amount} onChangeText={setAmount} />
          <Btn
            title="Record transfer"
            disabled={dest === undefined || !validMoney(amount) || parseMoney(amount) <= 0}
            onPress={() => {
              if (dest !== undefined) change((x) => transfer(x, dest, parseMoney(amount), todayISO));
              router.back();
            }}
          />
        </Card>
      )}
    </Screen>
  );
}
