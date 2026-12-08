# 3. IndexedDB for Saved Experiments

Scope: storing experiments locally **only when the user explicitly saves**. An experiment holds the original image as a Blob, the HSV threshold settings, a name, the date and the coverage. This file covers schema and versions, transactions, storage limits, restore, delete and full reset.

Labels: ✅ Verified (docs) · 🔎 Verified (source) · 🧮 Derived · ⚠️ Assumption. See the [README](README.md#evidence-labels-used-in-every-file).

## Sources

All MDN pages were read from [mdn/content](https://github.com/mdn/content). The Chrome page was read from the archived [GoogleChrome/developer.chrome.com](https://github.com/GoogleChrome/developer.chrome.com) source.

| Source | URL |
|---|---|
| IndexedDB API | <https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API> |
| Using IndexedDB | <https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API/Using_IndexedDB> |
| IndexedDB key characteristics and basic terminology | <https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API/Basic_Terminology> |
| `IDBFactory.open()` | <https://developer.mozilla.org/en-US/docs/Web/API/IDBFactory/open> |
| `IDBFactory.deleteDatabase()` | <https://developer.mozilla.org/en-US/docs/Web/API/IDBFactory/deleteDatabase> |
| `blocked` event | <https://developer.mozilla.org/en-US/docs/Web/API/IDBOpenDBRequest/blocked_event> |
| `upgradeneeded` event | <https://developer.mozilla.org/en-US/docs/Web/API/IDBOpenDBRequest/upgradeneeded_event> |
| `versionchange` event | <https://developer.mozilla.org/en-US/docs/Web/API/IDBDatabase/versionchange_event> |
| `close` event | <https://developer.mozilla.org/en-US/docs/Web/API/IDBDatabase/close_event> |
| `IDBTransaction` | <https://developer.mozilla.org/en-US/docs/Web/API/IDBTransaction> |
| Storage quotas and eviction criteria | <https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria> |
| `StorageManager.estimate()` | <https://developer.mozilla.org/en-US/docs/Web/API/StorageManager/estimate> |
| `StorageManager.persist()` | <https://developer.mozilla.org/en-US/docs/Web/API/StorageManager/persist> |
| Chrome DevTools: View and change IndexedDB data | <https://developer.chrome.com/docs/devtools/storage/indexeddb> |
| W3C IndexedDB specification | <https://w3c.github.io/IndexedDB/> |

---

## 3.1 Why IndexedDB (and not localStorage)

- ✅ **Verified (MDN):** "IndexedDB is a low-level API for client-side storage of significant amounts of structured data, including files/blobs."
- ✅ **Verified (MDN, Basic Terminology):** "Blobs and files can be stored."
- ✅ **Verified (MDN):** IndexedDB is available in Web Workers.
- ✅ **Verified (MDN, Using IndexedDB → Security):** "IndexedDB uses the same-origin principle … it cannot be accessed by any other origin."
- 🧮 **Derived:** localStorage holds strings only. An image would need base64, which is about 33% larger and blocks the main thread. IndexedDB stores the original `File`/`Blob` directly, so it is the right choice.

## 3.2 Proposed schema (version 1)

| Item | Value |
|---|---|
| Database name | `pixels-to-vision` |
| Version | `1` |
| Object store | `experiments`, `keyPath: "id"` (UUID from `crypto.randomUUID()`) |
| Index | `createdAt` (non-unique), used to list newest first |

Experiment record:

```js
{
  id: "b3e1…",                 // string, keyPath
  name: "Red apples",          // user-provided
  createdAt: 1765152000000,    // Date.now(); or a Date (Dates are storable)
  image: Blob,                 // ORIGINAL uploaded file (type e.g. image/jpeg)
  imageType: "image/jpeg",
  width: 4032, height: 3024,   // original dimensions (display / sanity check)
  thresholds: { lower: [h,s,v], upper: [h,s,v], wrapRed: false },
  coverage: 23.4,              // percent, as computed at save time
  appVersion: "1.0.0",         // helps future migrations
  schemaVersion: 1
}
```

- ✅ **Verified (MDN, Using IndexedDB):** `createObjectStore(name, { keyPath })` and `createIndex(name, keyPath, { unique })` may only be called during an upgrade (a `versionchange` transaction). "To change the 'schema' … the transaction must be in `versionchange` mode."
- 🧮 **Derived:** store **only the original image and the settings**. The mask and isolated image can be computed again from them on restore, which saves space and keeps one source of truth. Storing a small thumbnail Blob for the list view is optional.
- ⚠️ **Assumption:** storing the original full-resolution image (often 2–8 MB from a phone) is acceptable given the quotas in §3.5. If storage becomes a concern, store a downscaled Blob made with `canvas.toBlob()` instead and note it in the UI.

## 3.3 Opening and upgrading (database versions)

- ✅ **Verified (MDN):** "When you create a new database or increase the version number of an existing database … the `onupgradeneeded` event will be triggered." In that event, "the database will already have the object stores from the previous version … You only need to create any new object stores, or delete object stores from the previous version that are no longer needed."
- ✅ **Verified (MDN, "Version changes while a web app is open in another tab"):** when `open()` is called with a higher version, "all other open databases must explicitly acknowledge the request before you can start making changes to the database (an `onblocked` event is fired until they are closed or reloaded)."
- ✅ **Verified (MDN):** the other tab must handle `versionchange`:
  ```js
  db.onversionchange = () => { db.close(); /* tell user to reload */ };
  ```
  "If you don't do this then the upgrade won't happen until the user closes the tab."
- ✅ **Verified (MDN):** "You should also listen for `VersionError` errors", which happen when an older page opens the database with an outdated (lower) version.
- ✅ **Verified (MDN, `blocked`):** "The `blocked` handler is executed when an open connection to a database is blocking a `versionchange` transaction on the same database."

**Rules for the team:**

1. Every `open()` must set `onupgradeneeded`, `onsuccess`, `onerror` **and** `onblocked`.
2. Every opened `db` must set `onversionchange = () => db.close()`, and the UI shows "A newer version is available, please reload".
3. Write `onupgradeneeded` as a migration ladder (`if (oldVersion < 1) {…} if (oldVersion < 2) {…}`) so that future versions never re-create existing stores.
4. Never lower the version number.

## 3.4 Transactions

- ✅ **Verified (MDN):** "To read the records of an existing object store, the transaction can either be in `readonly` or `readwrite` mode. To make changes … the transaction must be in `readwrite` mode."
- ✅ **Verified (MDN):** "You can concurrently run multiple `readonly` transactions with overlapping scopes, but you can have only one `readwrite` transaction for an object store."
- ✅ **Verified (MDN, `IDBTransaction`):** "A transaction alternates between *active* and *inactive* states between event loop tasks … If no new requests are placed when the transaction is active, and there are no other outstanding requests, the transaction will automatically commit."
- ✅ **Verified (MDN):** a transaction receives `error`, `abort` and `complete` events. `commit()` "doesn't normally *have* to be called".
- ✅ **Verified (MDN):** do not tie transactions to unload events: "any transactions created in the unload event handler will never complete."

🧮 **Derived, the main pitfall:** **do not `await` unrelated async work** (for example `blob.arrayBuffer()`, `fetch` or canvas encoding) inside an open transaction. Once the transaction becomes inactive and auto-commits, later requests fail with `TransactionInactiveError`. **Prepare the full record first, then open the transaction and `put` it.**

Operations the app needs:

| Action | Mode | Call |
|---|---|---|
| Save experiment | `readwrite` | `store.put(record)`. Report success on `tx.oncomplete`, not on `request.onsuccess` |
| List experiments | `readonly` | `index('createdAt').openCursor(null, 'prev')`, or `getAll()` and then sort |
| Restore experiment | `readonly` | `store.get(id)` → `URL.createObjectURL(record.image)` → load → send to worker → apply thresholds |
| Delete experiment | `readwrite` | `store.delete(id)`, after the user confirms |
| Reset all data | none | `db.close()` → `indexedDB.deleteDatabase('pixels-to-vision')` (see §3.7) |

- 🧮 **Derived:** for performance, the list view should not load every image Blob. Either use a cursor and ignore `image`, or keep a separate lightweight `experimentMeta` store. ⚠️ Whether `getAll()` with many large Blobs is slow is an **assumption**. Blobs are usually stored by reference and read lazily, so test with about 20 saved photos before adding a second store.
- 🧮 **Derived:** call `URL.revokeObjectURL()` when a restored image is replaced, to avoid leaking memory in the page.

## 3.5 Storage limits and eviction

- ✅ **Verified (MDN):** quotas apply **per origin**, for example `https://<site>.netlify.app`.
- ✅ **Verified (MDN):** "Best-effort … data persists as long as the origin is below its quota, the device has enough storage space, and the user doesn't choose to delete the data." Data is best-effort by default.
- ✅ **Verified (MDN), per browser:**
  - **Chrome/Chromium:** "an origin can store up to 60% of the total disk size in both persistent and best-effort modes."
  - **Firefox:** best-effort is the smaller of "10% of the total disk size" or "10 GiB" (the group limit). Persistent can be "up to 50% of the total disk size, capped at 8 TiB".
  - **Safari/WebKit browser apps:** "around 60% of total disk". Embedded WebViews get "around 15%".
- ✅ **Verified (MDN):** "Attempting to store more than an origin's quota … fails with a `QuotaExceededError` exception."
- ✅ **Verified (MDN):** **Safari proactive eviction:** "If an origin has no user interaction, such as click or tap, in the last seven days of browser use, its data created from script will be deleted."
- ✅ **Verified (MDN):** "When an origin's data is evicted … all of its data, not parts of it, is deleted at the same time."
- ✅ **Verified (MDN):** "in private browsing mode … browsers may apply different quotas, and stored data is usually deleted when the private browsing mode ends."
- ✅ **Verified (MDN, `estimate()`):** `navigator.storage.estimate()` resolves to `{ usage, quota }` in bytes, both approximate.
- ✅ **Verified (MDN, `persist()`):** `navigator.storage.persist()` requests persistent storage. "Safari and most Chromium-based browsers … automatically approve or deny the request … Firefox … the user is notified with a UI popup". It is **not available in Web Workers** and needs a secure context.

**Implications for the app:**

1. Show "Saved locally in this browser only" in the UI. Clearing site data, private mode or Safari's 7-day rule can remove experiments.
2. Wrap `put` in error handling for `QuotaExceededError` and show a friendly message.
3. Optionally show `estimate()` usage on the "Saved experiments" screen. This is a nice storage-literacy touch, but optional.
4. ⚠️ **Decision:** calling `persist()` is optional. Recommend calling it only after the **first explicit save**, from the main thread, so Firefox does not show a prompt on first visit.

## 3.6 Which thread talks to IndexedDB?

- ✅ IndexedDB works in both the window and workers.
- **Recommendation:** run IndexedDB on the **main thread**, in a small `storage` module. Saving and restoring are triggered by the user and are cheap, the Blob is already on the main thread (from the file input), and it keeps the OpenCV worker focused on pixels. The worker never touches storage.

## 3.7 Reset application data

The **"Reset all data"** button:

1. Closes the app's own connection (`db.close()`).
2. Calls `indexedDB.deleteDatabase('pixels-to-vision')`.
   - ✅ **Verified (MDN):** this "returns an `IDBOpenDBRequest` object immediately, and performs the deletion operation asynchronously." "Attempting to delete a database that doesn't exist does not throw an exception."
   - 🧮 **Derived:** the delete request also fires `blocked` if another tab holds an open connection. The same `onversionchange → close()` handler in every tab lets it finish.
3. Revokes any object URLs, clears in-memory state and returns to step 1.

✅ Manual alternatives for users and testers are in Chrome DevTools: **Application → IndexedDB → Delete database**, or **Clear site data**. See [05](05-troubleshooting.md#56-chrome-devtools-recovery-playbook).

## 3.8 Privacy note (for the write-up)

🧮 **Derived:** all experiments stay on the student's device. There is no server, account or sync. Nothing is saved without an explicit **Save** click, and processing an image does not save it. This matches the project's "no backend, no authentication" rule and is worth stating in the app.

## 3.9 Open questions

1. Full-resolution original vs downscaled Blob (§3.2). Decide after measuring typical sizes.
2. One store vs a separate meta store for the list view (§3.4).
3. Test the restore flow in Safari (Blob in IndexedDB → object URL → image decode).
