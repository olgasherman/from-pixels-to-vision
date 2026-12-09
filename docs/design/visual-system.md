# Visual system: From Pixels to Vision

Owner: Sable (`ui-designer-apple-liquid-glass`). Implementer: Leo (`frontend-engineer`). Readability review: Wren. Token file: [`tokens.css`](tokens.css) (copy to `site/css/tokens.css`).

Evidence labels: ✅ verified (docs), 🔎 verified (run), 🧮 derived by hand, ⚠️ assumption. Sources: Apple HIG *Materials*, *Color*, *Accessibility*, *Layout* (via `knowledge/ui-designer-apple-liquid-glass/docs/`), WCAG 2.2 SC 1.4.1, 1.4.3, 1.4.11. This is a website inspired by the HIG. No Apple logos, trademarks, SF font files or SF Symbols are used.

## 1. Principles

1. **Glass for controls, honesty for content.** Liquid Glass is "a distinct functional layer for controls and navigation" and must not be used "in the content layer" (✅ HIG Materials). Here that means three things only: the sticky header (nav plus step bar) and the toast. At most two glass elements are on screen at once.
2. **Glass never changes a color the student judges.** Swatches, the photo, the mask, the isolated image and the 255/0 tiles sit on opaque neutral surfaces. They never get `opacity`, `filter`, `backdrop-filter`, a tint or a gradient overlay. While a result updates, never dim an image.
3. **Readability first.** 16 px body, 13 px minimum, no light weights, 4.5:1 for text, 3:1 for UI boundaries, in both themes.
4. **Color is never the only signal.** Every status has an icon and a word. Every color has numbers. The accent is for interactive things only, so it is never a data color.
5. **Quiet motion.** 150 to 240 ms, one-off, no looping or blinking. Everything works with motion off.
6. **One new idea per step shows up visually too.** Later controls are not rendered (`hidden`), not greyed out.

### Layer map

| Layer | Examples | Surface | Glass |
|---|---|---|---|
| Page | Page background | `--surface-page` | no |
| Content | Cards, swatches, image panels, readouts, meter, saved list, dialog sheet | `--surface-content` (opaque) | **never** |
| Control (floating) | Sticky header and step bar, toast | `.glass` | yes |

Consequences for the sticky header: swatches and images never rest beneath it. Set `scroll-padding-top` and `scroll-margin-top` to the sticky height (section 3), so focus and anchor jumps land below it. Content scrolling under the glass is only a transition.

## 2. Tokens (summary)

All values live in [`tokens.css`](tokens.css). This table is the reading guide. Components must use tokens, never raw values.

| Group | Tokens |
|---|---|
| Text | `--text-primary`, `--text-secondary` |
| Interactive | `--accent`, `--accent-hover`, `--on-accent`, `--focus-ring` (3 px, offset 2 px) |
| Surfaces | `--surface-page`, `--surface-content`, `--swatch-border`, `--separator` (decorative only), `--track`, `--disabled-bg` |
| Status | `--success`, `--fail`, `--fail-hover`, `--on-fail`, `--warning` |
| Glass | `--glass-tint` (85 %), `--glass-fallback`, `--glass-border`, `--glass-blur` (20 px), `--glass-saturate` (1.6), `--glass-shadow` |
| Fixed neutrals | `--mask-white`, `--mask-black`, `--checker-a`, `--checker-b`, `--checker-size` (16 px) |
| Shape | radii `--radius-xs` 6, `-field` 10, `-swatch` 12, `-panel` 16, `-sheet` 20, `-control` 22, `-pill`; borders `--border-hair` 1, `-field` 1.5, `-swatch` 2, `-tile` 3 |
| Spacing | `--space-1` 0.25rem, `-2` 0.5, `-3` 0.75, `-4` 1, `-5` 1.25, `-6` 1.5, `-8` 2, `-10` 2.5, `-12` 3, `-16` 4; `--target-min` 2.75rem |
| Motion | `--duration-fast` 150 ms, `--duration-standard` 240 ms, `--ease-standard` (both durations become 0 under reduced motion) |

### Type scale (rem, system stacks)

`--font-text` is `-apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, …`. `--font-numeric` is `ui-monospace, Menlo, Consolas, …` with `font-variant-numeric: tabular-nums` (class `.num`). Never set a pixel size on `html`.

| Role | Token | Size | Line height | Weight | Used for |
|---|---|---|---|---|---|
| Display | `--text-display` | clamp 1.75 to 2.5 rem | `--lh-tight` | 700 | Page `h1` (How It Works, Resources, lab intro) |
| Title 1 | `--text-title-1` | 1.625 rem | `--lh-snug` | 700 | Step heading |
| Title 2 | `--text-title-2` | 1.25 rem | `--lh-snug` | 600 | Card heading |
| Headline | `--text-headline` | 1.0625 rem | `--lh-snug` | 600 | Panel titles, list item names |
| Body | `--text-body` | 1 rem | `--lh-body` | 400 | Paragraphs, buttons |
| Callout | `--text-callout` | 0.9375 rem | 1.45 | 400 | Hints, helper text |
| Label | `--text-label` | 0.875 rem | `--lh-snug` | 500 | Field labels, nav, chips, step labels |
| Caption | `--text-caption` | 0.8125 rem | 1.4 | 400 | Min and max ends, counts, URLs. **Smallest text allowed** |
| Readout XL | `--text-readout-xl` | 2 rem | `--lh-tight` | 600 | % selected, mask outcome |
| Readout L | `--text-readout-l` | 1.5 rem | `--lh-tight` | 600 | B G R and H S V values |
| Readout M | `--text-readout-m` | 1.125 rem | `--lh-snug` | 500 | Field values, list numbers |

Readouts use `--font-numeric`. Letter spacing stays at the default.

## 3. Layout grid

| Range | Name | Gutter | Grid | Max width |
|---|---|---|---|---|
| ≥ 64rem (1024 px) | Desktop | `--gutter` 2rem | 12 columns, gap `--grid-gap` 1.5rem | `--content-max` 70rem, centered |
| 37.5rem+ to < 64rem | Tablet (fluid) | 1rem | 6 columns, gap 1rem | fluid |
| ≤ 37.5rem (600 px) | Narrow | 1rem | 1 column, gap 1rem | fluid |

Media queries use literals (`min-width: 64rem`, `max-width: 37.5rem`), because custom properties don't work there. Because breakpoints are in `rem`, 200 % zoom or text scaling falls into the narrow layout, which is the intended behavior. Check it at 200 %.

**Page frame.** Header (glass, sticky on desktop) → `main` (`max-width: var(--content-max)`, `padding-inline: var(--gutter)`, `padding-block: var(--space-8) var(--space-16)`) → footer (plain text on the page surface).

**Lab, step content (one step visible at full size at a time; earlier steps are collapsed to a one-line summary by Wren's flow).**

| Width | Step 1 to 3 | Step 4 | Step 5 |
|---|---|---|---|
| Desktop | Left 5 columns: explanation and controls. Right 7 columns: swatch and readouts | Three panels in a row, `1fr 1.4fr 1fr`, with connector arrows | Row 1: controls card (full 12). Row 2: three image panels, 4 columns each. Row 3: coverage meter (full 12), then Save and saved list |
| Tablet | One column. Swatch above readouts | Panels stacked, connectors turn down | Controls card, then the image panels in `repeat(auto-fit, minmax(16rem, 1fr))` |
| Narrow | One column. Controls follow the swatch | Panels stacked, down connectors | Everything stacked in this order: upload, thresholds, original, mask, isolated, meter, Save, list. Buttons are full width |

Sticky offsets: desktop sticky height is `--header-h` + `--stepbar-h` (7 rem). Narrow: the header scrolls away (static) and only the compact step bar is sticky (`--stepbar-h`, 3.5 rem). Set `html { scroll-padding-top: calc(var(--sticky-h) + var(--space-4)); }` where `--sticky-h` is 7rem on desktop and 3.5rem narrow, and on pages without a step bar 3.5rem.

## 4. Shared parts

### Icons
Own inline SVG, 24 × 24 viewBox, 2 px round stroke, `currentColor`, rendered at 1.25 rem (20 px). They are always `aria-hidden="true"` next to visible text. Needed glyphs: check in circle (success, done), x in circle (fail), info "i" in circle, warning triangle, lock, external-link arrow, arrow right, arrow down, trash, upload, image. Do not copy SF Symbols or any trademarked artwork; draw simple geometric shapes.

### Status pattern (never color alone)
| Status | Icon | Word (always visible) | Icon color token | Text color token |
|---|---|---|---|---|
| Success, pass, selected | check in circle | "Saved", "Pass", "Selected" | `--success` | `--text-primary` |
| Fail, not selected, error | x in circle | "Error", "Fail", "Not selected" | `--fail` | `--text-primary` |
| Warning | triangle | "Heads up" or Wren's word | `--warning` | `--text-primary` |
| Info, loading | info circle | Wren's copy | `--accent` | `--text-primary` |

Success and fail icons differ by **shape** (check vs x) and by **word**. They also differ in meaning-bearing text, so a red-green color-blind student loses nothing.

### Focus
`:focus-visible` shows `outline: 3px solid var(--focus-ring); outline-offset: 2px`. It works on page, content and glass backgrounds (section 11). Never `outline: none` without this replacement. Sliders show it on the thumb **and** the track wrapper.

### Chip (letter chip and result chip)
Height 1.75rem, padding `0 var(--space-3)`, radius `--radius-pill`, `--text-label`, weight 600. Letter chips (B, G, R, A, H, S, V): 1.75rem circle, background `--surface-page`, text `--text-primary`, no color coding. Result chips (Pass or Fail): background `--surface-content`, 2 px border in the status color, icon in the status color, text `--text-primary`.

## 5. App header and navigation

One glass element on desktop (`.site-header.glass`, `position: sticky; top: 0`) that also contains the step bar (lab page only). Radius 0 for the full-width bar, with a 1 px `--glass-border` on the bottom edge only.

| Part | Spec |
|---|---|
| Height | `--header-h` 3.5 rem. Inner row `max-width: var(--content-max)`, `padding-inline: var(--gutter)`, flex, space-between |
| Brand | Text "From Pixels to Vision", `--text-headline`, 700, `--text-primary`, link to `index.html`. Optional mark: a 1.25 rem 2 × 2 grid of squares in `--text-primary` and `--text-secondary` (neutral, not a color sample) |
| Nav | `<nav aria-label="Main">` with three links: **Lab · How It Works · Resources**. Each link has `min-height: var(--target-min)`, padding `0 var(--space-3)`, `--text-label`, weight 500, `--text-primary`, no underline at rest, radius `--radius-pill`. Gap `--space-1` |
| Current page | `aria-current="page"`, weight 600, a 2 px underline in `--accent` placed 4 px under the text. Never accent-colored text on glass (fails, section 11) |
| Hover | Underline in `--text-primary`, 150 ms |
| Focus | Standard ring |
| Narrow (≤ 600 px) | Header is static (not sticky, no glass needed, solid `--surface-page`). Brand on row 1; the nav links on row 2 with `justify-content: space-between`. All three stay visible, no hamburger |
| Reduced transparency or no `backdrop-filter` | `.glass` becomes solid `--glass-fallback` (already in `tokens.css`) |

## 6. Step navigation and progress (5 steps)

Lives in the sticky header's second row (desktop), or is the only sticky glass element on narrow screens. Markup: `<ol>` of five items, each a `<button>` (done, current) or an `aria-disabled="true"` button (locked). Wren owns step names and copy.

| State | Marker (1.75 rem circle, `--text-label`, 600) | Label | Connector to next |
|---|---|---|---|
| **Done** | Fill `--surface-content`, 2 px border `--text-primary`, check icon in `--text-primary` | `--text-primary`, weight 500 | 2 px solid `--text-primary` |
| **Current** | Fill `--text-primary`, number in `--surface-content` (inverse) | `--text-primary`, weight 700, plus a 2 px underline in `--accent` | 2 px dashed `--text-secondary` |
| **Locked** | Fill transparent, 2 px **dashed** border `--text-secondary`, lock icon in `--text-secondary` | `--text-secondary`, weight 400, plus the word "Locked" in the accessible name (visually hidden is fine) | 2 px dashed `--text-secondary` |

- States differ by **shape** (check, number, lock icon), **border style** (solid or dashed) and **weight**, not color alone.
- Connectors are decorative (2 px, `aria-hidden`).
- Hit area: marker plus label, `min-height: var(--target-min)`.
- Desktop: five items in a row, equal width, label on one or two lines beside or under the marker (`--text-label`).
- Narrow: markers only, in a row with connectors, and a single text line under it, "Step 3 of 5: <name>" in `--text-label`, `--text-primary`. Total height `--stepbar-h`.
- Change of current step: the new marker's fill transitions in `--duration-fast`. No pulse or looping highlight. Announcement and focus (move focus to the new step heading) are Wren's and Leo's.
- `aria-current="step"` on the current button.

## 7. Content components

### 7.1 Color swatch
- Opaque, exact color via inline `style="background: rgb(r g b)"` (RGBA to CSS, no conversion). `class="swatch"`.
- Border `--border-swatch` solid `--swatch-border`; radius `--radius-swatch`. Border contrast vs the content surface 3.26:1 light and 5.22:1 dark (🔎), so white and black swatches are visible.
- Size: desktop `height: 9rem; min-width: 12rem`; narrow `height: 6rem; width: 100%`.
- Sits **only** on `--surface-content` (inside a `.content-panel`, padding `--space-4`), never directly on the page surface (the border is 2.92:1 against `#f2f2f7` in light mode, below 3:1).
- Nothing overlays the swatch. Its text label (the numbers) sits **below** it, never on it.
- `role="img"`, `aria-label="Color: B 0, G 128, R 255"` (Wren's wording).

### 7.2 Channel value readouts (B, G, R and H, S, V)
A readout is a row on `--surface-content`:

```
[ B ]  [mini swatch]   40            ← letter chip, optional channel-only swatch, value
        index [0]      0 to 255      ← caption, text-secondary
```

| Part | Spec |
|---|---|
| Letter chip | 1.75 rem circle, `--surface-page`, `--text-primary`, `--text-label` 600 |
| Value | `--font-numeric`, `--text-readout-l`, 600, tabular, `--text-primary`. Right-aligned in a fixed `min-width: 4ch` slot so digits don't shift |
| Unit or range caption | `--text-caption`, `--text-secondary`. B, G, R: "0 to 255". H: "0 to 179 · = 30°". S and V: "0 to 255 · = 100 %" |
| Human unit | Degrees for H (value × 2), percent for S and V (value ÷ 255, rounded). Shown after the OpenCV value: `H 15 (30°)` |
| Channel-only swatch (optional, steps 1 and 2) | 1.5 rem square, `class="swatch channel-swatch"`, showing only that channel (for example B 40 is `rgb(0 0 40)`). Opaque, bordered |
| Layout | Desktop: a 3-row list, or 3 columns when the panel is wider than 36 rem. Narrow: always a 3-row list. Row gap `--space-3` |

### 7.3 Slider + number field pair

```
Hue (H)                                        [ 120 ]  = 240°     ← label left, field right, human unit
[====o===================================]                          ← slider, full width
0                                       179                         ← min and max ends (caption)
```

| Part | Spec |
|---|---|
| Container | Inside a `.content-panel` (opaque). Not glass, even though it is a control. Gap `--space-2` |
| Label | `<label for>`, `--text-label`, 600, `--text-primary` |
| Number field | `<input type="number" inputmode="numeric">`, width 5rem, `min-height: var(--target-min)`, `--font-numeric`, `--text-readout-m`, tabular, centered, background `--surface-content`, border `--border-field` solid `--swatch-border`, radius `--radius-field`, padding `0 var(--space-2)`. Hide the browser spin buttons (the arrow keys already step the value) |
| Human unit | `--text-callout`, `--text-secondary`, right of the field: "= 240°" or "= 47 %" |
| Slider | Native `<input type="range">`, `appearance: none`, hit area `min-height: var(--target-min)`. Track: 0.5 rem high, pill, 1 px `--swatch-border` border, background `--track` (plain) or the **legend gradient** (below). Thumb: 1.75 rem circle, background `--surface-content`, 2 px border `--text-primary`, no shadow |
| Min and max ends | `--text-caption`, `--text-secondary`, under the track (leading side min, trailing side max, per HIG *Sliders* ✅) |
| Hover thumb | Border width 3 px |
| Focus | Standard ring on the thumb (`::-webkit-slider-thumb`, `::-moz-range-thumb`) |
| Out of range typed value | Field border becomes `--fail`, a message line below with the x icon and the word: "Use 0 to 179." The value clamps on blur. The field points to the message with `aria-describedby`; Wren owns the wording |
| Disabled (before the engine is ready) | Field and thumb `--disabled-bg` fill, text `--text-secondary` (6.00:1 on `--disabled-bg`, 🧮), dashed field border. No `opacity` |

**Legend gradients** (opaque, on a content surface, a legend and not a judged color):
- H track: `--hue-gradient` (exact for OpenCV H, see `tokens.css`).
- S track: from the color at S = 0 to the color at S = 255, at the **current H and V**.
- V track: from black to the color at V = 255, at the **current H and S**.
- Leo builds S and V gradients with the HSV to HSL formula: `l = v·(1 − s/2)`, `s_l = (l = 0 or l = 1) ? 0 : (v − l) / min(l, 1 − l)` with `s, v` in 0 to 1 and `h` in degrees = H × 2. Plain arithmetic, no `cv.*` on the main thread. Set them as `--track-from` and `--track-to` custom properties on the slider. ⚠️ Visual match to the OpenCV result is approximate at the third decimal; the numbers next to the slider are the truth.
- When the legend is not wanted (for example when a thresholds step needs a quiet UI), fall back to `--track`.

### 7.4 Range control (min and max, step 4 and 5)
One group per channel, `role="group"` with `aria-labelledby`:
1. **Header row**: channel name and the live range text, "Hue (H) 100 to 130", `--text-label` 600, `--font-numeric` for the numbers.
2. **Range strip** (`aria-hidden`, 0.75 rem tall, same legend gradient as the track, 1 px `--swatch-border`): the outside of the selected span is covered with `--range-dim`. The selected span is bracketed by two 2 px ticks in `--text-primary`.
3. Two **slider + number pairs** (section 7.3): **Min** then **Max**, stacked, same width.
4. **Hue wrap** (min H > max H): the strip shows **two** bright segments (0 to max and min to 179), and a text note with the info icon under the group: "Red sits at both ends of the hue circle, so this range wraps around." (Wren owns the final words.) The wrap is signalled by the note and the two segments, not by color.
5. S and V with min > max: selects nothing. Show the warning pattern: triangle, "Min is above max: nothing is selected."

### 7.5 BGR and RGBA channel bars (step 1)
Two groups, titled "OpenCV (BGR)" and "Browser canvas (RGBA)" (`--text-headline`). Each row:

```
[ B ] [0]   ▐████████░░░░░░░░░░░░░░░░░░░░▌   40
```

| Part | Spec |
|---|---|
| Row | Grid `1.75rem 2.5rem 1fr 4ch`, gap `--space-3`, align center |
| Letter chip | As 7.2 |
| Index | `[0]`, `[1]`, `[2]`, `[3]` in `--font-numeric`, `--text-caption`, `--text-secondary`. This shows **array order**, which is the whole lesson of BGR vs RGBA |
| Bar | 0.75 rem high pill, track `--track` with 1 px `--swatch-border`, fill `--text-secondary` (neutral, never a channel color), width = value ÷ 255. Fill vs track contrast is well above 3:1 (section 11) |
| Value | `--font-numeric`, `--text-readout-m`, tabular, `--text-primary` |
| Order | BGR group: B, G, R. RGBA group: R, G, B, A (A = 255 shown with the bar full) |
| Motion | Fill width transitions in `--duration-fast`, none under reduced motion |
| Accessibility | Bars are `aria-hidden`. The number is the text. Group has `role="group"` and a label |

Why neutral fills: a blue "B" bar would suggest the accent or the photo's colors. The optional channel-only swatches (7.2) show each channel's actual color as an opaque, bordered sample instead.

### 7.6 Step 4: three distinct panels (pixel data, rule, mask result)
Three `.content-panel`s with different **structure**, so they are not told apart by color alone. Each has a numbered header chip and a title.

| Panel | Header (chip, title) | Content | Distinguishing structure |
|---|---|---|---|
| 1 Pixel data | "1" chip, **Pixel data** | The fixed swatch (7.1) and the H, S, V readouts (7.2). Read-only | Solid 1 px `--separator` border. No controls. Caption: "This pixel stays fixed." (Wren) |
| 2 Rule | "2" chip, **Rule** | Three range groups (7.4) for H, S, V, **one visible at a time or stacked as Wren decides**. Each channel has a result chip beside its header: `Pass` or `Fail` | **2 px solid `--accent` top border** (this panel is the one you edit), plus the text label "You change this" in `--text-caption` |
| 3 Mask result | "3" chip, **Mask result** | Two tiles side by side (below), the outcome sentence, and the combined rule line | Border 1 px `--separator`. Result tile enlarged |

**Connectors**: between panel 1 and 2 an arrow-right icon with the caption "compared with"; between 2 and 3 an arrow with "gives". Icons are `aria-hidden`; the order is in the DOM. Narrow: arrow-down, same captions.

**Result tiles** (both always visible so the student sees both outcomes; the active one is emphasized):

| Tile | Fill | Border | Label under the tile |
|---|---|---|---|
| 255 | `--mask-white` (#ffffff) | `--border-tile` solid `--swatch-border` | check icon, `255`, "Selected" |
| 0 | `--mask-black` (#000000) | `--border-tile` solid `--swatch-border` | x icon, `0`, "Not selected" |

- Tile size 5rem square (narrow 4rem), radius `--radius-swatch`, class `mask-tile`, no overlay of any kind. The `255` and `0` numbers are **under** the tile, not on it.
- Border contrast: 3.26:1 against the white tile, 6.44:1 against the black tile, 3.26:1 and 5.22:1 against the light and dark surfaces (🧮 and 🔎, section 11), so both tiles are visible in both themes.
- Active tile: gets a 3 px `--text-primary` outline at offset 3 px and its label becomes weight 700; the inactive tile has no outline and label weight 400. Active is also stated in text: "This pixel gives 255 (selected)". Outline plus text means color is not needed.
- Outcome sentence: `--font-numeric`, `--text-readout-xl`, e.g. `255` or `0`, then the word.
- Per-condition result chips (Rule panel): `H Pass`, `S Fail`, `V Pass`, using the result chip (section 4). The combined line is "All three pass, so the mask is 255", or "One condition fails, so the mask is 0" (Wren's words).
- Reduced motion: the outline appears instantly.

### 7.7 Image panels (original, mask, isolated)
`.content-panel`, padding `--space-4`, a title (`--text-headline`) with its type icon, then the image area, then a one-line caption (`--text-caption`, `--text-secondary`).

| Panel | Canvas background | Notes |
|---|---|---|
| Original | The photo itself, opaque | Canvas `border: var(--border-swatch) solid var(--swatch-border)`, radius `--radius-swatch` |
| Mask | Pure `--mask-white` for selected, `--mask-black` for not selected, painted into the canvas (binary, no gray) | Same border. The border is what separates black mask pixels from a dark-theme surface |
| Isolated | Transparent where unselected, over the **`.checkerboard`** (neutral grays `--checker-a` and `--checker-b`, 16 px squares, identical in both themes) | Same border. Do not use a tinted or themed background here, because it would change how isolated colors read |

Rules:
- Each canvas keeps the image's aspect ratio (`aspect-ratio: W / H; width: 100%; height: auto`), so there are no letterbox bars. Image panels never use `opacity`, `filter` or blend modes. Panels do not dim while processing.
- `forced-color-adjust: none` on canvases (class `media-canvas`).
- Canvas text alternative: `role="img"` with `aria-label` like "Mask: 23.4 % of pixels selected". Wren owns wording.
- Size: desktop 4 columns each (about 341 px at 1120 px wide). Narrow: full width each. Tapping an image to enlarge is not in scope.
- Processing: no overlay. Put the text chip "Updating" (info icon, `--text-label`) in the panel title row (section 9).
- Empty (no photo yet): the Original panel is replaced by the upload dropzone (7.9). Mask and isolated panels are not rendered.

### 7.8 Coverage meter
Extends `knowledge/ui-designer-apple-liquid-glass/examples/03-coverage-meter-spec.md`, which was documentation only (UNTESTED).

```
┌ content panel ────────────────────────────────────────────┐
│ Selected pixels                                  37.4 %    │
│ [██████████████████▏                              ]        │
│ 48,210 of 128,800 pixels                                   │
└────────────────────────────────────────────────────────────┘
```

| Part | Token or value |
|---|---|
| Container | `.content-panel`, padding `--space-5`. Not glass |
| Label | "Selected pixels", `--text-label`, 600, `--text-secondary` |
| Percentage | `--font-numeric`, `--text-readout-xl`, 600, tabular, `--text-primary`, one decimal, "37.4 %" |
| Count line | **Selected count and total**, `--font-numeric`, `--text-readout-m`, `--text-primary`: "48,210 of 128,800 pixels" (thousands separators via `toLocaleString`). Always visible (decision log 2026-12-09) |
| Bar | Height 0.75 rem pill, track `--track` with 1 px `--swatch-border` border, fill `--accent` (a neutral UI color, never the selected color), width = coverage % |
| Layout | Percentage right-aligned on the label row. Narrow: the percentage drops under the label, still above the bar |
| Motion | Fill width `--duration-standard`, none under reduced motion |
| States | 0 %: empty bar, "0.0 %", count "0 of N pixels", plus the info hint (Wren). 100 %: full bar. Updating: keep the last numbers, add the "Updating" chip (do not dim the numbers, do not change opacity) |
| Semantics | Visual bar is `aria-hidden`. The numbers are text inside one `aria-live="polite"` region, updated after the slider settles |

### 7.9 Upload dropzone and sample picker (step 5)
- Dropzone: `.content-panel` with a 2 px **dashed** `--swatch-border` border, padding `--space-8`, centered text: upload icon, "Choose a photo or drop one here" (`--text-headline`), formats and "stays in your browser" (`--text-callout`, `--text-secondary`).
- Actions: primary button "Choose a photo", and a quieter row of two secondary buttons for the built-in samples (Wren names them). Sample buttons carry a **name**, not just a thumbnail.
- Drag-over: border turns 3 px **solid** `--accent`, and the headline text changes to "Drop to use this photo". Shape plus text change, not color alone.
- Error (wrong type, too large to decode): the error pattern (section 9) directly under the dropzone.

## 8. Controls

### 8.1 Buttons
All: `min-height: var(--target-min)`, padding `0 var(--space-5)`, radius `--radius-pill`, `--text-body`, weight 600, `font-family: var(--font-text)`, gap `--space-2` between icon and label. Transition `background-color var(--duration-fast) var(--ease-standard)`. Narrow: `width: 100%` when a button is the only action in its row. Pairs are listed in section 11.

| Variant | Rest | Hover or pressed | Disabled | Use |
|---|---|---|---|---|
| **Primary** | bg `--accent`, text `--on-accent`, no border | bg `--accent-hover` | bg `--disabled-bg`, text `--text-secondary`, no shadow | One per screen: Save, Continue |
| **Secondary** | bg `--surface-content`, 1.5 px border `--accent`, text `--accent` | bg `--surface-page` | bg `--disabled-bg`, 1.5 px dashed `--swatch-border`, text `--text-secondary` | Restore, Choose sample, Cancel |
| **Destructive** | bg `--fail`, text `--on-fail` | bg `--fail-hover` | as primary disabled | Confirm Delete, Confirm Reset (only inside the dialog) |
| **Destructive quiet** | bg `--surface-content`, 1.5 px border `--fail`, text `--fail` | bg `--surface-page` | as secondary disabled | "Delete" on a list row, "Reset app data" |

- Icons accompany text, never replace it. Quiet destructive buttons always carry the word "Delete" or "Reset", with the trash icon.
- Primary buttons never appear on glass. Glass has only nav links.
- Focus: standard ring.

### 8.2 Links
Inline links: `--accent`, underlined always (2 px offset), `text-underline-offset: 0.2em`. Hover: `--accent-hover`. Allowed on `--surface-content` and `--surface-page` only. External links add the external icon and the words "opens in a new tab" (visually hidden is acceptable).

## 9. Feedback, dialog, lists, states

### 9.1 Confirmation dialog
Native `<dialog>` with `showModal()`.

| Part | Spec |
|---|---|
| Sheet | **Opaque** `--surface-content`, radius `--radius-sheet`, `box-shadow: var(--shadow-sheet)`, padding `--space-6`, `max-width: 26rem`, width `calc(100% - 2 * var(--gutter))`, centered. Not glass (⚠️ design choice kept from the research note, ask Wren to confirm) |
| Backdrop | `::backdrop { background: var(--scrim); }`, no blur |
| Icon | Warning triangle in `--warning` (Delete and Reset are irreversible), `aria-hidden` |
| Title | `--text-title-2`, 600, e.g. "Delete this experiment?" |
| Body | `--text-body`, names **what is lost**: the experiment name, date and coverage for Delete; "all saved experiments and the app database in this browser" for Reset (Wren owns the wording) |
| Actions | Row, trailing aligned, gap `--space-3`: **Cancel** (secondary) then **Delete** or **Reset** (destructive). Narrow: stacked, destructive last, full width |
| Focus | Initial focus on Cancel. Esc closes. Focus returns to the button that opened it |
| Motion | Sheet fades and scales from 0.98 to 1 in `--duration-standard`. None under reduced motion |

### 9.2 Saved experiments list
`<ul>` of rows inside a `.content-panel`. Heading "Saved in this browser" (`--text-title-2`), then the list. Rows separated by a 1 px `--separator` line (decorative).

Row (grid, desktop: `1fr auto`; narrow: stacked):
- Line 1: **name** (`--text-headline`, 600, `--text-primary`).
- Line 2: date (`--text-callout`, `--text-secondary`, from `Intl.DateTimeFormat`) and the coverage "37.4 %" (`--font-numeric`, tabular) plus "48,210 of 128,800 px" (`--text-caption`).
- Line 3: thresholds as numbers, `--font-numeric`, `--text-callout`: "H 100 to 130 · S 80 to 255 · V 50 to 255". A wrapped hue range reads "H 170 to 10 (wraps)".
- Actions: **Restore** (secondary) and **Delete** (destructive quiet), gap `--space-2`, each 2.75 rem tall. Narrow: both full width side by side.
- Row hover: background `--surface-page`. Focus: ring on each button.
- Footer of the panel: **Reset app data** (destructive quiet), separated by a 1 px `--separator` rule and `--space-6` of space, with a caption "Removes every saved experiment from this browser." (`--text-callout`, `--text-secondary`).
- Empty: icon, "No saved experiments yet." (`--text-callout`, `--text-secondary`) and no buttons except Reset (hidden when empty).
- Newly saved row: no highlight animation. The toast says "Saved", and the row appears at the top (the list is newest first).

### 9.3 Status and toast
**Inline status** (opaque, in the content flow): `.content-panel`-like strip, `--space-3` padding, 1.5 px border in the status color, radius `--radius-field`, icon (status color) and text (`--text-primary`, `--text-callout`). Use it for "Engine ready", "Photo was resized to 1600 px", "No pixels match this rule".

**Toast** (the only floating status, glass):
- `.toast.glass`, radius `--radius-control`, padding `--space-3 var(--space-5)`, `--text-callout`, text `--text-primary`, status icon in its color (icon visible 4.2:1 or more on glass, section 11).
- Position: fixed, bottom `--space-6`, centered, `max-width: 28rem`. Narrow: left and right `--gutter`.
- Contains a status icon, a word and a short sentence, for example check icon, "Saved in this browser". `role="status"` (errors use `role="alert"`).
- Duration: success 4 s then fade out in `--duration-standard`. Errors stay until dismissed (a visible Close button, 2.75 rem). Reduced motion: appear and disappear instantly.
- With reduced transparency or no `backdrop-filter`: solid `--glass-fallback` (text 16.01:1 light, 12.80:1 dark).
- Never over the sliders or the mask while the student is dragging: place the toast below the fold of the controls. Short toasts are fine; keep to one at a time.

### 9.4 Loading, processing, empty and error states
| State | Visual |
|---|---|
| **Loading the engine** (background, step 1 stays usable) | One inline status strip, info icon plus text "Loading the color engine…" (`--text-callout`). **Static**: no spinner. Controls that need OpenCV are disabled with the disabled style (8.1, 7.3) and a text reason. When ready the strip changes to the success pattern, "Engine ready", and is removed after 3 s (instantly under reduced motion) |
| **Ready** | No chrome. Nothing shows |
| **Processing** (after a slider move or upload) | "Updating" chip (info icon, `--text-label`) in the title row of the affected panel. Numbers keep their previous value. **Images are never dimmed or overlaid** |
| **Empty** (no photo) | Dropzone (7.9) |
| **Error: engine failed to start** | Opaque strip with 2 px `--fail` border, x icon, title "The color engine could not start" (`--text-headline`), a one-line cause (`--text-callout`) and a Try again primary button. Steps 1 and 2 stay usable if Wren's flow allows it |
| **Error: bad file, storage full, blocked** | Same strip, scoped near the cause, with a recovery action ("Choose another photo", "Delete an experiment", "Close other tabs and retry"). Wren owns wording; storage error codes are `quota`, `unavailable`, `blocked`, `version` |
| **Saved** | Toast (9.3) |

## 10. How It Works and Resources pages

Shared frame: the header (section 5, no step bar), `main`, footer. Page `h1` uses `--text-display`.

| Part | Spec |
|---|---|
| Intro | `h1`, then a one-sentence lead (`--text-headline`, 400, `--text-secondary`), max width `--prose-max` |
| Prose | `max-width: var(--prose-max)`, `--text-body`, `--lh-body`, paragraph gap `--space-4`, `h2` `--text-title-1` with `margin-top: var(--space-10)`, `h3` `--text-title-2`. Prose sits directly on `--surface-page`. Inline code uses `--font-numeric`, background `--surface-content`, 1 px `--separator`, radius `--radius-xs`, padding `0 0.25em` |
| Desktop (≥ 1024 px) | Two columns: a sticky "On this page" list (14 rem, links per 8.2, `top: calc(var(--sticky-h) + var(--space-4))`) and the article. Narrow: the list sits inline at the top, `--text-callout` |
| How It Works diagram | Four opaque cards (Page, Web Worker, OpenCV.js + WebAssembly, IndexedDB), each `--text-headline` title plus one line (`--text-callout`). Arrows with a text label between ("sends pixels", "sends back the mask", "Save stores"). Desktop: Page, Worker and OpenCV in a row, IndexedDB below Page. Narrow: vertical, down arrows. Cards are not color-coded, order and labels carry the meaning. Wrap the figure in `<figure>` with a `<figcaption>` that states the flow in words |
| Resources | A vertical list of `.content-panel` cards (padding `--space-5`, gap `--space-4`). Each: title as a link (`--text-headline`, `--accent`, underlined, external icon, "opens in a new tab"), description (`--text-callout`, `--text-secondary`), URL as plain text (`--font-numeric`, `--text-caption`, `--text-secondary`). Whole-card clicking is not used; the title is the link |
| Footer | Page surface, top 1 px `--separator`, `--text-callout`, `--text-secondary`. The text says it is a class project and nothing leaves the browser (Wren) |
| No images or glass | These pages have no glass beyond the header |

## 11. Contrast results (both themes)

Method: WCAG 2.2 relative luminance and ratio, same as `knowledge/ui-designer-apple-liquid-glass/examples/02-contrast-check.py` (✅ formula checked: black on white 21:1, #767676 on white 4.54:1; 🔎 test-results.md, 23 of 23 passed). Glass pairs are measured against the **worst backdrop** (tint composited over pure white and over pure black).

Labels: 🔎 = measured by the script on the example `tokens.css` (the same values are in `tokens.css` here). 🧮 = computed by hand from the luminance formula in this task (accuracy about ±0.1). **⚠️ Every 🧮 row is "to be verified by script"** by `qa-test-engineer`: extend `02-contrast-check.py` with the pair list below and point it at `docs/design/tokens.css`.

### 11.1 Text pairs (need 4.5:1)

| Foreground | Background | Light | Dark | Evidence |
|---|---|---|---|---|
| `--text-primary` | `--surface-content` | 16.83 | 15.63 | 🔎 |
| `--text-secondary` | `--surface-content` | 7.54 | 7.69 | 🔎 |
| `--accent` | `--surface-content` | 5.57 | 6.48 | 🔎 |
| `--text-primary` | `--surface-page` | 15.08 | 19.3 | 🧮 ⚠️ |
| `--text-secondary` | `--surface-page` | 6.75 | 9.49 | 🧮 ⚠️ |
| `--accent` | `--surface-page` | 4.99 | 8.0 | 🧮 ⚠️ (light is the tightest text pair, margin 0.49) |
| `--text-primary` | glass, worst backdrop | 11.92 | 9.80 | 🔎 |
| `--text-secondary` | glass, worst backdrop | 5.34 | 4.83 | 🔎 |
| `--text-primary` | `--glass-fallback` | 16.01 | 12.80 | 🔎 |
| `--text-secondary` | `--glass-fallback` | 7.17 | 6.30 | 🔎 |
| `--on-accent` | `--accent` (primary button) | 5.57 | 8.0 | 🧮 ⚠️ (light equals the accent on white pair) |
| `--on-accent` | `--accent-hover` | 6.94 | 10.1 | 🧮 ⚠️ |
| `--on-fail` | `--fail` (destructive button) | 6.54 | 9.2 | 🧮 ⚠️ |
| `--on-fail` | `--fail-hover` | 9.11 | 11.1 | 🧮 ⚠️ |
| `--accent-hover` | `--surface-content` (link hover) | 6.94 | 8.2 | 🧮 ⚠️ |
| `--fail` | `--surface-content` (quiet destructive text) | 6.54 | 7.45 | 🧮 ⚠️ |
| `--fail` | `--surface-page` | 5.86 | 9.2 | 🧮 ⚠️ |
| `--success` | `--surface-content` | 6.55 | 9.05 | 🧮 ⚠️ |
| `--success` | `--surface-page` | 5.87 | 11.2 | 🧮 ⚠️ |
| `--warning` | `--surface-content` | 5.93 | 12.05 | 🧮 ⚠️ |
| `--warning` | `--surface-page` | 5.31 | 14.9 | 🧮 ⚠️ |
| `--text-secondary` | `--disabled-bg` (disabled buttons and fields) | 6.00 | 6.30 | 🧮 ⚠️ (dark: same pair as the verified fallback, `#2c2c2e`) |
| `--surface-content` | `--text-primary` (current step number, inverse) | 16.83 | 15.63 | 🔎 (same pair, swapped) |
| `--text-primary` | `--surface-page` (letter chip) | 15.08 | 19.3 | 🧮 ⚠️ |

Rule: **no `--accent` text on glass.** Accent on the worst glass backdrop is 3.95:1 light and 4.07:1 dark (🧮 ⚠️), below 4.5:1. On glass, only `--text-primary` and `--text-secondary` are used. Accent appears on glass only as a 2 px underline (graphic, 3:1 is enough).

### 11.2 Non-text pairs (need 3:1)

| Element | Against | Light | Dark | Evidence |
|---|---|---|---|---|
| `--swatch-border` (swatch, field, canvas, tile) | `--surface-content` | 3.26 | 5.22 | 🔎 |
| `--swatch-border` | `--surface-page` | 2.92 | 6.44 | 🧮 ⚠️ **below 3 in light**, so bordered items sit on `--surface-content` only |
| `--swatch-border` | white tile (`--mask-white`) | 3.26 | 3.26 | 🧮 ⚠️ |
| `--swatch-border` | black tile (`--mask-black`) | 6.44 | 6.44 | 🧮 ⚠️ |
| `--accent` meter fill | `--surface-content` | 5.57 | 6.48 | 🔎 |
| `--accent` meter fill | `--track` over the surface | 4.10 | 4.06 | 🧮 ⚠️ |
| `--text-secondary` bar fill | `--track` over the surface | 5.9 | 5.5 | 🧮 ⚠️ (approximate) |
| `--text-primary` slider thumb border | `--surface-content` | 16.83 | 15.63 | 🔎 |
| Focus ring `--accent` | `--surface-content` | 5.57 | 6.48 | 🔎 |
| Focus ring `--accent` | `--surface-page` | 4.99 | 8.0 | 🧮 ⚠️ |
| Focus ring `--accent` | glass, worst backdrop | 3.95 | 4.07 | 🧮 ⚠️ |
| `--accent` border (secondary button) | `--surface-content` | 5.57 | 6.48 | 🔎 |
| `--success` icon | glass, worst backdrop | 4.64 | 5.68 | 🧮 ⚠️ |
| `--fail` icon | glass, worst backdrop | 4.63 | 4.68 | 🧮 ⚠️ |
| `--warning` icon | glass, worst backdrop | 4.20 | 7.56 | 🧮 ⚠️ |
| Status icons and borders (`--success`, `--fail`, `--warning`) | `--surface-content` | 6.55, 6.54, 5.93 | 9.05, 7.45, 12.05 | 🧮 ⚠️ (same values as the text rows) |
| Locked step border and icon, `--text-secondary` | glass, worst backdrop | 5.34 | 4.83 | 🔎 |

Not required to meet 3:1, because they are decorative and never the only cue: `--separator` hairlines, step connectors, the `--range-dim` overlay.

### 11.3 Increased contrast overrides (`prefers-contrast: more`)
| Pair | Light | Dark | Evidence |
|---|---|---|---|
| `--swatch-border` override (`#6c6c70` light, `#aeaeb2` dark) on `--surface-content` | 5.23 | 7.69 | 🧮 ⚠️ (dark value is the verified secondary-text pair) |

### 11.4 Verify
Quinn: run the extended checker on `docs/design/tokens.css`. Extra pairs to add are every 🧮 ⚠️ row above. The script's parser reads hex and `rgb(R G B / A)` tokens, light block first, then the single dark block, stopping at the first glass rule. Keep that file order.

## 12. Fallbacks and modes (all in `tokens.css`)

| Condition | Behavior |
|---|---|
| `prefers-reduced-transparency: reduce` (experimental ⚠️, MDN) | `.glass` uses solid `--glass-fallback`, `backdrop-filter: none` |
| No `backdrop-filter` (`@supports not`) | Same solid fallback |
| `prefers-reduced-motion: reduce` | Durations 0 ms, animations and transitions effectively off, `scroll-behavior: auto`. Every state change still shows through text and shape |
| `prefers-contrast: more` | Stronger `--swatch-border`, glass border in `--text-secondary` |
| `forced-colors: active` | `.glass` becomes Canvas and CanvasText. `forced-color-adjust: none` on swatches, tiles, canvases and channel swatches, so exact colors survive. Everything else follows system colors |
| Light and dark | Follow `prefers-color-scheme`. No manual toggle (not in scope, avoids a new control) |
| 200 % zoom | Falls into the narrow layout. Verify no horizontal scroll at 320 px CSS width |

## 13. Review checklist for the build (Sable's visual check)

1. `.glass` appears only on the header, the step bar and the toast. No panel, swatch or image has `backdrop-filter`, `opacity` or `filter`.
2. Swatch and tile computed colors equal the data (`rgb(255, 128, 0)` and so on) and each has the border.
3. 255 and 0 tiles are both visible, in both themes.
4. All numbers are tabular and do not move while a slider is dragged.
5. Locked, current and done steps differ without color. Status chips have icon and word.
6. Keyboard focus ring is visible on glass, page and content in both themes.
7. Reduced motion, reduced transparency and 200 % zoom behave as in section 12.

## 14. Open items

| Item | Owner | Note |
|---|---|---|
| Confirm the dialog sheet is opaque rather than glass | Wren | Chosen for legibility. Revisit only if the dialog feels too heavy |
| Confirm that step 4's Rule panel shows one channel at a time, or all three | Wren | The visual spec supports both |
| Verify the 🧮 pairs by script | Quinn | Section 11.4 |
| Verify `prefers-reduced-transparency` in the target browsers | Quinn | ⚠️ experimental feature |
| Confirm live-region behavior with VoiceOver and NVDA | Quinn | From the coverage meter note |
| Thumbs and tracks across Chromium, Firefox and WebKit | Leo | The `::-webkit-slider-*` and `::-moz-range-*` selectors need duplicate rules |
