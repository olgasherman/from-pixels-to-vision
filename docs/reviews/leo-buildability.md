# Buildability review: Leo (frontend-engineer) on Wren's and Sable's specs

Reviewed: `docs/design/ux-flow.md`, `copy.md` (Wren); `visual-system.md`, `tokens.css` (Sable). Also read: worker protocol, storage API, Iris's review (`docs/reviews/iris-on-wren-copy.md`).

**Verdict: buildable, no blockers.** Everything below is a decision I made so the build can proceed. Owners can overrule any of them.

## Conflicts between the two specs (what I built)
| # | Topic | Wren | Sable | Decision |
|---|---|---|---|---|
| 1 | Earlier steps | One step visible at a time | "Earlier steps collapsed to a one-line summary" (section 3) | Wren: one step shown, others reachable from the stepper |
| 2 | Locked steps in the stepper | Plain text "Locked", not a link | `aria-disabled` button | Wren: a `span` with lock icon and hidden text (`stepper.locked.aria`), not focusable |
| 3 | Delete dialog focus | Initial focus on Delete (default); Reset: on the title | Initial focus on Cancel | Wren (HIG: no default on Reset) |
| 4 | Save feedback | Quiet inline status | Glass toast | Both: toast (`save.done`) plus a polite live region. Reduced motion: toast stays until the next message |
| 5 | Drag and drop | Not offered (F4) | Dropzone with drag-over state | Wren: no drag and drop. The panel uses a dashed border (shape cue only) and `step5.upload` |
| 6 | Dimming while processing | 70 % opacity after 150 ms | Never dim images | Sable: no dimming. The "Updating…" label (`status.processing`) only |
| 7 | Loading indicator | Small indeterminate indicator | Static, no spinner | Sable: static info strip |
| 8 | Step 1 | Three sliders, no RGBA | BGR + RGBA bar groups | Wren: sliders only. The RGBA idea lives in `step1.bgrNote`. No new copy |
| 9 | Retry | `terminate()` + `createVisionClient()` | n/a | Felix's client has `restart()`; I use it (same effect, one client) |
| 10 | Header | n/a | One glass element holding header and step bar | Two stacked sticky glass elements on desktop (header, step bar); on narrow the header is static and solid, only the step bar is sticky. Same look, simpler CSS |

## Ambiguities resolved
- **Step 2 "changed" marker** (Iris M4): compared with the red start color (HSV 0, 255, 255), not the previous value.
- **Step 2 done** = two committed changes (`change` events: slider release, key press, field commit). Step 1 done = first `input`.
- **Step 3 swatch** (Iris, orchestrator): swatch and BGR readout come from the same `hsv-to-color` result. No JS conversion, no CSS `hsl()`. S and V sliders use the neutral `--track` (Sable's allowed fallback), so the legend cannot disagree with OpenCV. The H track uses `--hue-gradient`.
- **Step 4 default rule** H 0–30, S 0–255, V 0–255 (Iris M3). Pixel HSV comes from the engine (`convertPixel`), so step 4 shows placeholders until the engine is ready.
- **Samples**: starting ranges tuned against the generated images (see the handoff).
- **Name length**: copy says 60, the store allows 80. The field uses `maxlength="60"`.
- **Upload size cap**: 25 MB (copy's assumption), enforced on the file before decoding.
- **Object URLs**: none are created. Images are drawn from `createImageBitmap` into canvases, so there is nothing to revoke.
- **Live regions**: visible numbers update at once. A separate `sr-only` mirror is the `aria-live` region, throttled to one announcement per second.

## Copy gaps (I did not invent text; Wren to decide)
1. Sable's connector captions ("compared with", "gives") and "You change this": omitted.
2. Sable's How It Works diagram (four cards with arrow labels) and the "On this page" list: omitted, no copy exists.
3. Saved-list threshold line: `H 10–20 · S 0–255 · V 0–255` is built from numbers. For a wrapped hue I append the one word "(wraps)", which is not in `copy.md`.
4. Live range text above each range group ("Hue 10–20"): numbers only.

## Technical notes for owners
- `tokens.css` is copied unchanged. `.glass` has a border on all four sides; `app.css` overrides it to the bottom edge only for the bars.
- Narrow breakpoint literals (`37.5rem`, `64rem`) are used, as Sable asks.
- Felix: `setImage` transfers the buffer. I paint the Original canvas before calling it.
- Nora: after Reset I do not call `listExperiments()` again (that would recreate the database). The list is emptied in memory.
