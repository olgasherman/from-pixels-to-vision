// Reference pattern for the storage module (docs/03 §3.2–3.7). Main thread, promise-based.
// Database name is a parameter so examples don't touch the app's real database.
export const SCHEMA_VERSION = 1;

export function openDb(name = 'pixels-to-vision', version = SCHEMA_VERSION, { onBlocked, onVersionChange } = {}) {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(name, version);
    req.onupgradeneeded = (e) => {
      const db = req.result;
      // Migration ladder: each block runs once, in order, never re-creating existing stores.
      if (e.oldVersion < 1) {
        const store = db.createObjectStore('experiments', { keyPath: 'id' });
        store.createIndex('createdAt', 'createdAt', { unique: false });
      }
      // if (e.oldVersion < 2) { … future migration … }
    };
    req.onblocked = () => onBlocked && onBlocked();       // another tab holds an older connection
    req.onerror = () => reject(req.error);                // includes VersionError
    req.onsuccess = () => {
      const db = req.result;
      db.onversionchange = () => { db.close(); onVersionChange && onVersionChange(); }; // let upgrades/deletes proceed
      resolve(db);
    };
  });
}

// Build the WHOLE record first, then open the transaction (it auto-commits when idle).
export function makeRecord({ name, image, width, height, thresholds, coverage }) {
  return {
    id: crypto.randomUUID(),
    name,
    createdAt: Date.now(),
    image,                         // the original Blob/File, stored as-is
    imageType: image.type,
    width, height, thresholds, coverage,
    appVersion: '0.0.0-example',
    schemaVersion: SCHEMA_VERSION,
  };
}

export function saveExperiment(db, record) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction('experiments', 'readwrite');
    tx.objectStore('experiments').put(record);
    tx.oncomplete = () => resolve(record.id);             // success = committed, not request.onsuccess
    tx.onerror = () => reject(tx.error);                  // e.g. QuotaExceededError
    tx.onabort = () => reject(tx.error);
  });
}

// Newest first, without returning the image Blobs (keeps the list light).
export function listExperiments(db) {
  return new Promise((resolve, reject) => {
    const out = [];
    const tx = db.transaction('experiments', 'readonly');
    const req = tx.objectStore('experiments').index('createdAt').openCursor(null, 'prev');
    req.onsuccess = () => {
      const cursor = req.result;
      if (!cursor) return;
      const { image, ...meta } = cursor.value;
      out.push(meta);
      cursor.continue();
    };
    tx.oncomplete = () => resolve(out);
    tx.onerror = () => reject(tx.error);
  });
}

export function getExperiment(db, id) {
  return new Promise((resolve, reject) => {
    const req = db.transaction('experiments', 'readonly').objectStore('experiments').get(id);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export function deleteExperiment(db, id) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction('experiments', 'readwrite');
    tx.objectStore('experiments').delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

// Reset all data: close our connection first, then delete the database.
export function resetAllData(db, name = 'pixels-to-vision', { onBlocked } = {}) {
  if (db) db.close();
  return new Promise((resolve, reject) => {
    const req = indexedDB.deleteDatabase(name);
    req.onblocked = () => onBlocked && onBlocked();
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}
