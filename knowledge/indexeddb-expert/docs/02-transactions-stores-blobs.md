# Transactions, object stores, indexes and image Blobs

Reference note for `indexeddb-expert`.

## Sources
| Source | Official URL | How it was read |
|---|---|---|
| MDN Using IndexedDB | <https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API/Using_IndexedDB> | mdn/content |
| MDN `IDBTransaction` | <https://developer.mozilla.org/en-US/docs/Web/API/IDBTransaction> | mdn/content |
| MDN `IDBObjectStore.put()` | <https://developer.mozilla.org/en-US/docs/Web/API/IDBObjectStore/put> | mdn/content |
| MDN `IDBIndex.openCursor()` | <https://developer.mozilla.org/en-US/docs/Web/API/IDBIndex/openCursor> | mdn/content |
| MDN `Blob` | <https://developer.mozilla.org/en-US/docs/Web/API/Blob> | mdn/content |
| MDN `URL.createObjectURL()` / `revokeObjectURL()` | <https://developer.mozilla.org/en-US/docs/Web/API/URL/createObjectURL_static> | mdn/content |
| Project research | `docs/03` §3.4, §3.6 | repository |

## Transactions
- ✅ MDN: reads use `readonly` or `readwrite`, changes need `readwrite`, and "you can have only one `readwrite` transaction for an object store" at a time.
- ✅ MDN `IDBTransaction`: a transaction "will automatically commit" when no requests are pending. **Never `await` unrelated work (image decoding, `fetch`, `toBlob`) in the middle of a transaction.**
- 🔎 run (`../examples/01-save-list-restore`): awaiting something else, then calling `put()` on the old transaction throws. Chromium reported `InvalidStateError` because the transaction had already finished; the spec name for an inactive-but-open transaction is `TransactionInactiveError`. Handle both. **Build the whole record (including the Blob) first, then open the transaction.**
- Resolve "saved" on `tx.oncomplete`, not on the request's `onsuccess`. The data is durable only when the transaction completes.

## Writes and reads
- ✅ MDN `put()`: "updates a given record … or inserts a new record if the given item does not already exist" (`add()` is insert-only).
- ✅ MDN `openCursor(range, direction)`: the direction `'prev'` iterates newest first on the `createdAt` index.
- For the **list view**, copy only the light fields (name, date, coverage) out of each cursor value. Don't hold every image Blob in memory.

## Blobs
- ✅ MDN (`docs/03 §3.1`): "Blobs and files can be stored", so there is no need for base64.
- 🔎 run: a PNG Blob made with `OffscreenCanvas.convertToBlob` round-trips and decodes to the same 64×48 size.
- ✅ MDN `createObjectURL`: release the URL with `revokeObjectURL()` when the image is replaced, otherwise there is the "potential to create memory leaks". Alternative: `createImageBitmap(blob)`, then draw to a canvas.
- Store the **original** upload Blob, not the downscaled pixels or the mask. They are recomputed from the image + thresholds on restore (a project rule in CLAUDE.md).
