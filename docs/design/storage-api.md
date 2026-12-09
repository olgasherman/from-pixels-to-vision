# Storage API note (`site/js/storage/experiments.js`)

Owner: `indexeddb-expert` (Nora). Reader: `frontend-engineer`. Research: `docs/03-indexeddb.md`, `docs/05-troubleshooting.md` §5.4.
Main thread only. The OpenCV worker never touches storage. Nothing is saved unless you call `saveExperiment` from an explicit Save click.

```js
import { saveExperiment, listExperiments, getExperiment, deleteExperiment,
         resetAppData, storageEstimate, openExperimentsDb, StorageError } from './storage/experiments.js';
```

## Signatures

| Function | Returns | Notes |
|---|---|---|
| `openExperimentsDb({ onBlocked?, onVersionChange? })` | `Promise<IDBDatabase>` | Optional to call. Every other function opens lazily. Call it once at start-up to register the two callbacks (they are remembered). |
| `saveExperiment({ name, image, imageName, width, height, thresholds, coverage, selected, total })` | `Promise<string>` (new id) | Resolves after the transaction **completed**. `image` is the original `Blob`/`File`. `thresholds` is `{ lower:[h,s,v], upper:[h,s,v] }` in OpenCV units. |
| `listExperiments()` | `Promise<Array>` | Newest first. **No Blob.** |
| `getExperiment(id)` | `Promise<record \| null>` | Full record with `image` (Blob). `null` if the id is unknown. |
| `deleteExperiment(id)` | `Promise<void>` | Ask the user to confirm first. Unknown id still resolves. |
| `resetAppData({ onBlocked? })` | `Promise<void>` | Closes this tab's connection, then `deleteDatabase`. See "Multi-tab". |
| `storageEstimate()` | `Promise<{usage, quota} \| null>` | Bytes, approximate. `null` if unsupported. Never throws. |

Also exported: `StorageError`, `toStorageError(err)`, `ERROR_CODES`, `MAX_NAME_LENGTH` (80), `DB_NAME`, `DB_VERSION`, `STORE`.

## Shapes

List item (`listExperiments`):
`{ id, name, createdAt, coverage, selected, total, thresholds, width, height, imageName }`

Full record (`getExperiment`): the list fields plus
`image: Blob, imageType, appVersion: "1.0.0", schemaVersion: 1`.

- `id`: `crypto.randomUUID()`. `createdAt`: ms since epoch, strictly increasing within one tab.
- `name` is trimmed. It must be a non-empty string of at most 80 characters after trimming.
- `coverage` is the percent shown at save time. `selected` and `total` are pixel counts. `width`/`height` are the **original** image size.
- Hue wrap is **not** stored. It follows from `lower[0] > upper[0]` (team rule).

## Errors

Every function rejects with a `StorageError`: `err.code`, `err.message` (friendly, safe to show), `err.original` (the underlying `DOMException`, for `console.error`).

| `code` | When | Suggested UI |
|---|---|---|
| `invalid` | Bad name (empty, whitespace, over 80), missing image or thresholds. Nothing was written. | Show `err.message` next to the field. |
| `quota` | `QuotaExceededError` | "Storage is full. Delete an older experiment." Optionally show `storageEstimate()`. |
| `unavailable` | No IndexedDB, private-mode or blocked storage, store missing, connection lost twice | "Saving is not available here. Your work is still on screen." |
| `blocked` | Reserved. Blocking is reported through `onBlocked`, not by rejecting (see below). | "Close other tabs of this app." |
| `version` | `VersionError`: an old page meets a newer database | "Reload this page." |
| `unknown` | Anything else | Generic message, log `err.original`. |

`invalid` and `unknown` are additions to the four pinned codes.

## Multi-tab behavior

- Every connection closes itself on `versionchange`, then calls `onVersionChange` (if set). Show "Reload to continue". The next operation reopens lazily, so a tab that does nothing special keeps working after a reset in another tab.
- `onBlocked`: called when an upgrade or delete is waiting for another tab. The promise **stays pending** and finishes when that tab closes. Show "Close other tabs of this app".
- `resetAppData` with other tabs open: they receive `versionchange` and close, so the reset is not blocked. It is blocked only by a tab running old code that ignores `versionchange`.
- After a reset, the next save recreates an empty v1 database. The caller revokes its own object URLs and clears its state.
- `getExperiment` returns a Blob. The caller does `URL.createObjectURL(blob)` and `URL.revokeObjectURL(url)` when the image is replaced.

## What is stored, and what is not

- Stored: the **original** image Blob (as uploaded, full size) and the settings above.
- **Not stored:** the mask, the isolated image, the downscaled RGBA pixels, HSV data. On restore: decode the Blob, downscale to 1600 px, `set-image`, then `threshold-image` with the saved thresholds. Coverage may be shown from the record immediately and will match the recomputed value.

## Facts for Wren's copy ("saved in this browser only")

- Saves live only in this browser on this device, for this site. No server, no account, no sync.
- Removed by clearing site data, by "Reset app data", by ending private mode, and in Safari after 7 days without interaction with the site (MDN, `docs/03 §3.5`).
- Chrome up to about 60% of disk, Firefox the smaller of 10% or 10 GiB, Safari about 60% (MDN). The app never hard-codes a limit; use `storageEstimate()` for numbers.
- Photos are stored at original size (often 2 to 8 MB each).
- `navigator.storage.persist()` is not called. Open question for the orchestrator.

## Schema and migrations

DB `pixels-to-vision`, version 1, store `experiments` (`keyPath: id`), index `createdAt` (non-unique). Any change bumps `DB_VERSION` and `SCHEMA_VERSION` and adds an `if (oldVersion < N)` block in `runMigrations`. Never lower the version.
