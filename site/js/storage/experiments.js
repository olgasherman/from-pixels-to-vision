// Saved experiments in IndexedDB. Main thread only; the OpenCV worker never touches storage.
// Contract: docs/design/storage-api.md. Research: docs/03-indexeddb.md, docs/05-troubleshooting.md §5.4.
//
// Rules this module enforces:
//  - Nothing is saved unless the caller calls saveExperiment() (the user clicked Save).
//  - The whole record is built BEFORE the transaction opens; "saved" means tx.oncomplete.
//  - Every connection closes on versionchange, so upgrades and resets are never stuck on this tab.
//  - Schema changes only through the migration ladder below, with a version bump.

export const DB_NAME = 'pixels-to-vision';
export const DB_VERSION = 1;
export const STORE = 'experiments';
export const SCHEMA_VERSION = 1;
export const APP_VERSION = '1.0.0';
export const MAX_NAME_LENGTH = 80;

/** Error codes the UI can switch on. `invalid` and `unknown` are extras beyond the four pinned codes. */
export const ERROR_CODES = Object.freeze(['quota', 'unavailable', 'blocked', 'version', 'invalid', 'unknown']);

export class StorageError extends Error {
  constructor(code, message, original) {
    super(message);
    this.name = 'StorageError';
    this.code = code;
    this.original = original ?? null; // the DOMException / Error that caused it
  }
}

const MESSAGES = {
  quota: 'Storage is full. Delete an older experiment and try again.',
  unavailable: 'Saving is not available in this browser right now (private mode or blocked storage). Your work is still on screen.',
  blocked: 'Another tab of this app is open. Close it and try again.',
  version: 'This page is out of date. Reload it to continue.',
  invalid: 'Invalid input.',
  unknown: 'Something went wrong with saved experiments. Your work is still on screen.',
};

/** Map any thrown value to a StorageError. Already-mapped errors pass through. */
export function toStorageError(err) {
  if (err instanceof StorageError) return err;
  const name = err && err.name;
  let code = 'unknown';
  if (name === 'QuotaExceededError') code = 'quota';
  else if (name === 'VersionError') code = 'version';
  else if (['InvalidStateError', 'SecurityError', 'NotFoundError', 'UnknownError', 'AbortError', 'NotSupportedError'].includes(name)) code = 'unavailable';
  else if (err instanceof ReferenceError || err instanceof TypeError && /indexedDB/i.test(err.message)) code = 'unavailable';
  return new StorageError(code, MESSAGES[code], err);
}

// ---- shared connection -------------------------------------------------------------------------

let dbPromise = null;                 // lazily opened, shared by every operation
let handlers = { onBlocked: null, onVersionChange: null };

function runMigrations(db, oldVersion) {
  // Migration ladder: each block runs once, in order. Never re-create existing stores.
  if (oldVersion < 1) {
    const store = db.createObjectStore(STORE, { keyPath: 'id' });
    store.createIndex('createdAt', 'createdAt', { unique: false });
  }
  // if (oldVersion < 2) { ...only the v1 -> v2 change... }   (bump DB_VERSION and SCHEMA_VERSION too)
}

/**
 * Open (or reuse) the shared connection. Optional handlers are remembered for later reopens.
 *  - onBlocked(): another tab holds an older connection that is blocking an upgrade.
 *  - onVersionChange(): this connection was closed because another tab upgraded or reset the database.
 * Rejects with StorageError. Every other function calls this lazily, so calling it first is optional.
 */
export function openExperimentsDb({ onBlocked, onVersionChange } = {}) {
  if (onBlocked) handlers.onBlocked = onBlocked;
  if (onVersionChange) handlers.onVersionChange = onVersionChange;
  if (dbPromise) return dbPromise;

  const attempt = new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new StorageError('unavailable', MESSAGES.unavailable, null));
      return;
    }
    let req;
    try { req = indexedDB.open(DB_NAME, DB_VERSION); } catch (e) { reject(toStorageError(e)); return; }
    req.onupgradeneeded = (e) => runMigrations(req.result, e.oldVersion);
    req.onblocked = () => { if (handlers.onBlocked) handlers.onBlocked(); }; // open stays pending until the other tab closes
    req.onerror = (e) => { e.preventDefault?.(); reject(toStorageError(req.error)); }; // includes VersionError
    req.onsuccess = () => {
      const db = req.result;
      db.onversionchange = () => {
        db.close();
        if (dbPromise === attempt) dbPromise = null;
        if (handlers.onVersionChange) handlers.onVersionChange();
      };
      db.onclose = () => { if (dbPromise === attempt) dbPromise = null; }; // abnormal close: reopen lazily
      resolve(db);
    };
  });
  dbPromise = attempt;
  attempt.catch(() => { if (dbPromise === attempt) dbPromise = null; });
  return attempt;
}

// Run `work(db)`; if the shared connection was closed under us, reopen once and retry.
async function withDb(work) {
  for (let tries = 0; ; tries++) {
    const db = await openExperimentsDb();
    try {
      return await work(db);
    } catch (e) {
      const closed = e && e.name === 'InvalidStateError' && !(e instanceof StorageError);
      if (closed && tries === 0) { dbPromise = null; continue; }
      throw toStorageError(e);
    }
  }
}

// ---- helpers -----------------------------------------------------------------------------------

let lastCreatedAt = 0;
function nextCreatedAt() {            // strictly increasing, so "newest first" is stable within a tab
  lastCreatedAt = Math.max(Date.now(), lastCreatedAt + 1);
  return lastCreatedAt;
}

function isTriple(a) { return Array.isArray(a) && a.length === 3 && a.every(Number.isFinite); }
function invalid(message) { return new StorageError('invalid', message, null); }

function validateName(name) {
  if (typeof name !== 'string') throw invalid('Give the experiment a name.');
  const trimmed = name.trim();
  if (!trimmed) throw invalid('Give the experiment a name.');
  if (trimmed.length > MAX_NAME_LENGTH) throw invalid(`Use ${MAX_NAME_LENGTH} characters or fewer for the name.`);
  return trimmed;
}

function lightFields(r) {
  return {
    id: r.id, name: r.name, createdAt: r.createdAt, coverage: r.coverage,
    selected: r.selected, total: r.total, thresholds: r.thresholds,
    width: r.width, height: r.height, imageName: r.imageName,
  };
}

// ---- public API --------------------------------------------------------------------------------

/**
 * Save one experiment. Call only from an explicit user action.
 * Resolves to the new id once the transaction has COMPLETED. Rejects with StorageError
 * (code: invalid, quota, unavailable, blocked, version, unknown).
 */
export async function saveExperiment({ name, image, imageName, width, height, thresholds, coverage, selected, total } = {}) {
  // 1. Validate and build the WHOLE record first. No await happens between here and put().
  const cleanName = validateName(name);
  if (!(image instanceof Blob)) throw invalid('Missing image.');
  if (!thresholds || !isTriple(thresholds.lower) || !isTriple(thresholds.upper)) throw invalid('Missing thresholds.');
  const record = {
    id: crypto.randomUUID(),
    name: cleanName,
    createdAt: nextCreatedAt(),
    image,                                   // the ORIGINAL Blob, stored as-is
    imageType: image.type,
    imageName: typeof imageName === 'string' ? imageName : '',
    width, height,
    thresholds: { lower: [...thresholds.lower], upper: [...thresholds.upper] },
    coverage, selected, total,
    appVersion: APP_VERSION,
    schemaVersion: SCHEMA_VERSION,
  };

  // 2. Only now open the transaction. Resolve on oncomplete, not request.onsuccess.
  return withDb((db) => new Promise((resolve, reject) => {
    let tx;
    try { tx = db.transaction(STORE, 'readwrite'); } catch (e) { reject(e); return; }
    try { tx.objectStore(STORE).put(record); } catch (e) { reject(e); return; }
    tx.oncomplete = () => resolve(record.id);
    tx.onerror = (e) => { e.preventDefault?.(); reject(tx.error); };
    tx.onabort = () => reject(tx.error || new DOMException('Transaction aborted', 'AbortError'));
  }));
}

/** Newest first, WITHOUT the image Blob: { id, name, createdAt, coverage, selected, total, thresholds, width, height, imageName }. */
export function listExperiments() {
  return withDb((db) => new Promise((resolve, reject) => {
    const out = [];
    const tx = db.transaction(STORE, 'readonly');
    const req = tx.objectStore(STORE).index('createdAt').openCursor(null, 'prev');
    req.onsuccess = () => {
      const cursor = req.result;
      if (!cursor) return;
      out.push(lightFields(cursor.value));
      cursor.continue();
    };
    tx.oncomplete = () => resolve(out);
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error || new DOMException('Transaction aborted', 'AbortError'));
  }));
}

/** The full record including `image` (a Blob), or null if the id does not exist. The caller owns the object URL. */
export function getExperiment(id) {
  return withDb((db) => new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readonly');
    const req = tx.objectStore(STORE).get(id);
    tx.oncomplete = () => resolve(req.result ?? null);
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error || new DOMException('Transaction aborted', 'AbortError'));
  }));
}

/** Delete one experiment (the UI confirms first). Resolves when committed. Deleting an unknown id succeeds. */
export function deleteExperiment(id) {
  return withDb((db) => new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error || new DOMException('Transaction aborted', 'AbortError'));
  }));
}

/**
 * Delete the whole database. Closes this tab's own connection first, then deleteDatabase.
 * Other tabs close on versionchange, so it normally is not blocked. If it is, `onBlocked` is called
 * and the promise stays pending until the other tab closes (the delete then proceeds).
 * The next operation reopens and recreates an empty v1 database.
 */
export async function resetAppData({ onBlocked } = {}) {
  const pending = dbPromise;
  dbPromise = null;
  if (pending) { try { (await pending).close(); } catch { /* open had failed: nothing to close */ } }
  if (typeof indexedDB === 'undefined') throw new StorageError('unavailable', MESSAGES.unavailable, null);
  return new Promise((resolve, reject) => {
    let req;
    try { req = indexedDB.deleteDatabase(DB_NAME); } catch (e) { reject(toStorageError(e)); return; }
    req.onblocked = () => { if (onBlocked) onBlocked(); else if (handlers.onBlocked) handlers.onBlocked(); };
    req.onsuccess = () => resolve();
    req.onerror = () => reject(toStorageError(req.error));
  });
}

/** { usage, quota } in bytes (both approximate), or null when the browser has no estimate(). Never throws. */
export async function storageEstimate() {
  try {
    if (!navigator.storage || !navigator.storage.estimate) return null;
    const { usage, quota } = await navigator.storage.estimate();
    return { usage, quota };
  } catch {
    return null;
  }
}
