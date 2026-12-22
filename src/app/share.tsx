import { useState } from 'react';
import { Platform, Share } from 'react-native';
import { backupJson } from '../core/exporter';
import { rollForward } from '../core/actions';
import { decode } from '../core/schema';
import { fmtDay, toISO } from '../core/dates';
import type { MirvaData } from '../core/types';
import { pickTextFile, saveFile } from '../lib/files';
import { canConnect, connect, type Folder } from '../lib/folder';
import { useStore } from '../state/store';
import { Btn, Card, H2, Row, Screen, T } from '../ui/kit';
import { C, money } from '../ui/theme';
import { router } from 'expo-router';

export default function SharePlan() {
  const { data, forecast: f, change, todayISO, demo } = useStore();
  const [folder, setFolder] = useState<Folder>();
  const [files, setFiles] = useState<string[]>([]);
  const [preview, setPreview] = useState<MirvaData>();
  const [status, setStatus] = useState('');
  const summary =
    'Mirva · ' +
    (data.reviewed && toISO(new Date(data.balance.asOf)) === todayISO ? 'Available' : 'Estimate') +
    ' ' +
    money(f.safeToUse) +
    (f.nextPayday ? ' until ' + fmtDay(f.nextPayday.date) : ' over ' + data.settings.horizonDays + ' days') +
    '. Balance updated ' +
    toISO(new Date(data.balance.asOf)) +
    '.';
  async function run(task: () => Promise<void>) {
    setStatus('');
    try {
      await task();
    } catch (e) {
      setStatus(
        e instanceof Error && e.name === 'AbortError'
          ? 'Cancelled.'
          : 'Could not complete that action. Check the file and access permissions.',
      );
    }
  }
  function inspect(text: string) {
    const p = decode(text);
    if (p.accounts.length !== 1) throw new Error('Choose a single plan');
    setPreview(rollForward(p.accounts[0], todayISO));
  }
  return (
    <Screen title="Share plan" back="Back">
      <Card>
        <H2>Summary only</H2>
        <T>{summary}</T>
        <Btn
          title={Platform.OS === 'web' ? 'Copy summary' : 'Share summary'}
          icon="share"
          onPress={() =>
            run(async () => {
              if (Platform.OS === 'web') {
                await navigator.clipboard.writeText(summary);
                setStatus('Summary copied.');
              } else await Share.share({ message: summary });
            })
          }
        />
      </Card>
      <Card>
        <H2>Send a copy</H2>
        <T muted>
          Includes the active account’s balances, commitments and full history in plain text. Share only with people you trust.
          Imports create a separate copy.
        </T>
        <Btn
          title="Export this plan"
          kind="secondary"
          onPress={() => run(() => saveFile('Mirva-' + todayISO + '.json', backupJson(data), 'application/json'))}
        />
        <Btn
          title="Import a copy"
          kind="secondary"
          onPress={() =>
            run(async () => {
              setPreview(undefined);
              const s = await pickTextFile();
              if (s) inspect(s);
            })
          }
        />
      </Card>
      <Card>
        <H2>Shared folder</H2>
        <T muted>
          Invite your household to a dedicated OneDrive, Google Drive or iCloud Drive folder. Your drive provider syncs the files.
          Save a new copy after edits and review incoming versions here. Changes are never merged automatically.
        </T>
        {canConnect ? (
          <>
            <Btn
              title={folder ? 'Change folder' : 'Choose synced folder'}
              onPress={() =>
                run(async () => {
                  const next = await connect();
                  setFiles(await next.list());
                  setFolder(next);
                })
              }
            />
            {folder && (
              <>
                <T>{folder.name}</T>
                <Btn
                  title="Save new revision"
                  disabled={demo}
                  onPress={() =>
                    run(async () => {
                      await folder.write(backupJson(data));
                      setFiles(await folder.list());
                      setStatus('Revision saved to folder.');
                    })
                  }
                />
                <Btn title="Check for updates" kind="secondary" onPress={() => run(async () => setFiles(await folder.list()))} />
                {files.map((name) => (
                  <Row
                    key={name}
                    label={name.slice(name.indexOf('-') + 1).slice(0, 19)}
                    sub="Review revision"
                    onPress={() =>
                      run(async () => {
                        setPreview(undefined);
                        inspect(await folder.read(name));
                      })
                    }
                  />
                ))}
              </>
            )}
          </>
        ) : (
          <T color={C.gold}>Use Export and Import above with the shared folder in your file picker.</T>
        )}
      </Card>
      {!!status && <T>{status}</T>}
      {preview && (
        <Card>
          <H2>Import as a separate account?</H2>
          <T>
            {(preview.accountName ?? 'Checking') +
              ' · ' +
              money(preview.balance.amount) +
              ' · ' +
              preview.bills.length +
              ' bills · ' +
              preview.payments.length +
              ' payments'}
          </T>
          <Row label="Balance" amount={money(data.balance.amount) + ' → ' + money(preview.balance.amount)} />
          <Row label="Payments" amount={data.payments.length + ' → ' + preview.payments.length} />
          <Row label="Bills" amount={data.bills.length + ' → ' + preview.bills.length} />
          <Btn
            title="Import account"
            disabled={demo}
            onPress={() => {
              change((p) => ({
                ...p,
                active: p.accounts.length,
                accounts: [
                  ...p.accounts,
                  {
                    ...preview,
                    reviewed: false,
                    settings: { ...preview.settings, notifications: false },
                    accountName: (preview.accountName ?? 'Checking') + ' (copy)',
                  },
                ],
              }));
              router.replace('/');
            }}
          />
          <Btn kind="secondary" title="Cancel" onPress={() => setPreview(undefined)} />
        </Card>
      )}
    </Screen>
  );
}
