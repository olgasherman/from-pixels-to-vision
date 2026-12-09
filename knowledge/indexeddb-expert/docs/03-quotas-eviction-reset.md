# Storage quotas, eviction and resetting application data

Reference note for `indexeddb-expert`.

## Sources
| Source | Official URL | How it was read |
|---|---|---|
| MDN Storage quotas and eviction criteria | <https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria> | mdn/content (Step 4) |
| MDN `StorageManager.estimate()` | <https://developer.mozilla.org/en-US/docs/Web/API/StorageManager/estimate> | mdn/content |
| MDN `IDBFactory.deleteDatabase()` | <https://developer.mozilla.org/en-US/docs/Web/API/IDBFactory/deleteDatabase> | mdn/content |
| Chrome DevTools: IndexedDB | <https://developer.chrome.com/docs/devtools/storage/indexeddb> | GoogleChrome/developer.chrome.com source (site not reachable) |
| Project research | `docs/03` §3.5, §3.7; `docs/05` §5.4 | repository |

## Quotas
- ✅ MDN: quotas are **per origin**. Data is "best-effort" by default. Exceeding the quota "fails with a `QuotaExceededError`".
- ✅ MDN `estimate()`: it "asks the Storage Manager for how much storage the current origin takes up (`usage`), and how much space is available (`quota`)". Both values are approximate.
- 🔎 run (`../examples/03-reset-and-quota`, headless Chromium): `usage` 270,336 B and `quota` ≈ 10.0 GiB. Real browsers differ, so **never hard-code a limit**.
- ✅ MDN: Safari may evict script-created data from origins with no user interaction in 7 days. Private browsing may use different quotas and delete data at the end. → The UI copy says saves live "only in this browser" (Wren's example 02).
- ⚠️ `QuotaExceededError` was **not** triggered in a test (filling the quota is impractical in CI). The handler is a pattern only. QA should test it manually, for example with DevTools' custom storage quota.

## Reset all data
- ✅ MDN `deleteDatabase()`: it returns a request immediately and deletes asynchronously; "Attempting to delete a database that doesn't exist does not throw an exception."
- Close **your own** connection first. Other connections receive `versionchange` and must close, or the delete is **blocked**.
- 🔎 run: with `onversionchange = () => db.close()` on every connection, reset was not blocked; the database disappeared from `indexedDB.databases()`; deleting a nonexistent database succeeded.
- After reset, reopen lazily (the next Save creates v1 again).
- Manual fallback for users: DevTools → Application → IndexedDB → Delete database, or **Clear site data** (`docs/05 §5.6`).
