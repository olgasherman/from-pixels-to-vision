# Nora (indexeddb-expert) on the build: how the app uses storage

Reviewed: `site/js/app.js`, `site/js/steps/step5.js` (the only caller of `storage/experiments.js`), `site/js/image/pipeline.js` (for restore), against `docs/design/storage-api.md`, `docs/design/copy.md`, `docs/03-indexeddb.md` §3.5, and `knowledge/indexeddb-expert/docs/01-03`.
Labels: ✅ docs, 🔎 source read or run, 🧮 derived, ⚠️ assumption.

## Verdict
No blocking or high findings. Storage use is correct. Five Low findings and two Info notes. No changes were needed in `site/js/storage/experiments.js`.

## Checklist (as asked)

| Check | Result | Evidence |
|---|---|---|
| Record holds the ORIGINAL Blob, not the downscaled one | Pass | 🔎 `loadPicture` keeps `state.file = file` (the upload or fetched sample), and `prepareImage` only makes pixels for the worker. Save passes `image: state.file` and `width/height = originalWidth/originalHeight`. Run: the stored `image` is a `Blob` (`image/png`, 1,138,741 bytes) with width 1200 and height 800. ⚠️ I did not run a photo larger than 1600 px. The sample is smaller than the downscale limit, so a QA fixture over 1600 px should confirm that the stored size is the original. |
| Thresholds, name, `createdAt`, coverage | Pass | 🔎 Run: the record keys are `id, name, createdAt, image, imageType, imageName, width, height, thresholds, coverage, selected, total, appVersion, schemaVersion`. Thresholds were `[35,80,40]` to `[85,255,255]` and coverage was 6.823. Save uses the `rule` and `coverage` snapshot stored with the last painted result, so the saved thresholds always match the saved coverage, even if a slider moved while a job was running. |
| Name validation (`MAX_NAME_LENGTH`) | Pass, see L2 | 🔎 The caller trims the name and falls back to `save.name.fallback`, so the module's `invalid` error is unreachable from the UI. The input has `maxlength: 60`, which is stricter than the module's 80. |
| StorageError codes mapped to copy.md | Pass, see L3 | 🔎 `quota` maps to `storage.quota`, `unavailable` to `storage.unavailable`, `version` to `storage.version`, and everything else to `storage.saveError`. All four keys exist in copy.md lines 269 to 275 and `copy.js`. `invalid` shows `err.message` (English from the module, not from copy.md), which is not reachable today. |
| blocked and versionchange callbacks | Pass, see L4 and L5 | 🔎 `startStorage` registers `onBlocked` and `onVersionChange` through `openExperimentsDb`. They are remembered for reopens. `resetAppData` also gets `onBlocked`. The module closes the connection on `versionchange` before it calls back. |
| List refreshes after save and delete | Pass | 🔎 Save calls `refreshList()` after `oncomplete`. Delete updates `state.items` locally after the delete transaction commits. Run: the list showed the new item after save and was empty after delete. Two saves came back newest first (B then A). |
| Restore loads Blob and thresholds, then recomputes | Pass | 🔎 `getExperiment`, then `loadPicture(record.image, { rule: record.thresholds })`. This goes through `prepareImage`, `setImage`, `rule.set` and `runThreshold`. `validateFile` accepts the Blob because it has a `type`. Run: after a page reload and a Restore, coverage was again 6.8 %, the same as before saving. Hue wrap is derived from `lower[0] > upper[0]`, as in storage-api.md. |
| Reset uses `resetAppData` | Pass | 🔎 Yes. Run: after Reset, `indexedDB.databases()` was `[]`, so nothing reopened the database. The next Save created `pixels-to-vision` v1 again and listed the new item. |

## Reset does not re-query: does it matter?
No. 🔎 `resetAppData` closes this tab's connection, deletes the database, and clears `dbPromise`. In step5, nothing runs `listExperiments` after Reset. Only `startStorage` (once) and the "Try again" buttons call it. In the run, the database stayed absent until the next Save, which recreated an empty v1 database, as designed (storage-api.md "Multi-tab"). Setting `items = []` in memory is correct, because the data is gone. Re-querying would only recreate an empty database for no reason. Keep it.
One edge case, listed as I1: if Reset is blocked, the promise stays pending, and a "Try again" click calls `refreshList()`. That open request waits behind the delete, so it is harmless.

## save.where copy
Text: "Experiments are stored only in this browser on this device. Clearing site data removes them. Your browser may also remove them if space runs low, when a private window closes, or (in Safari) after about a week without a visit."
- "Only in this browser on this device", "clearing site data": ✅ accurate (no server, per-origin storage; `docs/03` §3.5).
- "If space runs low": ✅ accurate. Data is best-effort by default (MDN, `docs/03` §3.5).
- "When a private window closes": ✅ accurate. MDN says data is "usually deleted when the private browsing mode ends". "May" is the right strength.
- "Safari, about a week": ✅ accurate. MDN says no user interaction (click or tap) in seven days of browser use deletes script-created data. "About a week" is fine. Strictly, the rule counts days the browser is used and needs a click or tap, so "without a visit" is a simplification. I accept it. Optional wording: "after about a week of not using the app". No change required.
- ⚠️ The Safari rule applies to Safari browser tabs. I have not verified here how it applies to Home Screen web apps. The copy does not claim anything about them, so no action is needed.
- Not in the copy, and not needed: a quota limit (never hard-code one) and the fact that photos are saved at full size (often 2 to 8 MB). The quota error message covers the latter.

## persist() decision
Keep `navigator.storage.persist()` off. I agree with the default.
- ✅ MDN: Firefox shows a permission popup, while Safari and Chromium decide on their own. This lesson would add a prompt for a classroom tool.
- 🧮 The saved data is a convenience, not a record. The copy already tells the learner that it can be removed. A persist grant would make that copy partly untrue, and a denial would add a second message to write.
- 🧮 Persistence does not protect against "Clear site data" or private mode, which are the likely removal causes.
- Revisit only if testers lose saved work to eviction. If so, call it after the first successful Save from the main thread (`docs/03` §3.5 item 4) and update `save.where`. Please record this in `docs/decisions.md`.

## Findings

| # | Severity | Owner | Finding | Fix |
|---|---|---|---|---|
| L1 | Low | Leo | `doRestore`: `loadPicture` returns `false` when a newer choice cancelled it (`loadToken` superseded). `doRestore` treats `false` as a failure, so it throws and shows `restore.error` ("That experiment couldn't be opened") although nothing failed. | If `ok === false` and `state.loadToken` has moved on, return quietly. Show the error only for real failures. |
| L2 | Low | Leo | The name input uses `maxlength: 60`, but the module limit is `MAX_NAME_LENGTH` (80). The constants disagree. This is harmless, but they can drift. | Import `MAX_NAME_LENGTH` and use it, or keep 60 and add a comment. Check what copy.md says first (Wren). |
| L3 | Low | Leo | `storageMessage` returns `err.message` for `invalid`. That string is English from the module and not in copy.md. It is unreachable today, because the name is trimmed and defaulted. | Add a copy.md key (Wren) or map `invalid` to `storage.saveError`. |
| L4 | Low | Leo and Wren | A blocked Reset shows `storage.blocked` ("...to finish updating"). The words say "updating", but this is a reset. Also, "Try again" calls `refreshList`, not Reset. | Wren decides on a reset-specific line. The retry for Reset is to click Reset again. Not urgent: the module's own tabs close on `versionchange`, so a blocked Reset only happens with a very old tab. |
| L5 | Low | Leo | `onVersionChange` fires when another tab upgrades or resets. The banner says "updated in another tab. Reload to keep saving", but the module reopens lazily, so saving still works. The list on screen may be stale. A Restore on a deleted item shows `restore.error`, which is acceptable. A `version` error from Save only shows text, with no Reload button (the button is only in the list banner). | On versionchange, also call `refreshList()`. Optionally show the Reload banner from the Save error path too. |
| I1 | Info | none | A Reset that is blocked leaves its promise pending, as designed. When the other tab closes, the success path clears the banner and the list. Behavior is correct. | none |
| I2 | Info | Quinn | 🔎 My first Playwright run failed once with `importScripts ... opencv-4.13.0.js failed to load` on the second page load in the same browser. I did not reproduce it in a second run. I did not investigate (⚠️ likely a race when navigating while the first worker was still fetching). | Quinn: watch for it in reload tests, since it belongs to the worker and not to storage. |

## Round trip I ran
🔎 Method: `node` script in the scratchpad with Playwright (preinstalled Chromium, headless) against `tests/serve.mjs`. It mounted the real `createStep5` module on `index.html` with the real vision client. Steps and results:
1. Chose the "fruit-table" sample, which showed 6.8 %. Saved it as "Round trip". The list showed it with "Just saved".
2. Read the record back. It had the Blob, thresholds, coverage and name shown above.
3. Reloaded. The list loaded the saved item. Restore showed 6.8 % again.
4. Deleted it through the confirm dialog. The list was empty.
5. Saved A and B. The list showed B first.
6. Reset. The list was empty and `indexedDB.databases()` was `[]`. The next Save recreated v1.
7. No page errors or console errors.
Not covered: two-tab behavior (blocked, versionchange), quota errors (⚠️ still pattern only, per `knowledge/test-results.md`), and Safari/Firefox.

## Fixes made in site/js/storage/experiments.js
None.

## Handoff: indexeddb-expert → orchestrator
Done: wrote `docs/reviews/nora-on-build.md`. No other files changed. No commit.
Evidence: read `step5.js`, `app.js`, `experiments.js`, `pipeline.js`, `storage-api.md`, copy.md and the knowledge docs. 🔎 Ran a save, reload, restore, delete, save twice, reset, save-after-reset round trip in headless Chromium with no page or console errors. `knowledge/test-results.md` shows the three indexeddb examples passed. The copy claims are ✅ from `docs/03` §3.5.
Interfaces: unchanged. `storage-api.md` still matches the module. `blocked` is still reserved as a code, and blocking is reported through callbacks.
Open assumptions:
- ⚠️ Stored Blob is the original size for photos over 1600 px (reasoned from code, not run). QA: save a photo over 1600 px and compare the stored `image.size` and `width/height` with the file.
- ⚠️ `QuotaExceededError` path: test manually with DevTools' custom storage quota.
- ⚠️ Two-tab blocked and versionchange behavior was not run in the app. QA: open two tabs, reset in one, check the other.
- ⚠️ Safari 7-day rule and Home Screen app behavior: not tested.
Next: Leo fixes L1, L2, L3 and L5 (all small). Wren decides the L4 line. Maya records the "no persist()" decision in `docs/decisions.md`. Quinn adds the over-1600 px save check and the two-tab test.
