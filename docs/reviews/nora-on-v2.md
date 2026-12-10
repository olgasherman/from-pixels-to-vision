# Nora (indexeddb-expert) on Version 2: storage regression and accuracy check

Branch: `education-v2` (no git commands run except read-only `git show`, `git diff`, `git log`). Scope: `docs/design/ux-flow.md` (stage 5, section 5.4, sections 10 and 12, section 16.2) and `docs/design/copy.md` (`guide.*reset*`, section 10 save/list/reset, section 11 dialogs, `how.b.*`, `how.storage`).
Reference read first: all of `knowledge/indexeddb-expert/`, `knowledge/test-results.md` (examples 01 to 03 ran and passed), `docs/03-indexeddb.md`, `docs/05` §5.4 and §5.6, `docs/design/storage-api.md`.
Labels: ✅ docs, 🔎 source read or run, 🧮 derived, ⚠️ assumption.
V2 site code is not built yet (`git diff 785ce62 HEAD -- site` is empty), so this review covers the design and the code that V2 will build on.

## Verdict
**No blocking or high findings. V2 needs no schema change.** 🔎 `site/js/storage/experiments.js` is byte-identical to production commit 785ce62 (`git diff 785ce62 HEAD -- site/js/storage` is empty; one commit ever touched it, 42fab96). 🔎 `node --test tests/storage.test.mjs` passed 7 of 7 (D1 to D7) today against this file. Two Medium findings (both about Restore and guided mode), five Low, three Info.

## 1. Does the V2 flow need a schema change?

**No.** Each V2 behaviour, checked against the record shape:

| V2 behaviour | Storage effect | Record shape |
|---|---|---|
| Stage 5 guided mode hides Save and Upload until Free exploration (ux-flow §10) | None. Save is simply not reachable, so `saveExperiment` cannot be called from guided mode. | Unchanged |
| Guided mode runs on the Fruit table sample, loaded automatically | None. A sample is fetched as a Blob like any upload. Saving it later (in Free) stores that PNG, as V1 did. | Unchanged |
| Restore switches stage 5 to Free exploration (ux-flow §10, §12) | Read only: `getExperiment(id)`. The mode is memory state in the UI. | Unchanged |
| "Reset this experiment" (§5.4) | **Must not touch storage at all** (see section 2). | Unchanged |
| `step5.saved.link` jumps to the Saved list from guided mode | `listExperiments()` read only. The list is already loaded in `onEnter` via `startStorage()`. | Unchanged |
| Predictions, experiment progress, unlocks (principle 9: memory only) | None. | Unchanged |

**Changes that WOULD alter storage, and must not be made in V2** (each needs a version bump plus a migration, and would break V1 tabs and rollbacks):
- Saving guided progress, answered predictions or unlocks. That is future idea F1 in ux-flow §14, and it needs a second store.
- Adding an index, a store, or changing `keyPath`.
- Renaming or removing any field: `thresholds` must stay `{ lower:[h,s,v], upper:[h,s,v] }`, and `image` must stay a Blob.
- Bumping `DB_VERSION`. 🧮 Production V1 pages (a cached or still-open tab) would then get `VersionError` on open, and a rollback of the site would lose access to every saved experiment. 🔎 Run in `knowledge/indexeddb-expert/examples/02-blocked-upgrade`: `open(v1)` on a v3 database gives `VersionError`.

**Safe additive change, only if ever needed:** a new optional field on new records (for example `source: "sample" | "upload"`), read with a default. No version bump is needed, but V1 pages ignore it. It is not needed for V2. Do not add it without asking me.

### Finding F1 (Medium): Restore from guided mode must switch to Free first, and must not count as an experiment result
Evidence: 🔎 V1 `doRestore` calls `loadPicture(record.image, { rule: record.thresholds })`, which calls `rule.set(lower, upper)` and then `runThreshold()`. 🧮 In V2 guided mode the rule rows are `disabled` and tagged "Fixed". Two risks:
1. If the code applies the saved six values while still in guided mode, the restored values show as "Fixed" with the wrong experiment active, and the student cannot change them.
2. Completion table (ux-flow §5.5), stage 5 E1: "hue range changed so that the selected coverage differs from the start". A restored record with a different hue range could mark E1 done and unlock nothing harmful, but it would show "Done" for work the student did not do. The table says "checked on the student's own changes, not on a programmatic load", but Restore is not named.

Fix, add to ux-flow §10 (Guided mode paragraph) and §12 after "Restore switches stage 5 to Free exploration":
> "Restore first switches stage 5 to Free exploration (without announcing the switch separately), then loads the picture and the six saved values. A restore never counts toward an experiment or an unlock. Only `restore.done` is announced."

### Finding F2 (Medium): "Back to Guided" after Restore or Upload is undefined and can lose unsaved work
Evidence: 🧮 ux-flow §5.2 says switching modes "never resets anything" and "switching back to Guided keeps the active experiment as it was". But the guided numbers (`{pct0}` 11.19 %, 107,449 px, and the Check questions) are valid only on the Fruit table. After Restore (the student's own, possibly uploaded, picture) or Upload, returning to Guided either shows wrong expected numbers or must reload the Fruit table. Reloading silently drops an unsaved picture and rule that the student may have just worked on. This is a storage-adjacent data-loss path, because Save is the only way to keep it.
Decision needed from Wren and Leo (not mine to make). My recommendation, which keeps storage untouched:
> Returning to Guided always reloads the Fruit table sample and the active experiment's starting values. Before it does, if a different picture or an unsaved rule is on screen, show one polite line first. Proposed key `step5.guided.return`: "Guided experiments use the Fruit table sample. Your current picture and rule are not saved unless you press Save experiment."

(Do not add a confirmation dialog. Nothing in storage is lost, only the on-screen state.) ⚠️ Quinn to verify the chosen behaviour.

## 2. The two resets

**Design: correct.** ux-flow §5.4 separates the actions by location, look, confirmation and data lost, and says "never place the two resets near each other". 🔎 In the V1 code the only caller of `resetAppData` is the `resetBtn` click handler in `step5.js` (behind the confirm dialog). V2 must keep it that way.

| | Reset this experiment | Reset these controls (Free) | Reset app data… |
|---|---|---|---|
| Storage calls allowed | **none** | **none** | `resetAppData` only, after the dialog confirms |
| Touches saved experiments | Never | Never | Deletes all (the whole database) |

Rule for Leo (add to ux-flow §5.4 as a "Rules" bullet):
> "The handlers for Reset this experiment and Reset these controls must not import or call anything from `storage/experiments.js`. They only set the rule controls and call the worker. In stage 5 they reset the rule only. They never delete, reload or re-save the picture or any record."

Finding F3 (Low): the copy does not say what each reset does at the point of use, only for one of them.
- `guide.exp.reset.hint`: "Puts this experiment's controls back at their starting values. Nothing is deleted." The second sentence is true, but "Nothing is deleted" is vague next to a screen that offers saved experiments. Fix:
  > `guide.exp.reset.hint` = "Puts this experiment's controls back at their starting values. Saved experiments are not affected."
- `list.reset` "Reset app data…" says nothing about what is lost until the dialog opens. The dialog body is accurate ("removed from this browser. This can't be undone."), but the button is the one place where a student might confuse the two. Add a visible line under the button (new key):
  > `list.reset.hint` = "Deletes every saved experiment from this browser. It does not change the controls."
  and an accessible name: `list.reset.aria` = "Reset app data: delete all saved experiments".
- Stage 5 Free has two controls named "Reset ..." (one in the lab bar, one in the Saved list). They are in different panels, so §5.4's separation holds. Keep the full words. Never use "Reset" alone.

Finding F4 (Low): what "Reset these controls" returns to in stage 5 Free is not defined (ux-flow §5.4: "stage defaults"). For a sample it is the sample's start rule. For an upload it is the V1 full range. After Restore it must **not** be the restored record's values (it would then look like a second "restore"). Add to §10 Free exploration: "Reset these controls returns the six values to the starting rule of the current picture (the sample's start rule, or the full range for an upload or a restored picture). It never reads from storage."

Finding F5 (Info): ux-flow §5.4 and `guide.exp.reset.done` already say the right things about answers (predictions stay answered) and focus. No change.

## 3. Storage copy accuracy

| String | Verdict | Notes |
|---|---|---|
| `save.where` | ✅ Accurate | Same text I reviewed in `nora-on-build.md`. Local only, site-data clearing, low space (best-effort, MDN, `docs/03` §3.5), private window, Safari after about a week ("of not using the app" is the wording I proposed earlier, now adopted). No quota number is hard-coded. |
| `save.done` "Saved "{name}" to this browser." | ✅ Accurate | Shown only after `tx.oncomplete` (🔎 `saveExperiment` resolves on `oncomplete`). |
| `step5.resized` "If you save it, the original file is kept." | ✅ Accurate | 🔎 Save stores `state.file`, the original Blob, with `originalWidth/originalHeight`. |
| `step5.privacy`, `footer.note`, `how.lead` ("never leave your device") | ✅ Accurate | Saving writes to this browser only. No network call from storage code. |
| `dialog.delete.body`, `dialog.reset.body.*`, `reset.done` | ✅ Accurate | Reset deletes the whole database, which holds only `experiments`. The Reset button is hidden when the list is empty (🔎 `resetBtn.hidden = !(ready && items.length > 0)`), so "All 0 saved experiments" cannot appear. |
| `storage.unavailable`, `storage.quota`, `storage.saveError` | ✅ Accurate | |
| `how.b.idb.text`, `how.b.arrow.save`, `how.b.alt`, `how.b.boundary` ("Stays on your device") | ✅ Accurate | IndexedDB runs on the main thread (not in the worker); the diagram arrow goes browser → IndexedDB, as built. Nothing in the diagram or text implies the worker writes to IndexedDB. Keep it that way. |
| `how.storage` | Mostly accurate, see F6 | |
| `storage.version` | Slightly inaccurate, see F7 | |

### Finding F6 (Low): `how.storage` omits what is really stored
🔎 The record has these fields: the original file Blob, `imageType`, **`imageName` (the uploaded file's name, for example "IMG_1234.jpg")**, `width`, `height`, the two threshold triples (six numbers), `coverage`, **`selected` and `total` pixel counts**, the user's `name`, `createdAt`, `appVersion` and `schemaVersion`. The text says "the original picture file, your six range numbers, a name, the date and the coverage". The file name and pixel counts are missing. The file name can be personal, so the privacy text should say it. Also, V2 hides Save in guided mode, so "press Save experiment" needs its location. Fix:
> `how.storage` = "Nothing is saved until you press Save experiment. You find it in step 5, in Free exploration. Then the lab stores the original picture file and its file name, your six range numbers, the pixel counts, a name, the date and the coverage. You can restore an experiment, delete it, or reset all app data. Saved experiments stay in this browser on this device. There is no account and no server copy. Clearing your site data removes them. Your browser may also remove them if space runs low, when a private window closes, or (in Safari) after about a week of not using the app, so don't treat this as a backup of your only copy of a picture."

### Finding F7 (Low): `storage.version` blames an update, but it also fires after a reset in another tab
🔎 `onVersionChange` fires whenever another tab upgrades **or deletes** the database (`knowledge/.../03-reset-and-quota`: "other connections get versionchange and close"). `step5.js` shows the `version` banner for both. After a reset in tab B, tab A would say "This lesson was updated in another tab." Fix (covers both, still true):
> `storage.version` = "This lesson changed in another tab. Reload this page to keep saving."

### Finding F8 (Info): opening stage 5 creates an empty database
🔎 `onEnter` calls `startStorage()`, so entering stage 5 opens `pixels-to-vision` at v1, which creates an empty database when none exists (including after Reset app data). No record is written, so "nothing is saved until you press Save" is true for experiments. ux-flow principle 9 ("Nothing persists except an explicit Save") is true for data, but a DevTools user will see an empty `pixels-to-vision` database before any Save. No change recommended. If Wren wants the sentence to be strictly true, use "No experiment is stored until you press Save." Do not avoid the open: the Saved list needs it.

## 4. Other notes for the orchestrator

**F9 (Info): stale schema text elsewhere.** The code is the truth, and `docs/design/storage-api.md` matches it. These still show an older shape: `docs/03-indexeddb.md` §3.2, `.claude/skills/indexeddb-experiments/SKILL.md` ("Schema v1") and `knowledge/indexeddb-expert/examples/01-save-list-restore/experiments-store.js` list `thresholds.wrapRed` and lack `imageName`, `selected`, `total`. The built module stores no `wrapRed` (wrap follows from `lower[0] > upper[0]`). The agent file also names `resetAllData` and `estimateUsage`, while the module exports `resetAppData` and `storageEstimate` (the contract in storage-api.md). Not a runtime problem. Quinn: seed with the shape in section 5, not the SKILL shape. Owners: Theo for SKILL.md and my knowledge file, the orchestrator for docs/03 (I will not edit them in this task).

**F10 (Info): origins.** IndexedDB is per origin (scheme, host and port). A Netlify branch or deploy preview is a different origin from production, so a V1 save in production is not visible there. Real V1 records appear in V2 only after V2 is on the production origin. Therefore compatibility is proven by seeding (recipe A) or by serving V1 and V2 in turn from the same origin (recipe B).

## 5. V1 to V2 compatibility test recipe (for Quinn)

### 5.1 The exact V1 record (from code)
🔎 From `site/js/storage/experiments.js` (`saveExperiment`, identical at 785ce62 and now). DB `pixels-to-vision`, version 1, store `experiments` (`keyPath: "id"`), index `createdAt` (non-unique). One record has exactly these 14 keys:

| Key | Type and value |
|---|---|
| `id` | string, `crypto.randomUUID()` |
| `name` | string, trimmed, 1 to 80 characters (the UI input allows 60; empty becomes "Untitled experiment") |
| `createdAt` | number, ms since epoch, strictly increasing within a tab |
| `image` | `Blob`/`File`, the ORIGINAL file (JPG or PNG; samples are PNG) |
| `imageType` | string, `image.type`, for example `"image/png"` |
| `imageName` | string, the file name, or `""` |
| `width`, `height` | numbers, the original image size |
| `thresholds` | `{ lower: [h,s,v], upper: [h,s,v] }`, OpenCV units. **No `wrapRed`.** Red wrap is `lower[0] > upper[0]` |
| `coverage` | number, percent at save time |
| `selected`, `total` | numbers, pixel counts |
| `appVersion` | `"1.0.0"` |
| `schemaVersion` | `1` |

`listExperiments()` returns the 10 light fields (no Blob): `id, name, createdAt, coverage, selected, total, thresholds, width, height, imageName`.

### 5.2 Recipe A: seed the V1 shape, then use V2 (fast, no V1 build needed)
Seed with the **V1 module itself**, so nothing depends on V2 code:
1. Write the V1 module to scratch space (read-only git): `git show 785ce62:site/js/storage/experiments.js > <scratch>/v1-experiments.js`. Serve it from the same origin as the V2 site through the test server's harness route (`/__qa/…`, `tests/serve.mjs`), or evaluate its source in `/__qa/blank.html`. If you must not copy files, the current `site/js/storage/experiments.js` is byte-identical (🔎 `git diff 785ce62 HEAD --quiet -- site/js/storage` exits 0), so `import('/js/storage/experiments.js')` in the harness page is an equivalent seed. State which one you used.
2. In `/__qa/blank.html` (same origin as the app), call `resetAppData()`, then `saveExperiment({...})` three times, 15 ms apart so `createdAt` differs:

| # | name | image | width × height | thresholds | coverage, selected, total | imageName |
|---|---|---|---|---|---|---|
| 1 | `V1 fruit greens` | the real `site/samples/fruit-table.png` Blob | 1200 × 800 | `lower [45,0,0]`, `upper [75,255,255]` | 11.19, 107449, 960000 | `fruit-table.png` |
| 2 | `V1 red wrap` | a small synthetic PNG (`tests/png.mjs`) | its real size | `lower [170,100,100]`, `upper [10,255,255]` | any plausible value, with selected and total consistent | `my-red.png` |
| 3 | `V1 upload no name` | the other sample `site/samples/autumn-garden.png` | its real size | `lower [10,50,50]`, `upper [25,255,255]` | value measured by running it in V1 step 5, or any consistent value | `""` |

3. Assert the seed itself: `indexedDB.databases()` shows `pixels-to-vision` version 1. Read one record raw (`indexedDB.open('pixels-to-vision', 1)`) and assert `Object.keys(record).sort()` equals the 14 keys above. (This pins the V1 shape.)
4. Open the V2 app (`/`) in the same page context. Do **not** call any storage function from the test after this point. Pass the guided stages to reach stage 5 (answer one Check per stage), or use the Saved link if available. Then:

| Check | Expected |
|---|---|
| A1 Entering stage 5 shows no blocked or version banner; `indexedDB.databases()` still says version 1 | DB version stays 1, store `experiments`, index `createdAt`, no console errors |
| A2 List order and fields | 3 items, newest first: "V1 upload no name", "V1 red wrap", "V1 fruit greens". Each shows date, `{pct} % selected`, `{n} of {total} pixels`, and `H a–b · S c–d · V e–f`. The red-wrap item shows "(wraps)". The no-name-file item renders without a file name and without errors |
| A3 Restore "V1 fruit greens" | Stage 5 is now in **Free exploration** (F1). The Original shows the fruit table. The six values read H 45–75, S 0–255, V 0–255. Coverage reads 11.19 % and 107,449 of 960,000 px, equal to the stored value (the image is 1200 × 800, not downscaled, so it is exact). `restore.done` is announced |
| A4 Restore "V1 red wrap" | Six values H 170–10 (wraps), coverage equal to the stored coverage if you seeded a real measured one |
| A5 Restore does not change storage | Record count still 3, and every record unchanged (compare `createdAt`, `coverage`, `thresholds`, `image.size`) |
| A6 Delete "V1 red wrap" | Confirm dialog (initial focus on Cancel). Cancel keeps it. Confirm removes exactly that record. The list shows 2. After a page reload the list still shows 2 |
| A7 Save in V2 after restore | Save a restored picture as "V2 resave". A new record (new id) is added, with the same 14 keys, `schemaVersion` 1, `appVersion` "1.0.0". The seeded records are unchanged. List shows 3, newest first |
| A8 Backward direction (rollback safety) | In the harness page, run the V1 module's `listExperiments()` and `getExperiment(id)` on the V2-saved record. It lists and decodes (`createImageBitmap(rec.image)`) |
| A9 Reset app data | Confirm dialog says "All 2 saved ..." (or 3, count what is there). After confirm, `indexedDB.databases()` has no `pixels-to-vision`. The list is empty. The Reset button is hidden |

### 5.3 Recipe B: true end-to-end (real V1 build, then V2), optional but the strongest
1. Extract V1 read-only: `git archive 785ce62 site | tar -x -C <scratch>/v1` (not `git checkout`). Serve it with `tests/serve.mjs`-style server on port P. Playwright **persistent context** (`launchPersistentContext(<scratch>/profile)`), same profile for both runs.
2. In V1 on `http://127.0.0.1:P`: go through step 5, Free sample Fruit table, set H 45–75, name "Real V1", press Save, confirm the list item. Close the browser context (keep the profile folder).
3. Stop the V1 server. Start the V2 server on the **same port P** (same origin, same profile). Reopen the context. Run the A1 to A9 checks above on "Real V1".
IndexedDB is per origin including the port, so P must not change.

### 5.4 Storage-isolation tests for the V2 flow (add to the same run)
| ID | Test | Expected |
|---|---|---|
| S1 | **No autosave.** Seed 3 records. In a fresh V2 load, complete all guided experiments in stages 1 to 5 (including "Reset this experiment" and the Check questions). Count records. | Still 3. No `put`, `add`, `delete`, `clear` or `deleteDatabase` call happened |
| S2 | **Reset this experiment never touches storage.** Before the page script runs, wrap `IDBObjectStore.prototype.put/add/delete/clear` and `IDBFactory.prototype.deleteDatabase` with counters (`page.addInitScript`). Press "Reset this experiment" in stages 1 to 5, and "Reset these controls" in Free. | All counters 0. The only IndexedDB call allowed in guided mode is the read-only open and list on entering stage 5 |
| S3 | **Reset app data is separate.** From the Saved list, press Reset app data… and Cancel. Then confirm. | Cancel: nothing changes, focus returns to the opener. Confirm: `deleteDatabase` called once, the picture and rule on screen are unchanged (the code comment "never touches the picture on screen") |
| S4 | **Guided mode hides Save and Upload.** In guided stage 5 there is no Save button, name field or upload control in the DOM or Tab order. Switch to Free: they appear. | |
| S5 | **Restore from guided mode.** Start guided stage 5, press the Saved experiments link, Restore a record. | Mode switches to Free before the values load (F1). The six values are editable. No experiment is marked "Done" by the restore |
| S6 | **Multi-tab.** Two tabs on V2. In tab B press Reset app data. | Tab A closes its connection on `versionchange` (the reset is not blocked, no `resetBlocked` banner), and shows the version banner (F7 wording). Next save in tab A recreates an empty v1 database |
| S7 | **Quota (manual, ⚠️ never run).** DevTools, Application, Storage, "Simulate custom storage quota" small. Try to Save a large photo. | `storage.quota` message, the picture and rule stay on screen, no record written. `QuotaExceededError` has not been triggered in any automated run (`knowledge/test-results.md` marks the quota handler as pattern only) |
| S8 | **Version guard.** Assert `DB_VERSION === 1` and `SCHEMA_VERSION === 1` in the V2 module, and that `git diff 785ce62 HEAD -- site/js/storage` is empty at release. | Any diff in `site/js/storage/` needs my review |
| S9 | **Console clean.** No console or page errors across A1 to A9 and S1 to S6. | |

Existing automated coverage that must stay green and unweakened: `tests/storage.test.mjs` D1 to D7 (🔎 passed today), and the step 5 save, restore, delete and reset tests in `tests/app.test.mjs`. If V2 changes the stage 5 DOM, update the selectors but keep every assertion.

## Findings summary

| ID | Severity | Where | One-line fix | Owner |
|---|---|---|---|---|
| F1 | Medium | ux-flow §10, §12 | Restore switches to Free first, and never counts toward an experiment (text above) | Wren, Leo |
| F2 | Medium | ux-flow §5.2, §10 | Define "back to Guided" after Restore or Upload; proposed `step5.guided.return` | Wren, Leo |
| F3 | Low | copy `guide.exp.reset.hint`, `list.reset` | New hint texts above | Wren |
| F4 | Low | ux-flow §5.4, §10 | Define what "Reset these controls" returns to in stage 5; never reads storage | Wren |
| F6 | Low | copy `how.storage` | Mention file name, counts and where Save is (text above) | Wren |
| F7 | Low | copy `storage.version` | "changed in another tab" | Wren |
| F5, F8, F9, F10 | Info | see sections 2 to 4 | No change, or doc cleanup | Orchestrator, Theo |

Rule for Leo, from section 2 (add to ux-flow §5.4): the two non-destructive resets must not call `storage/experiments.js`.

## Handoff: indexeddb-expert (Nora) → orchestrator (Maya)
Done: Wrote `docs/reviews/nora-on-v2.md`. No other file changed. No change to `site/js/storage/experiments.js` (not needed).
Evidence: 🔎 `git diff 785ce62 HEAD -- site/js/storage` is empty, so the V2 storage module is byte-identical to production. 🔎 `node --test tests/storage.test.mjs` passed 7 of 7 (run directly, not through `run-all.mjs`, so `tests/report.md` was not rewritten). 🔎 Record fields read from the code (14 keys, section 5.1). ✅ Storage facts match `docs/03` §3.5 and §3.7. 🧮 The V2 flow analysis is from `ux-flow.md` and `copy.md`, because V2 site code does not exist yet.
Interfaces: unchanged. DB `pixels-to-vision` v1, store `experiments`, index `createdAt`, same API (`saveExperiment`, `listExperiments`, `getExperiment`, `deleteExperiment`, `resetAppData`, `storageEstimate`, `openExperimentsDb`, `StorageError`). Do not bump `DB_VERSION` in V2.
Open assumptions:
- ⚠️ The guided "back to Guided after Restore" behaviour (F2) is a decision for Wren and Leo. Quinn to verify whichever is chosen.
- ⚠️ `QuotaExceededError` has never been triggered automatically (S7 is manual).
- ⚠️ Recipe B depends on Playwright persistent contexts keeping IndexedDB between runs. Quinn to confirm on the first run.
- ⚠️ Safari's 7-day rule and Home Screen web apps are not verified here (the copy makes no claim about them).
Next: Wren applies F1 to F4, F6 and F7 to `ux-flow.md` and `copy.md` (she owns them). Leo implements the two reset handlers without storage imports, and Restore with a mode switch first. Quinn runs recipes A and S1 to S9 after the V2 build, with B if time allows. Theo and the orchestrator clean up the stale `wrapRed` schema text (F9).
