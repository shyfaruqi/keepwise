import { openDatabaseAsync } from 'expo-sqlite';
async function open() {
  const db = await openDatabaseAsync('keepwise.db');
  await db.execAsync(
    'PRAGMA journal_mode=WAL; CREATE TABLE IF NOT EXISTS plans(id INTEGER PRIMARY KEY, revision INTEGER, body TEXT, previous TEXT); INSERT OR IGNORE INTO plans VALUES(1,0,NULL,NULL)',
  );
  return db;
}
export async function readPlan() {
  const db = await open();
  return (await db.getFirstAsync<{ revision: number; body: string | null; previous: string | null }>(
    'SELECT * FROM plans WHERE id=1',
  ))!;
}
export async function commit(revision: number, body: string) {
  const db = await open();
  const result = await db.runAsync(
    'UPDATE plans SET previous=body, body=?, revision=revision+1 WHERE revision=? AND id=1',
    body,
    revision,
  );
  if (!result.changes) throw new Error('Plan changed elsewhere. Reopen Keepwise before editing.');
}
