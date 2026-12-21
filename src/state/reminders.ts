import { AndroidImportance } from 'expo-notifications';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { addDays, fromISO } from '../core/dates';
import { buildForecast } from '../core/forecast';
import type { Portfolio } from '../core/schema';
export const supported = true;
export async function request() {
  if (Platform.OS === 'android')
    await Notifications.setNotificationChannelAsync('plan', { name: 'Plan reminders', importance: AndroidImportance.DEFAULT });
  return (await Notifications.requestPermissionsAsync()).granted;
}
let sequence = Promise.resolve();
export function schedule(p: Portfolio, today: string) {
  sequence = sequence
    .catch(() => {})
    .then(async () => {
      const messages = new Map<string, Set<string>>();
      const add = (day: string, message: string) => {
        const existing = messages.get(day) ?? new Set<string>();
        existing.add(message);
        messages.set(day, existing);
      };
      for (const a of p.accounts) {
        if (!a.settings.notifications) continue;
        const f = buildForecast(a, today);
        const r = a.settings.reminders;
        if (r.shortfall && f.shortfall) add(addDays(f.shortfall.date, -1), 'Review an upcoming shortfall.');
        for (const e of f.events) {
          if (e.type === 'income' && r.payday) add(e.date, 'Payday reminder · update your balance.');
          if (e.amount < 0 && e.type !== 'spending' && r.billsDue) add(addDays(e.date, -3), 'Check payments due in three days.');
        }
      }
      await Notifications.cancelAllScheduledNotificationsAsync();
      if (!messages.size || !(await Notifications.getPermissionsAsync()).granted) return;
      for (const [day, body] of [...messages]
        .sort()
        .filter(([d]) => d >= today)
        .slice(0, 50)) {
        const date = fromISO(day);
        date.setHours(9);
        if (date.getTime() > Date.now())
          await Notifications.scheduleNotificationAsync({
            content: { title: 'Keepwise', body: [...body].join(' ') },
            trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date, channelId: 'plan' },
          });
      }
    });
  return sequence;
}
