/** Comparison history, kept in this browser. */
export interface HistoryEntry {
  id: number;
  originalText: string;
  changedText: string;
  nameA: string;
  nameB: string;
  stats: { added: number; removed: number; modified: number };
}

const STORE = 'comparisons';
const MAX_ITEMS = 30;
const MAX_LENGTH = 2_000_000;

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open('peeklets:diffalyze', 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: 'id' });
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function withStore<T>(mode: IDBTransactionMode, work: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction(STORE, mode);
      const req = work(tx.objectStore(STORE));
      tx.oncomplete = () => resolve(req.result);
      tx.onerror = tx.onabort = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}

export async function listHistory(): Promise<HistoryEntry[]> {
  const all = await withStore<HistoryEntry[]>('readonly', (s) => s.getAll());
  return all.sort((x, y) => y.id - x.id);
}

export async function saveHistory(entry: Omit<HistoryEntry, 'id'>) {
  if (entry.originalText.length + entry.changedText.length > MAX_LENGTH) return;
  const all = await listHistory();
  const stale = all.filter((e, i) =>
    i >= MAX_ITEMS - 1 || (e.originalText === entry.originalText && e.changedText === entry.changedText));
  for (const e of stale) await deleteHistory(e.id);
  await withStore('readwrite', (s) => s.put({ ...entry, id: Date.now() }));
}

export const deleteHistory = (id: number) => withStore('readwrite', (s) => s.delete(id));
export const clearHistory = () => withStore('readwrite', (s) => s.clear());
