/**
 * Minimal promise wrapper over IndexedDB for media (sketches, photos).
 * Images are far too large for localStorage (≈5 MB limit), so projects only store keys.
 */
const DB = 'cineflow-media';
const STORE = 'blobs';
let dbp: Promise<IDBDatabase> | null = null;

function open(): Promise<IDBDatabase> {
  if (!dbp) {
    dbp = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB, 1);
      req.onupgradeneeded = () => req.result.createObjectStore(STORE);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }
  return dbp;
}

async function tx<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  return new Promise((resolve, reject) => {
    const req = fn(db.transaction(STORE, mode).objectStore(STORE));
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export const mediaSet = (key: string, value: Blob | string) => tx('readwrite', (s) => s.put(value, key)).then(() => key);
export const mediaGet = (key: string) => tx<Blob | string | undefined>('readonly', (s) => s.get(key));
export const mediaDel = (key: string) => tx('readwrite', (s) => s.delete(key)).then(() => undefined);
export const mediaKeys = () => tx<IDBValidKey[]>('readonly', (s) => s.getAllKeys());
export const mediaClear = () => tx('readwrite', (s) => s.clear()).then(() => undefined);

/** Test helper: forget the cached connection (fake-indexeddb resets between tests). */
export const _resetMediaDB = () => {
  dbp = null;
};
