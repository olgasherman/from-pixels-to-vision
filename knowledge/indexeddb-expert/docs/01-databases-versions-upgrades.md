# Databases, versions, upgrades and blocked upgrades

Reference note for `indexeddb-expert`.

## Sources
| Source | Official URL | How it was read |
|---|---|---|
| MDN Using IndexedDB | <https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API/Using_IndexedDB> | mdn/content GitHub source |
| MDN `IDBFactory.open()` | <https://developer.mozilla.org/en-US/docs/Web/API/IDBFactory/open> | mdn/content |
| MDN `IDBDatabase.createObjectStore()` | <https://developer.mozilla.org/en-US/docs/Web/API/IDBDatabase/createObjectStore> | mdn/content |
| MDN `IDBObjectStore.createIndex()` | <https://developer.mozilla.org/en-US/docs/Web/API/IDBObjectStore/createIndex> | mdn/content |
| MDN `blocked` event | <https://developer.mozilla.org/en-US/docs/Web/API/IDBOpenDBRequest/blocked_event> | mdn/content |
| MDN `IDBVersionChangeEvent` | <https://developer.mozilla.org/en-US/docs/Web/API/IDBVersionChangeEvent> | mdn/content |
| W3C IndexedDB 3.0 | <https://w3c.github.io/IndexedDB/> | not re-read in Step 7; see `docs/03` |
| Project research | `docs/03-indexeddb.md` §3.2–3.3 | repository |

## Rules
- ✅ MDN `createObjectStore`: "This method can be called *only* within a `versionchange` transaction". The same holds for `createIndex`. **Schema changes happen only in `onupgradeneeded`.**
- ✅ MDN: on `upgradeneeded`, "the database will already have the object stores from the previous version", so write a **migration ladder** keyed on `event.oldVersion`:
```js
req.onupgradeneeded = (e) => {
  const db = req.result;
  if (e.oldVersion < 1) {
    const store = db.createObjectStore('experiments', { keyPath: 'id' });
    store.createIndex('createdAt', 'createdAt', { unique: false });
  }
  // if (e.oldVersion < 2) { …only the v1→v2 change… }
};
```
- ✅ MDN `blocked`: fires "when an open connection to a database is blocking a `versionchange` transaction on the same database".
- ✅ MDN: other tabs must acknowledge, so every connection sets `db.onversionchange = () => db.close()` and tells the user to reload.
- ✅ MDN: listen for `VersionError`. It occurs when an old page opens with a **lower** version than the database has.

## Verified behavior (🔎 run, Chromium, `../examples/02-blocked-upgrade`)
| Scenario | Observed |
|---|---|
| v1 connection open, `open(v2)` | `blocked` fires; `upgradeneeded` does **not** run yet |
| Old connection closes | the upgrade 1→2 runs and succeeds |
| Old connection has `onversionchange = close` | v3 upgrades without getting stuck |
| `open(v1)` on a v3 database | `VersionError` |

## Schema v1 for this app (design from `docs/03 §3.2`, implemented in `../examples/01-save-list-restore/experiments-store.js`)
| Field | Type | Notes |
|---|---|---|
| `id` | string (`crypto.randomUUID()`) | keyPath. ✅ MDN: a v4 UUID from a CSPRNG (secure context) |
| `name` | string | from the user |
| `createdAt` | number (ms) | indexed, for newest-first lists |
| `image` | **Blob** (the original upload) | stored as-is, not base64 |
| `imageType`, `width`, `height` | string, number, number | for display without decoding |
| `thresholds` | `{ lower:[h,s,v], upper:[h,s,v], wrap? }` | OpenCV units |
| `coverage` | number (%) | as shown when saved |
| `schemaVersion`, `appVersion` | number, string | for future migrations |
