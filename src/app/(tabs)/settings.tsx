import { useState } from 'react';
import { openURL } from 'expo-linking';
import { request, supported } from '../../state/reminders';
import { router } from 'expo-router';
import { Alert, Platform, Pressable, View } from 'react-native';
import { type Settings as S } from '../../core/types';
import { useStore } from '../../state/store';
import { Card, H2, Row, Screen, Segmented, T, Toggle } from '../../ui/kit';
import { Icon } from '../../ui/icons';
import { C, money } from '../../ui/theme';

const chevron = <Icon name="chevron" size={18} color={C.muted} />;

export default function Settings() {
  const { data, update, erase } = useStore();
  const [notice, setNotice] = useState('');
  const s = data.settings;
  const set = (patch: Partial<S>) => update((d) => ({ ...d, settings: { ...d.settings, ...patch } }));
  const go = (pathname: string, params?: Record<string, string>) => router.push(params ? { pathname, params } : pathname);

  const confirmReset = () => {
    const doIt = () => {
      erase();
      router.replace('/');
    };
    if (Platform.OS === 'web') {
      if (window.confirm('Erase everything in Mirva on this device? Your backup files are not touched.')) doIt();
    } else {
      Alert.alert('Erase everything?', 'This clears Mirva on this device. Your backup files are not touched.', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Erase', style: 'destructive', onPress: doIt },
      ]);
    }
  };

  return (
    <Screen title="Settings">
      <Card pad={14}>
        <H2>Money in and saved</H2>
        <Row
          label="Income and paychecks"
          sub={data.incomes.map((i) => i.name).join(', ') || 'Add your paychecks'}
          onPress={() => go('/income')}
          right={chevron}
        />
        <Row
          label="Savings accounts"
          sub={data.savings.accounts.map((a) => `${a.name}, ${a.apr}%`).join(' · ') || 'Add an account'}
          onPress={() => go('/savings')}
          right={chevron}
          last
        />
      </Card>

      <Card pad={14}>
        <H2>Your plan</H2>
        <T muted size={13} style={{ marginBottom: 8 }}>
          Group the timeline by
        </T>
        <Segmented
          label="Group the timeline by"
          value={s.groupBy}
          onChange={(v) => set({ groupBy: v })}
          options={[
            { value: 'paycheck', label: 'Paycheck' },
            { value: 'half', label: 'Half-month' },
            { value: 'month', label: 'Month' },
          ]}
        />
        <View style={{ height: 8 }} />
        <Row
          label="Split the month on"
          sub="First half ends on this day"
          right={<Stepper value={s.splitDay} min={10} max={20} suffix="th" onChange={(v) => set({ splitDay: v })} />}
        />
        <Row
          label="Safety floor"
          sub="Never dip below this, to avoid overdraft fees"
          right={<Stepper value={s.safetyFloor} min={0} max={10000} step={100} money onChange={(v) => set({ safetyFloor: v })} />}
        />
        <View style={{ paddingVertical: 10, gap: 8, borderBottomWidth: 1, borderBottomColor: C.line }}>
          <T weight="medium">Count paychecks</T>
          <T muted size={13}>
            Before they land, or only once they arrive
          </T>
          <Segmented
            label="Count paychecks"
            value={s.countPaychecks}
            onChange={(v) => set({ countPaychecks: v })}
            options={[
              { value: 'expected', label: 'When expected' },
              { value: 'arrived', label: 'Once arrived' },
            ]}
          />
        </View>
        <Row
          label="Look ahead"
          sub="How far the forecast runs"
          right={
            <Stepper
              value={s.horizonDays}
              min={30}
              max={120}
              step={15}
              suffix=" days"
              onChange={(v) => set({ horizonDays: v })}
            />
          }
        />
        <Row
          label="Everyday spending"
          sub="Weekly amount from checking, if cards don't cover it"
          right={
            <Stepper value={s.weeklySpending} min={0} max={2000} step={25} money onChange={(v) => set({ weeklySpending: v })} />
          }
          last
        />
      </Card>

      <Card pad={14}>
        <H2>Extra money</H2>
        <Row
          label="Emergency fund goal"
          sub="Used by the emergency-first strategy"
          right={
            <Stepper value={s.emergencyGoal} min={0} max={50000} step={500} money onChange={(v) => set({ emergencyGoal: v })} />
          }
          last
        />
      </Card>

      <Card pad={14}>
        <H2>Reminders</H2>
        {supported ? (
          <Toggle
            label="Device reminders"
            value={!!s.notifications}
            onChange={async (enabled) => {
              try {
                if (enabled && !(await request())) {
                  setNotice('Enable notifications in device settings.');
                  return;
                }
                setNotice('');
                set({ notifications: enabled });
              } catch {
                setNotice('Could not request notification access.');
              }
            }}
          />
        ) : (
          <T muted>Scheduled reminders are available on iOS and Android.</T>
        )}
        {!!notice && <T color={C.gold}>{notice}</T>}
        <Toggle
          label="Bills due soon"
          sub="3 days before"
          value={s.reminders.billsDue}
          onChange={(v) => set({ reminders: { ...s.reminders, billsDue: v } })}
        />
        <Toggle
          label="Update balance on payday"
          value={s.reminders.payday}
          onChange={(v) => set({ reminders: { ...s.reminders, payday: v } })}
        />
        <Toggle
          label="Shortfall warning"
          sub="When the forecast dips below the floor"
          value={s.reminders.shortfall}
          onChange={(v) => set({ reminders: { ...s.reminders, shortfall: v } })}
          last
        />
        <T muted size={12} style={{ marginTop: 6 }}>
          Open Mirva to refresh reminders as your forecast advances.
        </T>
      </Card>

      <Card pad={14}>
        <H2>Sharing, backup and history</H2>
        <Row label="Share plan" sub="Summary, file or shared folder" onPress={() => go('/share')} right={chevron} />
        <Row
          label="Backup and Excel"
          sub="Save a backup file and an Excel workbook, or restore"
          onPress={() => go('/backup')}
          right={chevron}
        />
        <Row
          label="History and export"
          sub="Every half-month, kept on this device"
          onPress={() => go('/history')}
          right={chevron}
          last
        />
      </Card>

      <Card pad={14}>
        <H2>Privacy</H2>
        <T muted size={13}>
          Mirva saves your plan locally. Device backups may include it. Exported files are unencrypted.
        </T>
        {(Platform.OS === 'android' || Platform.OS === 'ios') && (
          <Row
            label="Privacy policy"
            sub="Read how Mirva uses and protects your data"
            onPress={() =>
              openURL(
                Platform.OS === 'ios'
                  ? 'https://github.com/shyfaruqi/mirva/blob/main/PRIVACY-IOS.md'
                  : 'https://github.com/shyfaruqi/mirva/blob/main/PRIVACY-ANDROID.md',
              ).catch(() =>
                Alert.alert('Could not open the privacy policy', 'Check that a web browser is available and try again.')
              )
            }
            right={chevron}
          />
        )}
        <Row
          label="Erase everything"
          sub="Start over on this device"
          onPress={confirmReset}
          last
          right={
            <T color={C.red} weight="semibold">
              Erase
            </T>
          }
        />
      </Card>
      <T muted size={12} style={{ textAlign: 'center' }}>
        Mirva 0.1 · Open source, Apache 2.0 · Guidance, not financial advice
      </T>
    </Screen>
  );
}

function Stepper({
  value,
  onChange,
  min,
  max,
  step = 1,
  suffix = '',
  money: isMoney,
}: {
  value: number;
  onChange: (v: number) => void;
  min: number;
  max: number;
  step?: number;
  suffix?: string;
  money?: boolean;
}) {
  const btn = (label: string, delta: number) => (
    <Pressable
      onPress={() => onChange(Math.max(min, Math.min(max, value + delta)))}
      accessibilityRole="button"
      accessibilityLabel={label === '−' ? 'Less' : 'More'}
      style={{
        width: 36,
        height: 36,
        borderRadius: 18,
        borderWidth: 1,
        borderColor: C.line,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <T size={18}>{label}</T>
    </Pressable>
  );
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      {btn('−', -step)}
      <T weight="semibold" style={{ minWidth: 64, textAlign: 'center' }}>
        {isMoney ? money(value) : `${value}${suffix}`}
      </T>
      {btn('+', step)}
    </View>
  );
}
