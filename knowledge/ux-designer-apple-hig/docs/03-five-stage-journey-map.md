# The five-stage journey: what the learner does, sees and learns

Reference note for Wren. It combines CLAUDE.md, the `one-concept-learning-flow` skill and verified numbers from the knowledge examples, so that copy and flows quote correct values.

## Sources
| Source | Where |
|---|---|
| Learning sequence | `CLAUDE.md`; `docs/README.md` → Learning sequence; skill `one-concept-learning-flow` |
| Verified HSV values | `knowledge/opencv-js-expert/examples/01-pixel-bgr-hsv` (🔎 Chromium) |
| Verified threshold behavior | `knowledge/opencv-js-expert/examples/02-threshold-mask-coverage` (🔎) |
| Unlock model | `../examples/03-step-unlock-model.mjs` (🔎 node) |
| HIG basis | `01-hig-onboarding-layout-controls.md`, `02-hig-feedback-alerts-writing.md` |

| Step | The learner does | Sees | Understands ("aha") | Done when | Correct example values |
|---|---|---|---|---|---|
| 1 BGR pixel | Picks a color | One swatch + B, G, R (0–255) | A color is three numbers, stored **B, G, R** in OpenCV | Has changed the color once | Orange RGB 255,128,0 → **BGR 0,128,255** |
| 2 BGR vs HSV | Changes the same picker | BGR and HSV side by side | The same color has two encodings; HSV separates "which color" from "how strong / how bright" | Has compared two colors | Orange → **HSV 15,255,255**; dark red BGR 0,0,128 → HSV 0,255,**128** (only V changes) |
| 3 H, S, V | Moves H, then S, then V (one appears at a time) | Live swatch; values with units (H×2 = degrees; S, V as %) | Each channel's own effect | Has moved all three | H 0–179 (not 0–360); grays have S = 0 and no real hue. At S 0 with full V the swatch is **white**, not gray (🔎 Iris M1: `hsvToColor([15,0,255])` → 255,255,255; gray needs lower V) |
| 4 Threshold | Changes the rule (lower/upper) for a **fixed** pixel | **255 · Selected** / **0 · Not selected** | A rule turns a color into yes/no | Has seen both 255 and 0 | Orange H 15 in 0–30 → 255; upper 14 → 0 (🔎 Iris M3: default H 0–30, not 10–20, to avoid accidental hue wrap). Lower > upper on S or V → nothing matches; on H the build wraps (🔎 `processing.js`) |
| 5 Photo | Uploads, sets a range, may save | Original, mask, isolated colors, % selected, Save | The rule runs on every pixel; coverage = selected ÷ total | Has isolated a color and read the % | Red needs two hue ranges (e.g. 0–10 and 170–179); on the fixture, one range 40 %, two ranges 50 % |

## Constraints the design must keep
- Exactly one new idea per step. Step 5's Save is the one documented exception (🔎 unlock model).
- Later controls are **hidden**, not disabled (🔎 unlock model).
- OpenCV starts loading in step 1 so step 5 never waits.
- Units next to every number; the same vocabulary across steps (*pixel, channel, hue, saturation, value, rule, mask, selected*).
