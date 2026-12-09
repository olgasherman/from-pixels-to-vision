# Buildability review: Leo (frontend-engineer) on Wren's and Sable's specs

Reviewed: `docs/design/ux-flow.md`, `copy.md` (Wren); `visual-system.md`, `tokens.css` (Sable). Also read: worker protocol, storage API, Iris's review (`docs/reviews/iris-on-wren-copy.md`).

**Verdict: buildable, no blockers.** Everything below is a decision I made so the build can proceed. Owners can overrule any of them. **Updated 2026-12-09** to the final specs and the peer-review fixes: rows marked (final) replace the first-pass decisions.

## Conflicts between the two specs (what I built)
| # | Topic | Wren | Sable | Decision |
|---|---|---|---|---|
| 1 | Earlier steps | One step visible at a time | "Earlier steps collapsed to a one-line summary" (section 3) | Wren: one step shown, others reachable from the stepper |
| 2 (final) | Locked steps in the stepper | Four states; locked is not openable | `aria-disabled` button | `aria-disabled` button with lock icon, in the Tab order, announces why when pressed (`stepper.locked.aria`). Aria-labels use the short visible label (label in name) |
| 3 (final) | Dialog focus | Initial focus on Cancel (final ux-flow) | Initial focus on Cancel | Cancel gets focus; the confirm button is red with a trash icon; neither button is a default or submit button |
| 4 (final) | Save feedback | Toast plus "Just saved" tag | Glass toast | Toast (`save.done`), "Just saved" tag in the list, and one polite announcement. The toast element has no live role, so a message is not read twice |
| 5 (final) | Drag and drop | Not offered (F4) | No dropzone (final) | Plain panel, buttons only |
| 6 | Dimming while processing | 70 % opacity after 150 ms | Never dim images | Sable: no dimming. The "Updating…" label (`status.processing`) only |
| 7 | Loading indicator | Small indeterminate indicator | Static, no spinner | Sable: static info strip |
| 8 (final) | Step 1 | Three sliders plus the RGBA line | Same, no index captions | Sliders, BGR readout and the RGBA line (`step1.rgba`). The `[0] [1] [2]` captions were removed (Wren m1) |
| 9 | Retry | `terminate()` + `createVisionClient()` | n/a | Felix's client has `restart()`; I use it (same effect, one client) |
| 10 (final) | Header | n/a | One glass element holding header and step bar | One `.site-top.glass` wrapper holds both (orchestrator decision, V-B6). On narrow the wrapper is `display: contents`, the header is static and solid, and the step bar carries the same glass tokens itself |

## Ambiguities resolved
- **Step 2 "changed" marker** (Iris M4): compared with the red start color (HSV 0, 255, 255), not the previous value.
- **Step 2 done** = two committed changes (`change` events: slider release, key press, field commit). Step 1 done = first `input`.
- **Step 3 swatch** (Iris, orchestrator): swatch and BGR readout come from the same `hsv-to-color` result. No JS conversion, no CSS `hsl()`. S and V sliders use the neutral `--track` (Sable's allowed fallback), so the legend cannot disagree with OpenCV. The H track uses `--hue-gradient`.
- **Step 4 default rule** H 0–30, S 0–255, V 0–255 (Iris M3). Pixel HSV comes from the engine (`convertPixel`), so step 4 shows placeholders until the engine is ready.
- **Samples**: starting ranges tuned against the generated images (see the handoff).
- **Name length**: the field uses the store's `MAX_NAME_LENGTH` (80).
- **Upload size cap**: 25 MB (copy's assumption), enforced on the file before decoding.
- **Object URLs**: none are created. Images are drawn from `createImageBitmap` into canvases, so there is nothing to revoke.
- **Live regions**: visible numbers update at once. A separate `sr-only` mirror is the `aria-live` region, throttled to one announcement per second.

## Copy gaps (first pass; connector captions, "You change this" and the saved-list count and range are now in copy.md)
1. Sable's connector captions ("compared with", "gives") and "You change this": omitted.
2. Sable's How It Works diagram (four cards with arrow labels) and the "On this page" list: omitted, no copy exists.
3. Saved-list threshold line: `H 10–20 · S 0–255 · V 0–255` is built from numbers. For a wrapped hue I append the one word "(wraps)", which is not in `copy.md`.
4. Live range text above each range group ("Hue 10–20"): numbers only.

## Technical notes for owners
- `tokens.css` is copied unchanged. `app.css` overrides the `.glass` border to the bottom edge only for the top bar.
- `copy.js` is generated: `node tools/sync-copy.mjs` (reads `docs/design/copy.md`).
- Narrow breakpoint literals (`37.5rem`, `64rem`) are used, as Sable asks.
- Felix: `setImage` transfers the buffer. The Original is painted at commit time from `prepareImage`'s own canvas, and state commits on the last `setImage` sent.
- Nora: after Reset I do not call `listExperiments()` again (that would recreate the database). The list is emptied in memory.
