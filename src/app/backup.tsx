import { useState } from 'react';
import { Platform, View } from 'react-native';
import { backupJson, buildWorkbook, parseBackup } from '../core/exporter';
import { useStore } from '../state/store';
import { saveFile, pickTextFile } from '../lib/files';
import { Btn, Card, H2, Note, Screen, T } from '../ui/kit';
import { C } from '../ui/theme';

export default function Backup() {
  const { data, replace, todayISO } = useStore();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const where = Platform.OS === 'ios' ? 'iCloud Drive (Save to Files)' : Platform.OS === 'android' ? 'Google Drive' : 'your iCloud Drive or Google Drive folder';

  const backup = async () => {
    try {
      await saveFile(`Keepwise backup ${todayISO}.json`, backupJson(data), 'application/json');
      await saveFile(`Keepwise ${todayISO}.xlsx`, buildWorkbook(data), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      setMsg({ ok: true, text: 'Backup and Excel workbook saved.' });
    } catch (e) {
      setMsg({ ok: false, text: `Couldn't save: ${(e as Error).message}` });
    }
  };
  const excel = async () => {
    try {
      await saveFile(`Keepwise ${todayISO}.xlsx`, buildWorkbook(data), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    } catch (e) {
      setMsg({ ok: false, text: `Couldn't save: ${(e as Error).message}` });
    }
  };
  const restore = async () => {
    try {
      const text = await pickTextFile();
      if (!text) return;
      replace(parseBackup(text));
      setMsg({ ok: true, text: 'Restored. Everything is back the way it was in that backup.' });
    } catch (e) {
      setMsg({ ok: false, text: (e as Error).message });
    }
  };

  return (
    <Screen back="Settings" title="Backup and Excel">
      <Card>
        <H2>Back up</H2>
        <T muted size={13}>{`Saves two files. Pick ${where} when asked so they're safe if you lose this device.`}</T>
        <View style={{ gap: 6, marginVertical: 12 }}>
          <T size={14}>• <T size={14} weight="semibold">Backup file (.json)</T>: everything, used to restore.</T>
          <T size={14}>• <T size={14} weight="semibold">Excel workbook (.xlsx)</T>: Summary, Bills, Cards, Card payments, Paychecks, Savings and History tabs.</T>
        </View>
        <Btn title="Back up now" onPress={backup} />
      </Card>
      <Card>
        <H2>Excel only</H2>
        <T muted size={13} style={{ marginBottom: 12 }}>Open it, filter it or send it to a tax preparer. Editing it never changes your plan.</T>
        <Btn kind="secondary" title="Save Excel workbook" onPress={excel} />
      </Card>
      <Card>
        <H2>Restore</H2>
        <T muted size={13} style={{ marginBottom: 12 }}>Pick a Keepwise backup file (.json). This replaces what's on this device.</T>
        <Btn kind="secondary" title="Restore from a backup" onPress={restore} />
      </Card>
      {msg ? <Note icon={msg.ok ? 'check' : 'alert'} color={msg.ok ? C.green : C.red} title={msg.text} /> : null}
      <T muted size={12} style={{ textAlign: 'center' }}>Automatic backup to iCloud and Google Drive comes in version 1.1.</T>
    </Screen>
  );
}
