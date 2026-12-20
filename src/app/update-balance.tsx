import { router } from 'expo-router';
import { useState } from 'react';
import { setBalance } from '../core/actions';
import { useStore } from '../state/store';
import { Btn, Field, Note, Screen, T, Toggle, Card } from '../ui/kit';
import { money, parseMoney } from '../ui/theme';

export default function UpdateBalance() {
  const { data, forecast, update } = useStore();
  const [text, setText] = useState(data.balance.amount ? String(data.balance.amount) : '');
  const pendingCount = data.payments.filter((p) => !p.cleared).length;
  const [cleared, setCleared] = useState(true);
  const save = () => {
    update((d, t) => setBalance(d, parseMoney(text), t, cleared));
    router.back();
  };
  return (
    <Screen back="Today" title="Update balance" footer={<Btn title="Save balance" onPress={save} disabled={text.trim() === ''} />}>
      <T muted>Open your bank app and type what your checking account shows right now.</T>
      <Field label="Checking balance" value={text} onChangeText={setText} keyboard="decimal-pad" big placeholder="$0" autoFocus />
      {pendingCount > 0 ? (
        <Card pad={4}>
          <Toggle label="My paid items have cleared" sub={`${pendingCount} payment${pendingCount > 1 ? 's' : ''} (${money(forecast.pending)}) you marked paid. Turn off if your bank doesn't show them yet.`} value={cleared} onChange={setCleared} last />
        </Card>
      ) : null}
      <Note title="Why this matters">Safe to use is only as fresh as your last balance. Updating on payday takes 10 seconds.</Note>
    </Screen>
  );
}
