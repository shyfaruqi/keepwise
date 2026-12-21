// WebView2 and browsers support IndexedDB without shared memory or isolation headers.
interface Snapshot {
  revision: number;
  body: string | null;
  previous: string | null;
}
function transact(change?: (row: Snapshot) => Snapshot): Promise<Snapshot> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('keepwise', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('plans');
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error('Close other Keepwise windows and retry.'));
    request.onsuccess = () => {
      const db = request.result;
      const tx = db.transaction('plans', change ? 'readwrite' : 'readonly');
      const store = tx.objectStore('plans');
      let row: Snapshot;
      const read = store.get(1);
      read.onsuccess = () => {
        row = read.result ?? { revision: 0, body: null, previous: null };
        if (change) {
          try {
            store.put(change(row), 1);
          } catch (error) {
            tx.abort();
            reject(error);
          }
        }
      };
      tx.oncomplete = () => {
        db.close();
        resolve(row);
      };
      tx.onabort = () => {
        db.close();
        reject(tx.error);
      };
    };
  });
}
export const readPlan = () => transact();
export async function commit(revision: number, body: string, purge = false) {
  await transact((row) => {
    if (row.revision !== revision) throw new Error('Plan changed in another window. Reload before editing.');
    return { revision: revision + 1, previous: purge ? null : row.body, body };
  });
}
