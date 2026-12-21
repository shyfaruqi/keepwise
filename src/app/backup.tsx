import { useState } from 'react';
import { Platform, View } from 'react-native';
import { decode, type Portfolio } from '../core/schema';
import { backupJson, buildWorkbook } from '../core/exporter';
import { useStore } from '../state/store';
import { saveFile, pickTextFile } from '../lib/files';
import { Btn, Card, H2, Note, Screen, T } from '../ui/kit';
import { C } from '../ui/theme';

export default function Backup() {
  const { data, portfolio, restore: apply, todayISO, recoverable, recover, demo } = useStore();
  const [preview, setPreview] = useState<Portfolio>();
  const [undo, setUndo] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const where =
    Platform.OS === 'ios'
      ? 'iCloud Drive (Save to Files)'
      : Platform.OS === 'android'
        ? 'Google Drive'
        : 'your iCloud Drive or Google Drive folder';

  const backup = async () => {
    try {
      await saveFile(`Keepwise backup ${todayISO}.json`, backupJson(portfolio), 'application/json');
      await saveFile(
        `Keepwise ${todayISO}.xlsx`,
        buildWorkbook(data),
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      );
      setMsg({ ok: true, text: 'Exports requested. Check both files in your chosen destination.' });
    } catch (e) {
      setMsg({ ok: false, text: `Couldn't save: ${(e as Error).message}` });
    }
  };
  const excel = async () => {
    try {
      await saveFile(
        `Keepwise ${todayISO}.xlsx`,
        buildWorkbook(data),
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      );
    } catch (e) {
      setMsg({ ok: false, text: `Couldn't save: ${(e as Error).message}` });
    }
  };
  const restore = async () => {
    setPreview(undefined);
    try {
      const text = await pickTextFile();
      if (!text) return;
      setPreview(decode(text));
      setMsg(null);
    } catch {
      setMsg({ ok: false, text: 'Could not read a valid Keepwise backup. Your current plan is unchanged.' });
    }
  };

  return (
    <Screen back="Settings" title="Backup and Excel">
      <Card>
        <H2>Back up</H2>
        <T muted size={13}>{`Saves two files. Pick ${where} when asked so they're safe if you lose this device.`}</T>
        <View style={{ gap: 6, marginVertical: 12 }}>
          <T size={14}>
            •{' '}
            <T size={14} weight="semibold">
              Backup file (.json)
            </T>
            : everything, used to restore.
          </T>
          <T size={14}>
            •{' '}
            <T size={14} weight="semibold">
              Excel workbook (.xlsx)
            </T>
            : Summary, Bills, Cards, Card payments, Paychecks, Savings and History tabs.
          </T>
        </View>
        <Btn title="Back up now" onPress={backup} />
      </Card>
      <Card>
        <H2>Excel only</H2>
        <T muted size={13} style={{ marginBottom: 12 }}>
          Open it, filter it or send it to a tax preparer. Editing it never changes your plan.
        </T>
        <Btn kind="secondary" title="Save Excel workbook" onPress={excel} />
      </Card>
      <Card>
        <H2>Restore</H2>
        <T muted size={13} style={{ marginBottom: 12 }}>
          Pick a Keepwise backup file (.json). Review the contents before replacing all accounts.
        </T>
        <Btn kind="secondary" title="Restore from a backup" onPress={restore} />
      </Card>
      {preview && (
        <Card>
          <H2>Replace all accounts?</H2>
          {preview.accounts.map((a, i) => (
            <T key={i}>
              {(a.accountName ?? 'Checking') + ' · ' + a.bills.length + ' bills · ' + a.payments.length + ' payments'}
            </T>
          ))}
          <Btn title="Cancel" kind="secondary" onPress={() => setPreview(undefined)} />
          <Btn
            title="Confirm replacement"
            kind="danger"
            onPress={() => {
              apply(preview);
              setPreview(undefined);
              setMsg({ ok: true, text: 'Plan loaded. Verify your balances.' });
            }}
          />
        </Card>
      )}
      {!demo &&
        recoverable &&
        (undo ? (
          <Card>
            <T>Replace all plans with the last saved revision?</T>
            <Btn
              title="Confirm recovery"
              onPress={() => {
                recover();
                setUndo(false);
              }}
            />
            <Btn title="Cancel" kind="secondary" onPress={() => setUndo(false)} />
          </Card>
        ) : (
          <Btn kind="secondary" title="Recover previous revision" onPress={() => setUndo(true)} />
        ))}
      {msg ? <Note icon={msg.ok ? 'check' : 'alert'} color={msg.ok ? C.green : C.red} title={msg.text} /> : null}
      <T muted size={12} style={{ textAlign: 'center' }}>
        JSON includes all accounts. Excel covers the active account. Keep these unencrypted files private.
      </T>
    </Screen>
  );
}
