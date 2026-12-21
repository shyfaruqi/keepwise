import { openDatabaseAsync } from 'expo-sqlite';
let connection: ReturnType<typeof initialize> | undefined;
function open() {
  connection ??= initialize().catch((error) => {
    connection = undefined;
    throw error;
  });
  return connection;
}
async function initialize() {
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
export async function commit(revision: number, body: string, purge = false) {
  const db = await open();
  const result = await db.runAsync(
    'UPDATE plans SET previous=CASE WHEN ? THEN NULL ELSE body END, body=?, revision=revision+1 WHERE revision=? AND id=1',
    purge ? 1 : 0,
    body,
    revision,
  );
  if (!result.changes) throw new Error('Plan changed elsewhere. Reopen Keepwise before editing.');
}
