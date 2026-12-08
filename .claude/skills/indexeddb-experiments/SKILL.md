---
name: indexeddb-experiments
description: The IndexedDB design for saved experiments. Covers the database schema, Blob storage of the original image, version upgrades with onblocked/onversionchange, transaction rules, quotas, restore, delete and reset-all. Use when saving, listing, restoring or deleting experiments, or when changing the storage schema.
user-invocable: false
---

# Saved experiments in IndexedDB

Research: `docs/03-indexeddb.md` (all sections). Owner: `indexeddb-expert`. Changing the schema needs that agent's approval.

## Schema v1
- DB `pixels-to-vision`, version `1`. Store `experiments`, `keyPath: "id"`, with index `createdAt` (non-unique).
- Record:
  `{ id, name, createdAt, image: Blob, imageType, width, height, thresholds: {lower:[h,s,v], upper:[h,s,v], wrapRed}, coverage, appVersion, schemaVersion: 1 }`
- Store the **original Blob and the settings only**. The mask and isolated image are recomputed on restore.

## Rules
1. **Save only when the user explicitly clicks Save.** Never save automatically.
2. Runs on the **main thread** in the `storage` module. The OpenCV worker never touches IndexedDB.
3. Every `open()` sets `onupgradeneeded`, `onsuccess`, `onerror` **and `onblocked`**. Every connection sets `db.onversionchange = () => { db.close(); /* ask to reload */ }`.
4. `onupgradeneeded` is a migration ladder: `if (oldVersion < 1) {…}`, then `if (oldVersion < 2) {…}`. Never lower the version. Handle `VersionError`.
5. ✅ Transactions auto-commit once no request is pending. **Build the whole record before opening the transaction.** Never `await` non-IndexedDB work inside one, or you get `TransactionInactiveError`.
6. Report a save as successful on `tx.oncomplete`, not on `request.onsuccess`.
7. Catch `QuotaExceededError` and show a friendly message. Optionally show `navigator.storage.estimate()`.
8. On restore, create an object URL from the Blob and `URL.revokeObjectURL()` it when replaced.

## Operations
| Action | Mode | Call |
|---|---|---|
| Save | readwrite | `put(record)`, then confirm on `oncomplete` |
| List (newest first) | readonly | `index('createdAt').openCursor(null, 'prev')` |
| Restore | readonly | `get(id)` → Blob → image → worker → apply thresholds |
| Delete | readwrite | `delete(id)` after confirmation |
| Reset all | n/a | `db.close()` → `indexedDB.deleteDatabase('pixels-to-vision')`, which also fires `blocked` if other tabs are open |

## User-facing facts
- Data stays in **this browser only**. It is removed by clearing site data or ending private mode, and in Safari after 7 days without interaction (✅ MDN).
- ✅ Quotas: Chrome up to 60% of disk, Firefox the smaller of 10% or 10 GiB, Safari about 60%.
- `navigator.storage.persist()` is optional. Call it from the main thread only, after the first save.
