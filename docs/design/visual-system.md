# Visual system: From Pixels to Vision

This file has two parts. **Part A (V3)** is the current visual language for the `refinement-v3` branch. **Part B (V1)** is the foundation and stays valid wherever Part A does not override it. When both speak, A wins. Token file: [`tokens.css`](tokens.css) (additive: every V1 token still works). Assets: [`assets/`](assets/).

Evidence labels: ✅ verified (docs), 🔎 verified (run), 🧮 derived by hand, ⚠️ assumption. Sources for Part A: `docs/v3/spec.md`, `docs/v3/wireframes.pdf` (read page by page), orchestrator decisions D1 to D6, Part B, Apple HIG *Materials*, *Color*, *Accessibility* (via `knowledge/ui-designer-apple-liquid-glass/docs/`), WCAG 2.2 SC 1.4.1, 1.4.3, 1.4.11. All strings come from Wren's `copy.md`. Any words in quotes below are layout placeholders.

---

# Part A: V3

## V3.0 Direction and the decisions I am making

V3 is **calmer than V2 and flatter than V1**: one persistent header, one row of stage buttons, white cards on a neutral ground, one tinted TRY IT box per stage. No panel competes with another, nothing floats, nothing scrolls inside itself.

| Decision | Why | Evidence |
|---|---|---|
| **No glass in the layout.** The header and the stage row are normal flow, flat on `--surface-page`. Glass remains only for the toast (and nothing else). | D2: the header must not hide content. A non-sticky bar has nothing to float over, so a blur would be decoration, and HIG says use Liquid Glass sparingly and only for controls that float above content (✅ HIG *Materials*). Part B principle 1 is narrowed accordingly. | ✅ HIG, `knowledge/.../01` |
| **Nothing sticks on desktop.** The header is about 72 px and scrolls away. The only sticky element in V3 is the opaque result strip on narrow screens (V3.11). | Each stage fits one screen at 1366 x 768 (V3.9), so a sticky bar would only cost height. | 🧮 V3.9 |
| **Brand green (`--brand`) for "current" and "go forward"; blue `--accent` stays for links and the focus ring.** | The wireframes use green for the current stage, Next and TRY IT. Keeping the blue focus ring means the ring is never lost against a green button. | wireframes p.1 to 5 |
| ⚠️ **Challenge (HIG Color: "avoid using the same color to mean different things").** A green UI accent sits next to the green pixel that students judge in stages 3 to 5. | Mitigations: `--brand` is dark and muted (#1f6b43, HSV about H 71 S 205 V 107 in OpenCV units) while the pixel is (60, 255, 192) and bright. Brand color is only on chrome (stage button, Next, Save, TRY IT label, nav underline). The pixel, mask and images never sit on a green surface. Every state also has a shape (check, bold, filled vs outlined). If testers confuse them, switch `--brand` to the V1 blue with no layout change (swap two token values). | 🧮 |
| **Buttons are 10 px rounded rectangles, not pills.** | Matches the wireframes and reads calmer next to the rectangular swatch. Hit area stays 44 px. | wireframes |
| **The V1 "changed" tag in stage 2 is retired.** | It points at the HSV numbers that changed, which answers the stage 2 TRY IT question before the student looks. The discovery now lives only in the optional "Show discovery" disclosure. ⚠️ Wren to confirm. | spec §6 |
| **BGR slider fills use channel hints** (blue, green, red) in stages 1 and 2, as in the wireframe. | V1 left them plain. A tinted fill helps students tie a slider to its channel. It is UI, not the judged swatch, and each fill is at least 3:1 against the track. Names and numbers stay the real signal. | wireframes p.1, 2 |

## V3.1 Layer map and rules that still apply

| Layer | Examples | Surface |
|---|---|---|
| Page | Ground | `--surface-page` (#f2f2f7 light, #000 dark) |
| Content | Cards, swatch, mask rectangle, image panels, readouts, coverage number, saved list, dialog sheet, narrow result strip | `--surface-content`, opaque, no `opacity`, `filter` or `backdrop-filter` |
| Instructional | TRY IT box | `--brand-tint` (opaque). Never behind a swatch or image. Text only |
| Floating | Toast | `.glass` (unchanged) |

Part B rules that do not change: glass never touches a judged color; 14 px minimum for text with a unit or range; no light weights; status is icon plus word; numbers are tabular (`.num`); 44 px targets (`--target-min`); focus ring `3px solid var(--focus-ring)`, offset 2 px, on every control.

**Reading width.** Pages use `--content-max-v3` (80rem, 1280 px) with `padding-inline: var(--gutter)`. Prose (lead sentence, disclosures) is capped at `--lead-max` (48rem) so lines stay about 70 characters.

## V3.2 Header (persistent, normal flow)

Markup order: logo, name block, nav. One element, `<header>`, opaque `--surface-page`, no border, no shadow, no glass. Not sticky.

| Part | Spec |
|---|---|
| Height | `--site-header-h` 4.5rem (72 px): `padding-block: 0.75rem`, so a 48 px logo fills it. 3.5rem on viewports shorter than 46rem and at least 64rem wide (logo 40 px) |
| Logo | `assets/logo-v3.svg`, `height: var(--logo-h)` (48 px, 40 compact, 28 px at 600 px and below), `width: auto`, `alt=""` (the name beside it carries the meaning). 176 x 48 viewBox, so 176 px wide at 48 px |
| Name | "From Pixels to Vision", `--text-brand-name` 1.5rem (24 px), 700, `--lh-tight`, `--text-primary`. A link to the Lab (`index.html`). It is **not** the page `h1`; the stage heading is |
| Subtitle | "From numbers to color", `--text-brand-sub` 0.875rem (14 px), 400, `--text-secondary`, 2 px under the name. 6.75:1 on the page (existing pair) |
| Gap | 16 px between logo and name block. Name block is `display: grid; row-gap: 2px` |
| Nav | `<nav aria-label>` Lab, How It Works, Resources, on the trailing side, vertically centered. Links: `--text-body` 1rem, 600, `--text-primary`, `min-height: var(--target-min)`, `padding-inline: var(--space-3)`, radius `--radius-btn`, gap `--space-1` |
| Current page | `aria-current="page"`, weight 700, 2 px underline in `--brand`, 6 px under the text baseline box (`text-underline-offset: 0.35em`). Brand on page is 5.8:1 (graphic needs 3:1) |
| Hover | Underline in `--text-primary`, `--duration-fast` |
| Narrow (at most 37.5rem) | Row 1: logo (28 px, 103 px wide) then name (`1.0625rem`, may wrap to two lines) and subtitle. Row 2: nav, `justify-content: space-between`, `flex-wrap: wrap`. No hamburger. Height about 126 px. Not sticky |
| Dark | `--surface-page` is black. The logo switches colors by itself (V3.14) |

## V3.3 Stage navigation row

One row directly under the header. Left: an `<ol>` of five stage buttons. Right: the reserved Back and Next slot.

```
[ 1 BGR ] [ 2 Compare ] [ 3 HSV ] [ 4 Mask ] [ 5 Picture ]            [ Back ] [ Next ]
```

| Part | Spec |
|---|---|
| Row | `display: flex; align-items: center; gap: var(--space-3)`; margin `var(--space-2) 0 var(--space-4)`. The stage list takes `flex: 1`; the actions slot is `inline-size: var(--nav-actions-w)` (15.5rem) and keeps that width even when Back or Next is absent (the empty slot stays empty, so **Next never moves**; Back is absent on stage 1, Next on stage 5) |
| Stage button (`<button>`) | `flex: 1 1 var(--stage-btn-min)` (8.5rem, grows equally), `min-height: var(--target-min)`, padding `0 var(--space-4)`, `--text-callout` 0.9375rem, weight 600, radius `--radius-btn`, text left-aligned. Label is "number, space, name" ("1 BGR"). The number is always visible |
| **Default** | Fill `--surface-content`, 1.5 px solid `--swatch-border` (3.26:1 light, 5.22:1 dark), text `--text-primary`, weight 600 |
| **Hover** | Fill `--surface-page` |
| **Current** | Fill `--brand`, no border, text `--on-brand`, weight 700. `aria-current="step"`. Hover `--brand-hover` |
| **Done** | Default look plus a **check icon** (1.125rem, 2 px stroke, `--brand`) after the label, trailing, and the border changes to 1.5 px solid `--brand`. The number stays. Shape (check) and border carry it, not color alone |
| **Current and done** | Current fill, and the check icon in `--on-brand` after the label |
| **Focus** | Standard 3 px blue ring, offset 2 px. On a green current button the ring sits outside on the page, 4.99:1 light, 8.0:1 dark (existing pairs) |
| Accessible name | "Stage 3 of 5: HSV" plus ", done" when done. Wren owns the string. **No `aria-disabled`, no lock** (D1: all stages always reachable) |
| Done rule | Done is positive reinforcement only: a stage is marked done after the student has used its main control once (Wren decides the trigger). It never gates anything |
| Back | Secondary: fill `--surface-content`, 1.5 px `--swatch-border`, text `--text-primary` 600, `min-width: 7rem`, 44 px tall. `rel` and keyboard like any button |
| Next | **Primary**: fill `--brand`, text `--on-brand`, 600, `min-width: 7rem`, 44 px. It is the one primary in stages 1 to 4. On stage 5 the primary is **Save experiment** |
| Transition | Fill `--duration-fast` |

**Wrapping.**

| Width | Behavior |
|---|---|
| 64rem and wider | One row as above. At 1024 px each stage button is about 137 px, which holds "2 Compare" plus the check (🧮 about 100 px of text plus 32 px padding plus icon, tight, ⚠️ Quinn checks at 1024) |
| 37.5rem to 64rem | Two rows. Row 1: the five stage buttons across the full width, `flex: 1`. Row 2: Back and Next, trailing, same 15.5rem slot |
| 37.5rem and below | Row 1: five **number-only** buttons, `flex: 1 1 0`, `min-width: var(--target-min)`, gap 6 px (5 x 44 + 4 x 6 = 244 px, fits 288 px at 320 px). The name is `.sr-only`. A done check is shown after the number (about 30 px of content in 44 px). Row 2: Back and Next each `flex: 1`, gap `--space-3`. DOM order is Back then Next |

## V3.4 Stage page frame

```
Heading (h1)
Lead sentence
[ card ] [ card ] ( [ card ] on stage 4 )
[ TRY IT box, full width ]
```

| Part | Spec |
|---|---|
| Heading | `h1`, `--text-stage-h` (clamp 1.625rem to 2rem, 32 px at 1366), 700, `--lh-tight`, `--text-primary`. Focus moves here on stage change (Wren and Leo) |
| Lead | One sentence, `--text-lead` 1.125rem (18 px), 400, `--lh-snug`, `--text-secondary`, `max-width: var(--lead-max)`, 4 px under the heading |
| Spacing | Nav row to heading 24 px. Lead to cards 20 px. Cards to TRY IT 16 px (12 px on compact heights) |
| Card grid | `display: grid; gap: var(--grid-gap)` (1.5rem from 1024 px). Stages 1 to 3: `grid-template-columns: 1fr 1fr`. Stage 4: `repeat(3, 1fr)` (equal, as in the wireframe). Cards stretch to the same height (`align-items: stretch`) |
| Card (`.card`) | `--surface-content`, 1 px `--card-border`, radius `--radius-card` (16), padding `--space-5` (20 px) on desktop, `--space-4` narrow. Flat, no shadow. Card title (stage 4 only): `--text-title-2` 1.25rem, 600, with a numbered badge (V3.8) |
| **TRY IT box** (`.try-it`) | Full width, `--brand-tint` fill, 1 px `--brand-tint-border`, radius 12, padding `--space-4` `--space-5`. Label "TRY IT": `--text-label` 0.875rem, 700, uppercase, letter-spacing 0.04em, color `--brand` (5.76:1 on the tint, 7.1:1 dark). Then the **instruction** (one sentence, `--text-headline` 1.0625rem, 600, `--text-primary`). Then an optional second line (`--text-callout`, `--text-secondary`) that holds the follow-up question and the disclosure triggers (V3.5). Maximum three lines before disclosures |
| Placement | Under the cards. On narrow it comes after the cards, and the sticky result strip keeps the result visible while reading it |
| No footer note | The wireframe footer lines ("Layout reference only...", "V3 / N of 5") are annotations, not UI. Do not build them |

## V3.5 Optional question disclosures

Native `<details>` / `<summary>`, worded as questions ("Why BGR rather than RGB?"). They open **inline, inside the TRY IT box (stages 1 to 3, 5) or the card (stage 4's "Optional S / V limits")**, push only the content below them, and never scroll the page or move focus.

| Part | Spec |
|---|---|
| Summary | `display: inline-flex; align-items: center; gap: var(--space-2); min-height: var(--target-min); padding: 0 var(--space-2)`; `--text-callout`, 500, `--text-secondary` (6.70:1 on the tint). Cursor pointer. Native marker hidden (`list-style: none`, `::-webkit-details-marker { display: none }`) |
| "+" affordance | A 14 px glyph after the question, two 2 px bars in `currentColor` drawn with two `linear-gradient` backgrounds on `::after`. Open: the vertical bar is removed, so "+" becomes "−". The state is also native (`open`), so the glyph is never the only cue. The question text is the click target too |
| Layout in the box | Disclosures sit in a wrapping row under the instruction, gap `--space-4`. Two per box at most (stage 1: "Why BGR rather than RGB?" and "What is RGBA?") |
| Hover | Text becomes `--text-primary`, underline 1 px |
| Focus | Standard ring on the summary, radius `--radius-xs` |
| Body | Opens **below the row**, full width of the box: `background: var(--surface-content)`, 1 px `--card-border`, radius `--radius-field`, padding `--space-4`, margin-top `--space-2`; text `--text-callout`, `--text-primary`, `max-width: var(--lead-max)`. White body on a tinted box keeps reading text on a neutral surface and makes it clearly "extra" |
| Two open at once | Allowed. Each body opens under the shared row, in DOM order |
| Motion | None. `details` toggles instantly (also under reduced motion) |
| Stage 4 "Optional S / V limits" | Same component, but **inside the rule card**, summary in `--text-primary` 600 with the same "+" glyph. When open, the S and V groups appear below it and the per-channel pass/fail lines appear in the mask card (V3.8). Nothing above shifts |

## V3.6 Stages 1 to 3: sliders and the live pixel

Layout: left card holds the controls, right card holds the large live rectangle and its numbers (wireframes p.1 to 3). Stage 2 adds the HSV readout (V3.7).

**Slider row (stages 1 to 3):** label left (`--text-headline` 1.0625rem, 600, "Blue (B)") and the live value right (`--font-numeric`, `--text-readout-m`, 600, tabular, right-aligned in a `4ch` slot), slider below, full width. The exact-value number field from V1 7.3 stays as a field **beside the value** only on stage 5 and when keyboard users need it; in stages 1 to 3 the value in the row is the editable field itself (V1 field style: 5rem wide, 44 px tall, `--border-field`, `--swatch-border`), so there is one number per slider, not two. Row gap `--space-5`.

| Slider | Track | Fill | Thumb |
|---|---|---|---|
| BGR (stages 1 and 2) | `--track`, 0.5rem, pill, 1 px `--swatch-border` | `--chan-b`, `--chan-g`, `--chan-r` from the left to the thumb | 1.75rem circle, fill = the same channel token, 3 px ring in `--surface-content`, plus a 1 px outer line in `--text-primary` so the ring reads on any card |
| H (stage 3) | `--hue-gradient` (exact for OpenCV, see tokens) | none | Neutral: `--surface-content` fill, 2 px `--text-primary` border |
| S and V (stage 3) | V1 dynamic gradient from the current H and V, or H and S (V1 7.3) | none | Neutral, same as H |

Min and max ends are `--text-caption` under the track (V1). Thumb hover border 3 px. Focus ring on the thumb. Native `<input type="range">` styled with `::-webkit-slider-*` and `::-moz-range-*`.

**Live rectangle card (stages 1 to 3):** the swatch is `width: 100%; height: var(--pixel-h)` (about 14rem, 8rem when short, 8rem narrow), `--radius-swatch`, 2 px `--swatch-border`, opaque exact color. Under it, one line in `--font-numeric`, `--text-readout-l` 1.5rem, 600: "BGR = (255, 0, 0)". Nothing overlays the swatch. Stage 3's line is the converted BGR.

**Stage 3 progressive reveal (D3):** as V1 7.3b (Hue first; S then V appear below when moved; "New" tag and hint line). Add two **secondary** buttons at the bottom of the control card, 44 px tall: "Show all three sliders" (visible until all three are shown, then removed) and "Reset to starting values" (always visible, quiet). Start values: H 60, S 255, V 192. Both use the Back button style. Reset does not animate.

## V3.7 Stage 2: HSV readout

Right card: swatch (height `--pixel-h-s2`, 6 to 9rem) above three readout rows. Read-only, so **not boxed and not field-styled**: plain text on the card, so it can never be mistaken for an input.

```
H   0    Hue: color family
S   127  Saturation: vivid or muted
V   255  Value: brightness
```

| Part | Spec |
|---|---|
| Row | `display: grid; grid-template-columns: 1.75rem var(--readout-xl-w) 1fr; align-items: baseline; column-gap: var(--space-3)`; row gap `--space-2`; row height at least 2.5rem |
| Letter | `--text-title-2` 1.25rem, 600, `--text-secondary`, **kept** (it is how the student reads "H S V" in the lesson) |
| Number | `--font-numeric`, `--text-readout-xl` 2rem, 700, tabular, `--text-primary`, right-aligned in the fixed `3.5ch` slot so digits do not jump. This is the most prominent text on the card |
| Name | **Full name first:** "Hue" in `--text-headline` 1.0625rem, 700, `--text-primary`, then ": color family" in `--text-callout`, 400, `--text-secondary`, on the same line. Wraps under on narrow |
| Compare | The BGR numbers sit in the left card and the HSV numbers in the right card, so the student compares across the two cards. Both use tabular monospace, so equal numbers look equal |
| Loading | Number shows "…" in the same slot while the engine loads (`aria-busy`) |
| Live | One `aria-live="polite"` region, throttled (Wren), no animation, no tag when a value changes |

## V3.8 Stage 4: pixel, rule, mask

Three equal cards (V3.4) with numbered badges: a 1.75rem circle, `--surface-page` fill, 600, `--text-primary` number, then the title ("Fixed pixel", "Your green rule", "Mask result"). The three cards have different structure, so they are not told apart by color alone.

**Card 1, Fixed pixel (read-only).** Swatch as V3.6 (`--pixel-h`, same width as the mask rectangle). Under it: "H = 60  S = 255  V = 192" in `--font-numeric`, `--text-readout-l` 1.5rem, 600, tabular, plain text, no chips. Then one line "This color does not change." in `--text-callout`, `--text-secondary`. No slider, no field, no focusable element. (Wireframe note: do not represent fixed hue as a slider.)

**Card 2, Your green rule.** Two slider rows, Minimum hue then Maximum hue (V3.6 row spec, H gradient track, neutral thumb, editable value). Under them the **range indicator**, then the line "S and V unrestricted" (`--text-callout`, `--text-secondary`), then the "Optional S / V limits +" disclosure (V3.5). Reset: a quiet secondary button "Reset" in the card footer.

**Range indicator (visibly not a slider).** Purpose: show where 45 to 75 sits on the hue scale.

| Property | Slider (control) | Range indicator (display) |
|---|---|---|
| Shape | 0.5rem pill track, 1.75rem **circle** thumb | `--range-bar-h` 0.875rem **flat bar**, radius 2 px, **no thumb, no circle, no handle** |
| Color | Neutral or hue gradient with neutral thumb | `--hue-gradient` bar, with the part **outside** the accepted range covered by `--range-dim` |
| Marking | The thumb | A **square-cornered outline frame** (2 px `--text-primary`, radius 0, 4 px taller than the bar on both sides) around the accepted span |
| Interaction | Draggable, focusable, hover state | `aria-hidden="true"`, `tabindex` absent, `pointer-events: none`, default cursor, no hover or focus style |
| Text | Value in the row | Caption under it: "Accepted: 45 to 75" in `--font-numeric`, `--text-caption`, `--text-secondary`, with "0" at the leading end and "179" at the trailing end |

- Hue wrap (min above max): two dimmed gaps and **two** frames (0 to max and min to 179), plus the info line with the icon (V1 7.4 item 4). Never color alone.
- ⚠️ **Optional pixel marker** (Wren decides): a 2 px vertical line, 6 px taller than the frame, with the label "Pixel 60" above it in `--text-caption`. It carries the lesson ("inside or outside") but adds an element; leave it out if the stage already feels busy. It must not be a triangle or circle.
- Max height of the whole indicator with caption: 3.25rem (52 px).

**Card 3, Mask result.** The mask is the primary result, not a status panel.

| Part | Spec |
|---|---|
| Rectangle | Same size and radius as card 1's swatch (`--pixel-h` tall, full card width), fill `--mask-white` (#fff) or `--mask-black` (#000), **3 px solid `--swatch-border`** (`--border-tile`) on **both**, so white reads on the white card (3.26:1) and black reads on the dark card (5.22:1) |
| Switching | **Instant** change between white and black, no transition, no fade. Same under reduced motion. Nothing overlays it and the numbers sit **below** it |
| Result line | One row: the number `255` or `0` in `--font-numeric`, `--text-readout-xl` 2rem, 700; a 1 px vertical rule (`--separator`, 1.5rem tall); an icon and the words "Matches rule" or "Does not match rule" in `--text-headline`, 700. Matching: check icon plus `--success` text. Not matching: x icon plus `--fail` text. Both pairs already exceed 4.5:1 on the card in both themes (🔎 V1 table 11.1). The words and icon carry meaning, so color is redundant |
| Reason | Under it, `--text-callout`, `--text-primary`: "Hue 60 is inside 45-75." or "Hue 60 is outside 45-75." (en dash from `copy.md`) |
| Per-channel pass or fail | **Only when S/V limits are open.** Three short rows (H, S, V) under the reason in `--font-numeric`, `--text-callout`, each with a V1 result chip (icon plus Pass or Fail). Hidden while the disclosure is closed |
| Live | `aria-live="polite"` on the result line and reason only |

**TRY IT (stage 4).** Instruction line then the one-sentence mask definition as the second line (no disclosure needed). Reset sits in card 2.

**Tablet (37.5 to 64rem):** two columns. Cards 1 and 2 on row 1; the mask card spans both columns on row 2 with the rectangle on the left and the result lines on the right. **Narrow:** one column, order 1, 2, 3, plus the sticky result strip (V3.11) so the mask stays visible while dragging.

## V3.9 Stage 5: three images, compact rule panel

```
[ Fruit table ] [ Autumn garden ] [ Upload photo ]
┌ Original ──────┐ ┌ Mask ──────────┐ ┌ Isolated colors ┐
│   image        │ │   image        │ │   image         │
│ caption        │ │ caption        │ │ caption         │
└────────────────┘ └────────────────┘ └─────────────────┘
┌ rule panel ───────────────────────────────────────────────────┐
│ Minimum hue ----o---   Maximum hue ----o---     18.8 % selected │
│ [S / V range controls +] [Reset rule]           9 of 48 pixels │
│                                                  [Save experiment] │
└────────────────────────────────────────────────────────────────┘
```

**Picture buttons.** A row of three secondary buttons (Back style, 44 px, 10 px radius, 12 px gap). The **chosen** one has the current-stage look (fill `--brand`, `--on-brand`, weight 700, `aria-pressed="true"`), so the pressed state is a fill change plus weight, not color alone. Upload is the third button, with an upload icon. Error strips go directly under the row (V1 9.4).

**Image panels (three equal).** `display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: var(--grid-gap)`. Each is a `.card`, padding `--space-3` (12 px, `--space-2` when short). Inside: title (`--text-headline`, 600), the canvas, then the caption (`--text-caption` 14 px, `--text-secondary`: "The input picture", "White = match; black = no match", "Only matching original pixels remain"). Canvas: `display: block; margin-inline: auto; width: auto; max-width: 100%; max-height: var(--img-h)`, aspect ratio kept, 2 px `--swatch-border`, radius `--radius-swatch`, no overlay, no opacity, `forced-color-adjust: none`. Centered on the card, so all three are the same size.

**Checkerboard (isolated).** Neutral grays only: `--checker-a` #d0d0d0 and `--checker-b` #9a9a9a, `--checker-size` 16 px squares, **identical in both themes**, painted under the isolated canvas (V1 7.7). It is a "removed pixels" legend. Never tint it, never theme it.

**Rule panel (`.card`, directly under the images, 12 px below).** `display: grid; grid-template-columns: 1fr 1fr minmax(15rem, 0.8fr); gap: var(--space-3) var(--space-6); padding: var(--space-3) var(--space-5)`.

| Cell | Content |
|---|---|
| Column 1 | Minimum hue row (V3.6 row: label, value, slider; neutral thumb; 44 px hit area) |
| Column 2 | Maximum hue row |
| Column 3, rows 1 and 2 (results) | Coverage: the large number, then the count line, then **Save experiment** |
| Row 2, columns 1 and 2 | "S / V range controls +" disclosure (V3.5 summary style in `--text-primary`, 600) and "Reset rule" (quiet secondary button), left-aligned, gap `--space-3` |

- **Coverage number:** "18.8 %" (one decimal, V1) in `--font-numeric`, `--text-readout-xl` 2rem, 700, tabular, `--text-primary`, with "selected" after it in `--text-headline` 600. Under it "9 of 48 pixels" in `--font-numeric`, `--text-callout`, `--text-secondary`. No bar in this panel (the number is the meter in V3; the V1 bar is dropped here to save 12 px and a second encoding). The number and count sit in one `aria-live="polite"` region, updated after the slider settles. Updating: keep the last numbers, show the V1 Updating tag in a reserved slot, never dim.
- **Save experiment:** the stage 5 primary: fill `--brand`, `--on-brand`, 600, 44 px, full width of column 3. Saved list: a disclosure "Saved experiments +" at the panel's trailing edge under Save (wireframe) that jumps nowhere; the full saved list is the section below the panel (D5). Both may exist; Wren decides if the disclosure stays.
- **S / V open:** one extra row, four sliders in four columns (S min, S max, V min, V max), inside the same card, above the footer row. Adds about 78 px; the page grows downward and **never auto-scrolls**.
- Min above max for H: wrap note with the info icon (V1 7.4). For S and V: warning triangle plus the V1 string.

**Pixel budget at 1366 x 768 (🧮; ⚠️ Quinn measures).** Two cases, because a 768 px laptop shows only about 650 px of page below the browser chrome.

| Piece (px) | Default (viewport at least 736 px tall) | Compact (shorter than 736 px, at least 1024 wide) |
|---|---|---|
| Header | 72 | 56 |
| Nav row (8 + 44 + 16, compact 8 + 44 + 10) | 68 | 62 |
| Heading and lead (+ 12 below) | 37 + 4 + 22 + 12 = 75 | 30 + 2 + 21 + 12 = 65 |
| Picture buttons (44 + 12, compact 44 + 10) | 56 | 54 |
| Image card chrome (padding 24, title 24, gaps 12, caption 20, compact 20 + 22 + 8 + 20) | 80 | 70 |
| Gap to rule panel | 12 | 10 |
| Rule panel (padding 24, row 1 = 66, gap 8, row 2 = 44; compact padding 20, gap 6) | 142 | 136 |
| **Total chrome** | **505** | **453** |
| Image height (`--img-h`) | `100dvh - 32rem` (512 px, 7 px slack) | `100dvh - 29rem` (464 px, 11 px slack) |
| At 768 px viewport | 768 - 512 = **256 px image**, panel bottom at 505 + 256 = **761 px** (inside 768) | n/a |
| At 650 px visible | n/a | 650 - 464 = **186 px image**, panel bottom at 453 + 186 = **639 px** |
| At 600 px visible | n/a | image floor 144 px (9rem), bottom at 597 px |

So at 1366 x 768 the three images, both hue sliders, the coverage number and the Save button are on one screen without scrolling in both cases. Images are about 341 px wide (256 px tall at 4:3) in the default case. Opening S / V adds 78 px; that row ends about 3 px below the fold at 768 and moves into view with a small user scroll, with the images still visible. 🧮 All numbers are hand arithmetic from the specs above.

**Below the panel:** optional guided experiments (collapsed disclosures, V3.5), optional explanations, then **Saved experiments** (V1 9.2 list, unchanged, `.card`). No link in the lab jumps to a partly hidden section.

**Narrow:** buttons wrap (two per row, Upload full width), images stack full width (`--img-h: none`, `width: 100%`), the rule panel is one column in order min hue, max hue, S/V disclosure, Reset, coverage, Save. The sticky result strip shows the coverage.

## V3.10 How It Works and Resources

Shared frame: the V3 header, no stage row, `main` at `--content-max-v3`. Page `h1` uses `--text-display`.

| Part | Spec |
|---|---|
| Layout, 64rem and wider | Each story section is a two-column grid `minmax(0, 1fr) minmax(0, 1fr)`, gap `--space-10`, `align-items: start`: prose on the leading side (`--prose-max` 42rem), the figure in a `.card` (padding `--space-5`) on the trailing side. The figure sits beside the paragraph that explains it. **Exception:** `pipeline.svg` is wide (about 4:1) and goes full width (one column) between its paragraphs |
| Below 64rem | One column. The figure follows the paragraph that introduces it, full width inside its card |
| Below 37.5rem | `pipeline.svg` is swapped for `pipeline-stacked.svg` (`<picture><source media="(max-width: 37.5rem)" srcset="pipeline-stacked.svg">`). Other figures scale (width 100%, height auto). At 288 px, `architecture.svg` shows text at about 11 px and `color-models.svg` at about 12 px (🧮 scale 0.6 of 18 to 20 px). If that is too small, Leo renders the four shades as an HTML table (real text, scalable) and keeps the SVG for wide screens |
| Story A | Four shades table (`color-models.svg`) beside its paragraph: the Hue column carries a bracket (2 px outline) so "all four have the same Hue" is visible before it is read. Then the pipeline full width. Then the sentence that masks can also be built from BGR, RGB, grayscale or other criteria |
| Story B | `architecture.svg` beside the technology paragraph. The privacy and storage limitation text stays as prose under it |
| Captions | **No `figcaption` that repeats the paragraph.** The SVG has `<title>` for assistive tech, and the `<img>` alt is one short phrase (below). Keep a figcaption only where it adds a fact the paragraph lacks |
| Resources | **Header only changes.** Content, cards and links are V1's (Part B 10), restyled by tokens only |

Alt text (Wren may reword): pipeline "Five steps from original image to isolated colors", architecture "Netlify hosts the page; in your browser the page uses a Web Worker with OpenCV.js and WebAssembly, and IndexedDB", color models "Four reds with different BGR and HSV numbers but the same Hue of 0".

## V3.11 Narrow result strip (V1 7.10, extended)

Opaque `--surface-content`, 1 px `--separator` bottom border, at most `--resultstrip-h` (3rem), `position: sticky; top: 0`, only at 37.5rem and below and only when the viewport is at least 30rem tall. Add `class="has-result-strip"` on `html` (the V3 token rule makes `--sticky-h` equal `--resultstrip-h`). **V3 shows it on all five stages** (V1 had it on steps 3 to 5), because the stage row no longer sticks and sliders may sit below the rectangle:

| Stage | Strip content |
|---|---|
| 1, 3 | 2rem mini swatch and "BGR (b, g, r)" or "H 60 S 255 V 192" in `--font-numeric`, `--text-label`, `--text-primary` |
| 2 | Mini swatch and "H 0 · S 127 · V 255" |
| 4 | 2rem mini tile and "255 · Matches rule" or "0 · Does not match rule", icon, 600 |
| 5 | "18.8 % selected" and a thin 0.375rem bar (V1 7.8 fill and track) |

`aria-hidden="true"` (the numbers are already in live regions). No motion. ⚠️ Showing it on stages 1 and 2 is an extension of V1; Wren to approve.

## V3.12 Responsive breakpoints (literal rem values in media queries)

| Name | Range | Header | Stage row | Cards (1 to 3) | Stage 4 | Stage 5 |
|---|---|---|---|---|---|---|
| Desktop | 64rem and up | one row | one row | 2 columns | 3 columns | 3 images in a row, panel in 3 columns |
| Tablet | 37.5 to 64rem | one row | two rows | 2 columns | 2 columns, mask spans both | 3 images in a row, panel: sliders side by side, results below |
| Narrow | up to 37.5rem | two rows | numbers only, Back and Next on row 2 | 1 column | 1 column | images stacked, panel 1 column |
| Short | under 46rem tall, 64rem wide | 56 px | tighter | same | same | compact budget (V3.9) |

Breakpoints are in `rem`, so 200 % zoom at 1366 px (about 683 px) behaves as tablet, and 400 % behaves as narrow. Verify no horizontal scroll at 320 px.

## V3.13 Buttons in V3 (overrides V1 8.1 radii and colors)

| Variant | Spec |
|---|---|
| Primary | Fill `--brand`, text `--on-brand`, 600, radius `--radius-btn`, 44 px, padding `0 var(--space-5)`. Hover `--brand-hover`. Disabled: `--disabled-bg` with `--text-secondary`. One per screen: Next (1 to 4), Save experiment (5) |
| Secondary | Fill `--surface-content`, 1.5 px `--swatch-border`, text `--text-primary`, 600, radius `--radius-btn`, 44 px. Hover fill `--surface-page`. Used for Back, picture buttons, Reset, Show all three sliders |
| Destructive and dialog | Unchanged (V1 8.1, 9.1), but radius `--radius-btn`. The red confirm stays inside the dialog |
| Links | Unchanged (V1 8.2): `--accent`, underlined |

## V3.14 Dark, forced-colors, reduced motion and transparency

| Mode | Behavior |
|---|---|
| Dark | `--brand` becomes #4cc27f with `--on-brand` black; tint #16251c; card border #3a3a3c. The logo switches itself (inside the SVG, `prefers-color-scheme`): brighter cells, mask black becomes pure black with a light outline so it reads on the black page, ink becomes #f5f5f7 |
| Forced colors | Header, cards, buttons, TRY IT and disclosures use system colors (`.card` and `.try-it` borders become `CanvasText`). Current stage button: the system draws `ButtonText` on `ButtonFace`, so the **bold weight and the trailing check or the `aria-current` outline (add `outline: 2px solid` in forced colors on the current button)** carry the state. Swatch, mask rectangle, canvases, checkerboard, the mini swatch and the logo pixel cells keep their real colors (`forced-color-adjust: none`). The logo mask, arrows and eye use `CanvasText` and `Canvas` |
| Reduced motion | All durations 0. The only motion in V3 is the 150 ms fill change on buttons; nothing else animates. The mask flips instantly in all modes |
| Reduced transparency, no `backdrop-filter` | Only the toast is glass, so only the toast falls back to `--glass-fallback` |
| Increased contrast | V1 overrides apply (`--swatch-border` stronger). Cards add no new requirement |
| No JavaScript | Not supported (the lab needs it); the header and static pages still render |

## V3.15 Assets

| File | Use | Notes |
|---|---|---|
| `assets/logo-v3.svg` | Header, `alt=""`, `height: var(--logo-h)` | 176 x 48 viewBox. Nine pixel cells (5 green, 2 yellow, 2 red), `>`, a 3 x 3 mask (white exactly where the pixel is green), `>`, an eye with a green pupil. No text. `role="img"` and `<title>` inside. Crisp at 48 px (11-unit cells at half-unit offsets). Dark and forced-color rules are inside the SVG. ⚠️ Browsers honor `prefers-color-scheme` and `forced-colors` inside an SVG loaded by `<img>`; verify (Quinn, screenshots in dark and forced colors) |
| `assets/logo-v3-favicon.svg` | `<link rel="icon">` | 32 x 32 dark tile, pixel grid only |
| `assets/pipeline.svg`, `pipeline-stacked.svg` | How It Works | Original image, Convert to HSV, Apply your rule, Binary mask, Isolate and count. Labels only, no captions |
| `assets/architecture.svg` | How It Works | Netlify static hosting, Your browser (Page, Web Worker with OpenCV.js and WebAssembly, IndexedDB). No arrow captions |
| `assets/color-models.svg` | How It Works | Pure red, Dark red, Pink, Brick red with BGR and HSV and a frame around the Hue column |

**Provenance.** ⚠️ The V2 SVG sources could not be read in this session (no shell, so no `git show education-v2:...`). The pipeline, architecture and color-models files are **re-authored from the spec's labels** in the V1 token palette, not byte copies of V2. If Maya wants V2's exact art, copy them over these paths; the CSS variable names and labels are the contract. Numbers in `color-models.svg`: pure red, dark red and pink are 🔎 from the run in `knowledge/test-results.md` (0,0,255 gives 0,255,255; 0,0,128 gives 0,255,128; 128,128,255 gives 0,127,255). Brick red (64,64,192 gives 0,170,192) is 🧮 (V 192, S = 128 x 255 / 192 = 170 exactly, H 0 because B = G); ⚠️ Iris confirms on the engine.

## V3.16 Contrast pairs added by V3 (for Quinn)

All are hand-computed with the WCAG formula (🧮, ⚠️ to be measured by `tests/contrast.test.mjs`). "Need" is 4.5 for text, 3 for graphics.

| Foreground | Background | Light | Dark | Need |
|---|---|---|---|---|
| `--on-brand` | `--brand` (Next, Save, current stage) | 6.48 | 9.33 | 4.5 |
| `--on-brand` | `--brand-hover` | 8.81 | 11.9 | 4.5 |
| `--brand` | `--surface-content` (check icon, done border) | 6.48 | 7.57 | 3 |
| `--brand` | `--surface-page` (nav underline) | 5.8 | 9.33 | 3 |
| `--brand` | `--brand-tint` ("TRY IT" label, 4.5 as text) | 5.76 | 7.1 | 4.5 |
| `--text-primary` | `--brand-tint` | 14.99 | 14.7 | 4.5 |
| `--text-secondary` | `--brand-tint` (disclosure summary, second line) | 6.70 | 7.2 | 4.5 |
| `--accent` | `--brand-tint` (focus ring on a summary) | 4.95 | 6.1 | 3 |
| `--chan-b`, `--chan-g`, `--chan-r` | `--surface-content` (slider fill and thumb) | 4.16, 3.44, 4.30 | 6.2, 7.7, 6.0 | 3 |
| `--chan-g` | `--surface-page` | 3.08 (tightest, on a card in practice) | n/a | 3 |
| `--card-border` | `--surface-page` | decorative, about 1.3 | decorative | none |
| `--swatch-border` | white mask rectangle, black mask rectangle | 3.26, 6.44 (existing) | same | 3 |
| `--success`, `--fail` | `--surface-content` (stage 4 result line text) | 6.55, 6.54 (existing) | 9.05, 7.45 (existing) | 4.5 |

Existing pairs reused without change: text on page and content, accent on page (4.99, the tightest text pair), swatch border on content, disabled text.

## V3.17 Build checklist for Leo and review checklist for me

1. `html class="v3"`, tokens copied, header not sticky and not glass; only the toast uses `.glass`.
2. Stage heading is the only `h1` on a lab page; the app name is a link, not a heading.
3. Five stage buttons are enabled at all times, with number, name, and a check when done. Back and Next sit in a fixed 15.5rem slot.
4. TRY IT is one box per stage; disclosures use `<details>`, open inline, do not scroll or take focus.
5. Stage 2 HSV numbers are 2rem, plain text, not fields; no "changed" tag.
6. Stage 4: swatch and mask rectangle are the same size; mask has a 3 px border; flips instantly; range indicator is `aria-hidden`, no thumb, no pointer events.
7. Stage 5: three equal images, compact rule panel directly below, coverage number 2rem, Save is the brand button; at 1366 x 768 nothing needs scrolling (V3.9), and opening S / V never auto-scrolls.
8. At 320 px: no horizontal scroll, stage buttons are number-only, result strip visible, 44 px targets.
9. Dark and forced-colors screenshots for the header and logo.

## V3.18 Amendments after the build review

Source: `docs/reviews/sable-on-v3-build.md` (🔎 screenshots of build `52a8a08`). These override V3.8, V3.9 and V3.4 where they differ.

| Topic | Amendment |
|---|---|
| Compact hue rows | At 64rem+ wide and 56rem tall or less (stages 4 and 5), a hue row is one line: label (4.75rem), slider, number field. The degree unit and the 0/179 ends are hidden in this mode only. A real row is 44 px (field height), not 66 px. Rows keep a 4 px gap so field borders never touch |
| Stage 5 image budget | `--img-h: clamp(9rem, 100dvh - 34rem, 24rem)` in compact mode. The real rule panel is about 200 px, not the 142 px in V3.9. At 1366 x 768 the images, both hue sliders, the percentage and Save are in the first view. Reset rule and the S/V disclosure may sit just below the fold. That is accepted |
| Lead | `max-width: 56rem` (was 48rem), so one-sentence leads of about 100 characters stay on one line |
| Sentences vs numbers | Monospace is for numbers that change (slider fields, `BGR = (...)`, HSV rows, 255 or 0, coverage count). Sentences, rule text, the fixed-pixel line and range captions use `--font-text` with `font-variant-numeric: tabular-nums`. The `%` sign next to the coverage number is set in `--font-text` at 0.75em with no space character |
| Range indicator | Sits in its own read-out zone: 12 px margin, 12 px padding and a 1 px `--separator` rule above it. The frame is 1.5 px. It is not aligned to the slider tracks (lined-up edges would look like a third control) |
| Result save name | The default name is the picture name only, so it fits the 157 px field |

---

# Part B: V1 visual system (foundation)

Owner: Sable (`ui-designer-apple-liquid-glass`). Implementer: Leo (`frontend-engineer`). Readability review: Wren (`docs/reviews/wren-on-sable-visual.md`, resolved in section 15). Token file: [`tokens.css`](tokens.css) (copy to `site/css/tokens.css` unchanged).

Evidence labels: ✅ verified (docs), 🔎 verified (run), 🧮 derived by hand, ⚠️ assumption. Sources: Apple HIG *Materials*, *Color*, *Accessibility*, *Layout* (via `knowledge/ui-designer-apple-liquid-glass/docs/`), WCAG 2.2 SC 1.4.1, 1.4.3, 1.4.11. This is a website inspired by the HIG. No Apple logos, trademarks, SF font files or SF Symbols are used.

**Strings.** Every user-visible string comes from [`copy.md`](copy.md), by key. Any string written inside this spec (such as "Use 0 to 179." or "Selected pixels") is a placeholder for layout only, and `copy.md` wins (en dashes such as `0–255`, "picture" not "photo") (V-25).

## 1. Principles

1. **Glass for controls, honesty for content.** Liquid Glass is "a distinct functional layer for controls and navigation" and must not be used "in the content layer" (✅ HIG Materials). Here that means two kinds of element only: the sticky header (nav plus step bar) and the toast. At most two glass elements are on screen at once (V-26).
2. **Glass never changes a color the student judges.** Swatches, the photo, the mask, the isolated image and the 255/0 tiles sit on opaque neutral surfaces. They never get `opacity`, `filter`, `backdrop-filter`, a tint or a gradient overlay. While a result updates, never dim an image.
3. **Readability first.** 16 px body. **14 px (`--text-caption`) is the minimum for any text that carries a unit or a range** (slider ends, "= 30°", tile labels). 13 px (`--text-fine`) is allowed only for URLs and counts (V-24). No light weights. 4.5:1 for text and 3:1 for UI boundaries, in both themes.
4. **Color is never the only signal.** Every status has an icon and a word. Every color has numbers. The accent is for interactive things only, so it is never a data color (the coverage bar is neutral, V-18).
5. **Quiet motion.** 150 to 240 ms, one-off, no looping or blinking. Everything works with motion off.
6. **One new idea per step shows up visually too.** Later controls are not rendered (`hidden`), not greyed out. **One step is rendered at a time**; the stepper is the way back (V-01).
7. **One primary button per screen.** Steps 1 to 4: Next. Step 5: Save. Everything else is secondary (V-17).

### Layer map

| Layer | Examples | Surface | Glass |
|---|---|---|---|
| Page | Page background | `--surface-page` | no |
| Content | Cards, swatches, image panels, readouts, meter, saved list, **dialog sheet**, **live result strip**, step-done strip | `--surface-content` (opaque) | **never** |
| Control (floating) | Sticky header and step bar, toast | `.glass` | yes |

The live result strip (section 7.10) is sticky but is content: opaque, never glass.

Consequences for the sticky header: swatches and images never rest beneath it. Set `scroll-padding-top` to `--sticky-h + --space-4` (already in `tokens.css`), so focus and anchor jumps land below it. Content scrolling under the glass is only a transition.

## 2. Tokens (summary)

All values live in [`tokens.css`](tokens.css). This table is the reading guide. Components must use tokens, never raw values.

| Group | Tokens |
|---|---|
| Text | `--text-primary`, `--text-secondary` |
| Interactive | `--accent`, `--accent-hover`, `--on-accent`, `--focus-ring` (3 px, offset 2 px) |
| Surfaces | `--surface-page`, `--surface-content`, `--swatch-border`, `--separator` (decorative only), `--track`, `--disabled-bg`, `--meter-fill` (new, neutral) |
| Status | `--success`, `--fail`, `--fail-hover`, `--on-fail`, `--warning` |
| Glass | `--glass-tint` (85 %), `--glass-fallback`, `--glass-border`, `--glass-blur` (20 px), `--glass-saturate` (1.6), `--glass-shadow` |
| Fixed neutrals | `--mask-white`, `--mask-black`, `--checker-a`, `--checker-b`, `--checker-size` (16 px) |
| Shape | radii `--radius-xs` 6, `-field` 10, `-swatch` 12, `-panel` 16, `-sheet` 20, `-control` 22, `-pill`; borders `--border-hair` 1, `-field` 1.5, `-swatch` 2, `-tile` 3 |
| Spacing | `--space-1` 0.25rem, `-2` 0.5, `-3` 0.75, `-4` 1, `-5` 1.25, `-6` 1.5, `-8` 2, `-10` 2.5, `-12` 3, `-16` 4; `--target-min` 2.75rem |
| Layout (new ones marked) | `--header-h` 3.5rem, `--stepbar-h` 3.5rem (4.25rem narrow), `--sticky-h` (new), `--resultstrip-h` 3rem (new), `--toast-clearance` 5rem (new), `--tile-active` 5rem and `--tile-idle` 3.5rem (new, 4rem and 3rem narrow), `--updating-slot-w` 7rem (new) |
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
| Label | `--text-label` | 0.875 rem | `--lh-snug` | 500 | Field labels, nav, chips, tags, step labels |
| Caption | `--text-caption` | **0.875 rem (was 0.8125)** | 1.4 | 400 | Slider min and max ends, units and ranges ("0–179 · = 30°"), tile labels |
| Fine | `--text-fine` (new) | 0.8125 rem | 1.4 | 400 | **URLs and counts only.** Smallest text allowed |
| Readout XL | `--text-readout-xl` | 2 rem | `--lh-tight` | 600 | % selected, mask outcome |
| Readout L | `--text-readout-l` | 1.5 rem | `--lh-tight` | 600 | B G R and H S V values in readouts |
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

**Lab, step content. One step is rendered at a time; the stepper is the way back. Earlier steps are never shown as collapsed summaries** (V-01). Every step ends with the step footer (section 7.11).

| Width | Step 1 | Step 2 | Step 3 | Step 4 | Step 5 |
|---|---|---|---|---|---|
| Desktop | Left 5 columns: explanation, three slider pairs, readout lines. Right 7 columns: swatch | One swatch (7 columns, centered above), then two panels side by side below, BGR left, HSV right, 6 columns each (section 7.2b) | Left 5 columns: slider pairs added one at a time. Right 7 columns: swatch and the read-only BGR line | Three panels in a row, `1fr 1.4fr 1fr`, with connector arrows | See the step 5 table below |
| Tablet | One column. Swatch above controls | One swatch, panels stacked | One column. Swatch above | Panels stacked, connectors turn down | Rule card, meter, then images in `repeat(auto-fit, minmax(16rem, 1fr))` |
| Narrow | Swatch, then controls. No result strip (step 1 needs none) | Swatch, BGR panel, HSV panel | Swatch, rows. **Live result strip** (7.10) | Panels stacked, down connectors. **Live result strip** | Stack as in the table below. **Live result strip** |

**Step 5, desktop and tablet order (V-19, ⚠️ requested change to Wren's order, see section 14).** Row 0: Choose a picture row. Row 1: rule card (three range groups in three columns on desktop). Row 2: **compact coverage meter** (label, percentage, bar and count in one row, about 5rem tall). Row 3: three image panels, 4 columns each. Row 4: Save group. Row 5: Saved experiments list. 🧮 at 1366 × 768: sticky 7rem (112 px) + heading and lead about 96 px + choose row 64 px + rule card about 240 px = 512 px, so the compact meter (about 80 px) ends near 620 px, inside the roughly 650 px visible. With the meter after the images (Wren's order), it would start near 900 px and sit below the fold. ⚠️ Quinn verifies at 1366 × 768 after the build. **Fallback if Wren declines:** keep her order and show the live result strip on every width in step 5.

**Step 5, narrow order:** Choose a picture row, rule groups, Original, Mask, Isolated, meter, Save group, list. Buttons are full width. The live result strip (% selected plus a thin bar) sits under the step bar, so the effect of a drag is always visible.

**Sticky offsets.** `--sticky-h` is defined in `tokens.css`:
- Desktop: `--header-h` + `--stepbar-h` = 7rem.
- Narrow: the header scrolls away (static). Only the step bar is sticky: `--stepbar-h` = **4.25rem** (V-03). With the result strip (steps 3 to 5, viewport at least 30rem tall) it is `--stepbar-h` + `--resultstrip-h` = 7.25rem. Put `class="has-result-strip"` on `html` for those steps.
- Pages without a step bar: `class="no-stepbar"` on `html`. Desktop 3.5rem, narrow 0.
- `html { scroll-padding-top: calc(var(--sticky-h) + var(--space-4)); }` is in `tokens.css`.
- 🧮 Why 4.25rem: marker hit area 2.75rem + one text line about 1.15rem (14 px × 1.3 = 18 px) = 3.9rem, plus 0.35rem of padding.

## 4. Shared parts

### Icons
Own inline SVG, 24 × 24 viewBox, 2 px round stroke, `currentColor`, rendered at 1.25 rem (20 px). They are always `aria-hidden="true"` next to visible text. Needed glyphs: check in circle (success, done), x in circle (fail), info "i" in circle, warning triangle, lock, external-link arrow, arrow right, arrow down, **chevron down** (disclosures, V-08), **delta triangle** (the "changed" tag, V-15), trash, upload, image. Do not copy SF Symbols or any trademarked artwork; draw simple geometric shapes.

### Status pattern (never color alone)
| Status | Icon | Word (always visible) | Icon color token | Text color token |
|---|---|---|---|---|
| Success, pass, selected | check in circle | "Saved", "Pass", "Selected" | `--success` | `--text-primary` |
| Fail, not selected, error | x in circle | "Fail", "Not selected", or the error title | `--fail` | `--text-primary` |
| Warning | triangle | Wren's word | `--warning` | `--text-primary` |
| Info, loading | info circle | Wren's copy | `--accent` | `--text-primary` |

The "word" is visible text beside the icon. For error strips, **the strip's visible title** (for example `engine.error.title`) is the word. It does not have to be the literal word "Error" (V-28).

Success and fail icons differ by **shape** (check vs x) and by **word**, so a red-green color-blind student loses nothing.

### Focus
`:focus-visible` shows `outline: 3px solid var(--focus-ring); outline-offset: 2px`. It works on page, content and glass backgrounds (section 11). Never `outline: none` without this replacement. Sliders show it on the thumb **and** the track wrapper.

### Chip, tag
**Letter chip** (B, G, R, H, S, V): 1.75 rem circle, background `--surface-page`, text `--text-primary`, `--text-label` 600, no color coding. **Result chip** (Pass or Fail): height 1.75rem, padding `0 var(--space-3)`, radius `--radius-pill`, `--text-label` 600, background `--surface-content`, 2 px border in the status color, icon in the status color, text `--text-primary`.

**Tag** (section 7.12) is a small text label that says a state: "New", "changed", "Just saved", "Updating…". Radius `--radius-xs` (not a pill), so it never looks like a button or a result chip.

## 5. App header and navigation

One glass element on desktop (`.site-header.glass`, `position: sticky; top: 0`) that also contains the step bar (lab page only). Radius 0 for the full-width bar, with a 1 px `--glass-border` on the bottom edge only.

| Part | Spec |
|---|---|
| Height | `--header-h` 3.5 rem. Inner row `max-width: var(--content-max)`, `padding-inline: var(--gutter)`, flex, space-between |
| Brand | Text from `app.title`, `--text-headline`, 700, `--text-primary`, link to `index.html`. Optional mark: a 1.25 rem 2 × 2 grid of squares in `--text-primary` and `--text-secondary` (neutral, not a color sample) |
| Nav | `<nav aria-label>` (`nav.aria`) with three links: **Lab · How It Works · Resources**. Each link has `min-height: var(--target-min)`, padding `0 var(--space-3)`, `--text-label`, weight 500, `--text-primary`, no underline at rest, radius `--radius-pill`. Gap `--space-1`. **`flex-wrap: wrap` is allowed as a safety** (V-27) |
| Current page | `aria-current="page"`, weight 600, a 2 px underline in `--accent` placed 4 px under the text. Never accent-colored text on glass (fails, section 11) |
| Hover | Underline in `--text-primary`, 150 ms |
| Focus | Standard ring |
| Narrow (≤ 600 px) | Header is static (not sticky, no glass needed, solid `--surface-page`). Brand on row 1; the nav links on row 2 with `justify-content: space-between` and `flex-wrap: wrap`. All three stay visible, no hamburger. 🧮 Three links at about 90 px each fit 288 px only just at 320 px CSS width (200 % zoom of a 640 px window), so wrapping is the safety. ⚠️ Quinn tests at 320 px |
| Reduced transparency or no `backdrop-filter` | `.glass` becomes solid `--glass-fallback` (already in `tokens.css`) |

## 6. Step navigation and progress (5 steps)

Lives in the sticky header's second row (desktop), or is the only sticky glass element on narrow screens. Markup: `<ol>` of five items, each a `<button>`. Locked items are `aria-disabled="true"` buttons that stay in the Tab order (Wren's flow). Wren owns step names and copy (`stepper.*`).

**Four states** (V-02). States differ by **shape** (check, number, lock icon), **border style** (solid or dashed), **fill** and **weight**, never by color alone.

| State | Marker (1.75 rem circle, `--text-label`, 600) | Label | Connector to next |
|---|---|---|---|
| **Done** | Fill `--surface-content`, 2 px solid border `--text-primary`, **check icon** in `--text-primary` | `--text-primary`, weight 500 | 2 px solid `--text-primary` |
| **Current** | Fill `--text-primary`, **number** in `--surface-content` (inverse) | `--text-primary`, weight 700, 2 px underline in `--accent` | 2 px dashed `--text-secondary` |
| **Available** (unlocked, not yet visited) | Fill `--surface-content`, 2 px **solid** border `--text-primary`, **number** in `--text-primary`. No lock icon | `--text-primary`, weight 500 | 2 px dashed `--text-secondary` |
| **Locked** | Fill transparent, 2 px **dashed** border `--text-secondary`, **lock icon** in `--text-secondary` | `--text-secondary`, weight 400 | 2 px dashed `--text-secondary` |

- **Current and done at once** (the student revisited a finished step, or finished the one they are on): **current wins**. The marker stays the inverse number. A small check icon (1 rem, `--text-primary`) is added after the label. The accessible name says both. ⚠️ Needs a string from Wren, for example `stepper.currentDone.aria` ("Step {n}: {title}, current, done").
- Done vs available: both have a solid border. They differ by glyph (check vs number), which is shape, not color.
- Connectors are decorative (2 px, `aria-hidden`).
- Hit area: marker plus label, `min-height: var(--target-min)`.
- Desktop: five items in a row, equal width, label on one or two lines beside the marker (`--text-label`).
- Narrow: markers only, in a row with connectors, and under it one text line from `stepper.narrow` ("Step 3 of 5: …") in `--text-label`, `--text-primary`. Total height `--stepbar-h` = 4.25rem (V-03).
- Change of current step: the new marker's fill transitions in `--duration-fast`. No pulse or looping highlight. Focus moves to the new step heading (Wren, Leo).
- `aria-current="step"` on the current button.

## 7. Content components

### 7.1 Color swatch
- Opaque, exact color via inline `style="background: rgb(r g b)"` (RGBA to CSS, no conversion). `class="swatch"`.
- Border `--border-swatch` solid `--swatch-border`; radius `--radius-swatch`. Border contrast vs the content surface 3.26:1 light and 5.22:1 dark (🔎).
- Size: desktop `height: 9rem; min-width: 12rem`; narrow `height: 6rem; width: 100%`.
- Sits **only** on `--surface-content` (inside a `.content-panel`, padding `--space-4`), never directly on the page surface (the border is 2.92:1 against `#f2f2f7` in light mode, below 3:1, the documented exception in 11.2).
- Nothing overlays the swatch. Its numbers sit **below** it, never on it.
- `role="img"`, `aria-label` from `a11y.swatch`.
- No other swatches in the lesson views: **channel-only swatches are dropped** (V-13). The numbers carry the channel values. The only extra swatch is the 2rem mini swatch in the narrow result strip (7.10).

### 7.2 Channel value readouts (read-only, steps 2 and 4 only)
**Readouts exist only in step 2 (the HSV panel) and step 4 (the Pixel data panel).** Step 1 and step 3 use slider pairs (7.3), not readouts (V-15). A readout is a row on `--surface-content`:

```
[ H ]  15  [changed]          ← letter chip, value, optional tag slot (step 2)
       0–179 · = 30°          ← caption, text-secondary
```

| Part | Spec |
|---|---|
| Letter chip | As section 4 |
| Value | `--font-numeric`, `--text-readout-l`, 600, tabular, `--text-primary`. Right-aligned in a fixed `min-width: 4ch` slot so digits don't shift |
| Unit or range caption | `--text-caption` (14 px), `--text-secondary`. B, G, R: `0–255`. H: `0–179 · = 30°`. S and V: `0–255 · = 100 %`. Written exactly as `copy.md` (`step2.h.value` and so on) |
| Human unit | Degrees for H (value × 2), percent for S and V (value ÷ 255, rounded) |
| Tag slot | A fixed `min-width: 6rem` slot beside the value, empty or holding the "changed" tag, so a tag appearing never shifts the row |
| Layout | Desktop: 3-row list. Narrow: 3-row list. Row gap `--space-3` |
| While the engine loads | The value shows the placeholder "…" (`aria-busy="true"` on the row). The slot keeps its width |

### 7.2b Step 2 layout and the "changed" tag (V-15)
- **One swatch** above two panels (section 7.1). Two `.content-panel`s below it, side by side on desktop (6 columns each), stacked on tablet and narrow.
- **BGR panel** (`step2.bgr.title`): the three B, G, R slider pairs (7.3). No new control (they are the step 1 controls).
- **HSV panel** (`step2.hsv.title`): three read-only readouts (7.2).
- **"changed" tag** (`step2.changed`): a small text tag (7.12) with a **delta triangle icon** and the word. It appears beside each HSV value that changed in the most recent color move, and **stays until the next move** (when it is recomputed). No animation, no flash, nothing moves, so it is the same under reduced motion. Never color alone: the icon and the word are the signal.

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
| Index caption (step 1 only) | After the label: `[0]`, `[1]`, `[2]` for B, G, R in `--font-numeric`, `--text-callout`, `--text-secondary`. This is the array-order lesson, shown once (V-12) |
| Number field | `<input type="number" inputmode="numeric">`, width 5rem, `min-height: var(--target-min)`, `--font-numeric`, `--text-readout-m`, tabular, centered, background `--surface-content`, border `--border-field` solid `--swatch-border`, radius `--radius-field`, padding `0 var(--space-2)`. Hide the browser spin buttons (the arrow keys already step the value) |
| Human unit | `--text-callout`, `--text-secondary`, right of the field: "= 240°" or "= 47 %" |
| Slider | Native `<input type="range">`, `appearance: none`, hit area `min-height: var(--target-min)`. Track: 0.5 rem high, pill, 1 px `--swatch-border` border, background `--track` (plain) or the **legend gradient** (below). Thumb: 1.75 rem circle, background `--surface-content`, 2 px border `--text-primary`, no shadow |
| Min and max ends | `--text-caption` (14 px), `--text-secondary`, under the track (leading side min, trailing side max, per HIG *Sliders* ✅) |
| Hover thumb | Border width 3 px |
| Focus | Standard ring on the thumb (`::-webkit-slider-thumb`, `::-moz-range-thumb`) |
| Out of range typed value | Field border becomes `--fail`, a message line below with the x icon and the word, from `field.invalid`. The value clamps on blur. The field points to the message with `aria-describedby` |
| **While the engine loads** | **Enabled and normal** (V-04). Sliders and fields work. Only engine-dependent values wait, and they show "…". Requests are queued by the client |
| **Disabled** | **Only** for (a) engine failure after the retry has failed, for engine-dependent controls, and (b) no picture loaded, for step 5 controls that are not rendered anyway. Field and thumb `--disabled-bg` fill, text `--text-secondary` (6.00:1 on `--disabled-bg`, 🔎), dashed field border, no `opacity`, and a visible text reason beside it |

**Legend gradients** (opaque, on a content surface, a legend and not a judged color). **Where they are used** (V-14):

| Step | H track | S track | V track |
|---|---|---|---|
| 3 (HSV sliders) | `--hue-gradient` | From the color at S = 0 to S = 255 at the **current H and V** | From black to the color at V = 255 at the **current H and S** |
| 4 and 5 (rule) | `--hue-gradient` (exact, never changes) | Neutral `--track` | Neutral `--track` |

In steps 4 and 5 the S and V tracks do not recolor while the student drags H or V, so no moving color competes with the photo and the mask. Steps 1 and 2 use plain `--track` (the BGR sliders are not tinted by their channel).

- H track: `--hue-gradient` (exact for OpenCV H, see `tokens.css`).
- Leo builds step 3's S and V gradients with the HSV to HSL formula: `l = v·(1 − s/2)`, `s_l = (l = 0 or l = 1) ? 0 : (v − l) / min(l, 1 − l)` with `s, v` in 0 to 1 and `h` in degrees = H × 2. Plain arithmetic, no `cv.*` on the main thread. Set them as `--track-from` and `--track-to` custom properties on the slider. ⚠️ Visual match to the OpenCV result is approximate at the third decimal; the numbers next to the slider are the truth.

### 7.3b Step 3 one-at-a-time reveal (V-06)
- The Hue row is shown first. The Saturation row is **added below** the existing rows after Hue has been moved. The Value row is added below after Saturation has been moved.
- **No entrance animation, and nothing above the new row shifts.** Focus does not move (a polite announcement does, `step3.reveal.s`, `step3.reveal.v`).
- Until a new row is moved for the first time, its label has the **"New" tag** (`step3.new`, section 7.12) beside it.
- Under the previous row, a quiet **hint line** (`step3.hint.s` under Hue, `step3.hint.v` under Saturation): info icon plus text, `--text-callout`, `--text-secondary`. It is shown until that row is moved, then replaced by the new row.
- The cue is a text tag and text hint, never color. The new row appears off-screen on a narrow phone, so the hint and the live result strip (7.10) keep the student oriented.
- Step 3 also has the read-only line `step3.bgr` ("Same color in BGR: …"), plain text in `--font-numeric`, `--text-readout-m`, `--text-primary`. It is not a readout component.

### 7.4 Range control (min and max, steps 4 and 5)
One group per channel, `role="group"` with `aria-labelledby`:
1. **Header row**: channel name and the live range text, `--text-label` 600, `--font-numeric` for the numbers.
2. **Range strip** (`aria-hidden`, 0.75 rem tall, H: `--hue-gradient`, S and V: `--track`, 1 px `--swatch-border`): the outside of the selected span is covered with `--range-dim`. The selected span is bracketed by two 2 px ticks in `--text-primary`.
3. Two **slider + number pairs** (section 7.3): **Min** then **Max**. They are stacked by default. When the group is at least **36rem** wide (step 5 rule groups on tablet; 🧮 two pairs of 17rem plus a 1.5rem gap) they sit **side by side** (V-09). The step 4 middle column (about 27rem) stacks them.
4. **Hue wrap** (min H > max H): the strip shows **two** bright segments (0 to max and min to 179), and a note under the group with the info icon, from `rule.wrapOn`. The wrap is signalled by the note and the two segments, not by color.
5. S and V with min > max: selects nothing. Warning pattern: triangle plus `rule.minAboveMax`.
6. **No Pass or Fail chips inside the Rule panel** (V-07). Rule and result stay separate.

### 7.4b Disclosure: "Also limit saturation and value" (V-08)
Used in step 4's Rule panel (S and V are closed at first). In step 5 S and V are always visible, so no disclosure.

| Part | Spec |
|---|---|
| Element | Native `<button type="button">` with `aria-expanded` and `aria-controls` (the S and V groups) |
| Box | Full width of the panel, `min-height: var(--target-min)`, padding `0 var(--space-4)`, background `--surface-content`, 1.5 px solid `--swatch-border` border, radius `--radius-field` |
| Label | `step4.rule.more`, `--text-label`, 600, `--text-primary`, leading side |
| Chevron | **Chevron-down icon** (section 4), trailing side, `currentColor`. It **turns 180°** when expanded, transition `--duration-fast` (instant under reduced motion). The state is also in `aria-expanded`, so rotation is not the only cue |
| Collapsed summary | A second line inside the button, visible only when collapsed: `step4.rule.summary` ("Saturation 0–255, value 0–255"), `--font-numeric`, `--text-callout`, `--text-secondary`. **Hidden limits are never invisible** |
| Hover | Background `--surface-page` |
| Focus | Standard ring |
| Expanded | The S and V groups appear **below** the button. The summary line is removed (the values are on screen). Nothing above shifts |

### 7.5 Step 1 additions: BGR index captions and the RGBA line (V-12)
Step 1 shows each number **once**. There are **no channel bars** at all.
- The B, G, R **slider pairs** (7.3) are the BGR display, with the `[0] [1] [2]` index captions.
- The readout line `step1.readout` ("Pixel (B, G, R) = …") sits under the sliders in `--font-numeric`, `--text-readout-m`, `--text-primary`.
- Under it, **one read-only text line** `step1.rgba` ("Browser (R, G, B, A) = …") in `--font-numeric`, `--text-callout`, `--text-secondary`. It is output, not a control, and shows the array-order lesson in numbers.
- Both lines are in one `aria-live="polite"` region, throttled (Wren).

### 7.6 Step 4: three distinct panels (pixel data, rule, result)
Three `.content-panel`s with different **structure**, so they are not told apart by color alone. Each has a numbered badge (1, 2, 3, a letter-chip-style circle) and a title (`step4.panel.*`, no number in the string).

| Panel | Header | Content | Distinguishing structure |
|---|---|---|---|
| 1 Pixel data | Badge "1", `step4.panel.pixel` | The fixed swatch (7.1), the BGR and HSV readouts (7.2), `step4.pixel.note`. Read-only | Solid 1 px `--separator` border. No controls |
| 2 Rule | Badge "2", `step4.panel.rule` | Hue min and max (7.4) expanded. S and V behind the disclosure (7.4b). **No result chips** | **2 px solid `--accent` top border** (the panel you edit), plus the text `step4.panel.rule.note` ("You change this") in `--text-caption` |
| 3 Result | Badge "3", `step4.panel.result` | Three check lines, the two mask tiles, the outcome sentence | Border 1 px `--separator`. The active tile is enlarged |

**Connectors**: between panel 1 and 2 an arrow-right icon with `step4.connector.1` ("compared with"); between 2 and 3 an arrow with `step4.connector.2` ("gives"). Icons are `aria-hidden`; the order is in the DOM. Narrow: arrow-down, same captions.

**Check lines (Result panel, V-07).** Always **three lines** (H, S, V), even when S and V are collapsed in the Rule panel. Each line is a grid row: **result chip** (icon plus Pass or Fail, section 4) then the **full sentence** from `step4.check.pass`, `.fail`, `.passWrap`, `.failWrap` ("H: 15 is in 10–20. Pass."), `--font-numeric` for the numbers, `--text-callout`, `--text-primary`. Row gap `--space-2`. The sentence repeats the word, so the chip is a redundant cue.

**Result tiles** (both always visible so the student sees both outcomes; the active one is emphasized, V-11):

| Tile | Fill | Border | Label under the tile |
|---|---|---|---|
| 255 | `--mask-white` (#ffffff) | `--border-tile` solid `--swatch-border` | check icon, `255`, "Selected" |
| 0 | `--mask-black` (#000000) | `--border-tile` solid `--swatch-border` | x icon, `0`, "Not selected" |

- Tile class `mask-tile`, no overlay of any kind. The `255` and `0` numbers are **under** the tile, not on it. Radius `--radius-swatch`.
- **Size: the active tile is `--tile-active` (5rem; narrow 4rem), the idle tile is `--tile-idle` (3.5rem; narrow 3rem).** The two tiles sit in a **fixed-height row** (`height` = `--tile-active` + label height, `align-items: flex-end`), so nothing shifts when they swap. Size is the main cue.
- The active tile also keeps a 3 px `--text-primary` outline at offset 3 px, and its label is weight 700 (idle: no outline, weight 400). Active is also stated in text from `step4.result.sentence.selected` or `.not`. Size, outline and text mean color is not needed.
- Border contrast: 3.26:1 against the white tile, 6.44:1 against the black tile, 3.26:1 and 5.22:1 against the light and dark surfaces (🔎, section 11).
- Outcome line: `--font-numeric`, `--text-readout-xl`, from `step4.result.selected` ("255 · Selected") or `.notSelected`, then the one-line reason `step4.result.why.*` in `--text-callout`.
- Reduced motion: size and outline change instantly.

### 7.7 Image panels (original, mask, isolated)
`.content-panel`, padding `--space-4`, a title row (`--text-headline`, type icon, and a reserved slot for the Updating tag), then the image area, then a one-line caption (`--text-caption`, `--text-secondary`).

| Panel | Canvas background | Notes |
|---|---|---|
| Original | The photo itself, opaque | Canvas `border: var(--border-swatch) solid var(--swatch-border)`, radius `--radius-swatch` |
| Mask | Pure `--mask-white` for selected, `--mask-black` for not selected, painted into the canvas (binary, no gray) | Same border. The border is what separates black mask pixels from a dark-theme surface |
| Isolated | Transparent where unselected, over the **`.checkerboard`** (neutral grays `--checker-a` and `--checker-b`, 16 px squares, identical in both themes) | Same border. Do not use a tinted or themed background here, because it would change how isolated colors read |

Rules:
- Each canvas keeps the image's aspect ratio (`aspect-ratio: W / H; width: 100%; height: auto`), so there are no letterbox bars. Image panels never use `opacity`, `filter` or blend modes. Panels do not dim while processing.
- `forced-color-adjust: none` on canvases (class `media-canvas`).
- Canvas text alternative: `role="img"` with `aria-label` from `step5.alt.*`.
- Size: desktop 4 columns each (about 341 px at 1120 px wide). Narrow: full width each. Tapping an image to enlarge is not in scope.
- Processing: no overlay. The **Updating tag** (7.12) lives in the title row's reserved slot (`--updating-slot-w`, 7rem), so the title never shifts when it appears (V-05).
- Empty (no picture yet): only the Choose a picture panel (7.9) and the Saved list. The rule, meter, image panels and Save group are not rendered.

### 7.8 Coverage meter
Extends `knowledge/ui-designer-apple-liquid-glass/examples/03-coverage-meter-spec.md`, which was documentation only (UNTESTED).

```
┌ content panel ────────────────────────────────────────────┐
│ Selected                                         37.4 %    │
│ [██████████████████▏                              ]        │
│ Selected: 48,210 of 128,800 pixels                         │
└────────────────────────────────────────────────────────────┘
```

| Part | Token or value |
|---|---|
| Container | `.content-panel`, padding `--space-5`. Not glass |
| Label | `--text-label`, 600, `--text-secondary`. Text from `step5.stats.*` |
| Percentage | `--font-numeric`, `--text-readout-xl`, 600, tabular, `--text-primary`, one decimal, "37.4 %" (`step5.stats.pct`) |
| Count line | `--font-numeric`, `--text-readout-m`, `--text-primary`, from `step5.stats.count` (thousands separators via `toLocaleString`). Always visible (decision log 2026-12-09) |
| Bar | Height 0.75 rem pill, track `--track` with 1 px `--swatch-border` border, **fill `--meter-fill` (= `--text-secondary`, neutral)**, width = coverage % (V-18). The bar is data, so it is not in the interactive accent color. Fill vs track contrast 5.56:1 light and 4.82:1 dark (🔎, 11.2) |
| Layout, default | Percentage right-aligned on the label row. Narrow: the percentage drops under the label, still above the bar |
| Layout, **compact** (desktop and tablet, step 5, V-19) | One row, about 5rem tall: label and percentage on the leading side, the bar flexible in the middle (`min-width: 12rem`), the count line on the trailing side. Below 37.5rem it falls back to the default layout |
| Motion | Fill width `--duration-standard`, none under reduced motion |
| States | 0 %: empty bar, "0.0 %", count "0 of N pixels", plus `step5.zero`. 100 %: full bar, `step5.all`. Updating: keep the last numbers, show the Updating tag (do not dim, no opacity change) |
| Semantics | The bar is `aria-hidden`. The numbers are text inside one `aria-live="polite"` region, updated after the slider settles |

### 7.9 Choose a picture (step 5; V-16, V-17)
A **plain panel**: `.content-panel`, normal solid `--separator` border. **No dashed border, no drop target, no drag-over state** (drag and drop is a logged future idea, F4). All buttons are **secondary**: only Save is primary in step 5.

**Empty state** (no picture):
- Title `step5.source.title` (`--text-headline`), line `step5.empty` (`--text-callout`).
- A row of three secondary buttons: **Upload** (`step5.upload`, upload icon), **Sample 1**, **Sample 2** (`step5.sample.1`, `.2`). Samples carry a name, not just a thumbnail.
- Under them `step5.samplesNote` and `step5.privacy` (`--text-callout`, `--text-secondary`). Padding `--space-6`.

**Loaded state** (compact row, always available so the student can choose another picture):
- Heading `step5.source.another` (`--text-label`, 600), the **current picture's name** (`--text-callout`, `--text-secondary`, ellipsis allowed, full name in `title`), then the same three secondary buttons in a wrapping row. Padding `--space-4`.
- Narrow: buttons full width, stacked.
- Errors (wrong type, unreadable, too large): the error strip (section 9.4) directly under the panel, with the matching `upload.error.*` string.

### 7.10 Live result strip (narrow only, steps 3 to 5; V-10)
**Why:** on a phone the result sits below the slider being dragged. The 255-to-0 flip (step 4) and the % selected (step 5) must stay visible while dragging. 🧮 A 360 × 640 phone shows about 450 px under the step bar, and step 4's Result panel starts about 26rem down.

| Part | Spec |
|---|---|
| Where | Only at `max-width: 37.5rem`, steps 3, 4 and 5. `class="has-result-strip"` on `html` |
| Position | `position: sticky; top: var(--stepbar-h)`, directly under the step bar. **Not sticky (`position: static`) when the viewport is shorter than 30rem** (landscape phone, 200 % zoom), so it never eats the screen. `tokens.css` drops its height from `--sticky-h` there |
| Surface | **Opaque `--surface-content`**, not glass. 1 px `--separator` bottom border. Height at most `--resultstrip-h` (3rem) |
| Step 3 | 2rem `.mini-swatch` (exact color, 2 px `--swatch-border` border) and the three values "H 15 · S 255 · V 255" in `--font-numeric`, `--text-label`, `--text-primary` |
| Step 4 | 2rem `.mini-tile` (white or black, 2 px border) and "255 · Selected" or "0 · Not selected" (`step4.result.selected` and `.notSelected`) in `--font-numeric`, `--text-label`, 600, with the check or x icon |
| Step 5 | "{pct} % selected" (`step5.stats.pct`) in `--font-numeric`, `--text-label`, 600, and a thin 0.375rem bar (same fill and track as 7.8) |
| Semantics | `aria-hidden="true"`. It duplicates numbers that are already in a live region, so it must not announce twice |
| Motion | None. Values update with the data |
| Contrast | Only pairs already measured (text on `--surface-content`, swatch border on `--surface-content`, 11.1 and 11.2) |

### 7.11 Step footer and the step-done strip (V-23)
**Step footer** (end of every step, inside `main`):
- **Back** (secondary, leading, `step.back`) and **Next** (primary, trailing, `step.next` = "Next: {title}"). Next is the single primary in steps 1 to 4. Step 1 has no Back. Step 5 has no Next (Save is its primary).
- Next appears only when the step's "done when" is met. It appears at the bottom, so **nothing above it shifts**.
- Narrow: stacked, full width, **DOM order kept (Back, then Next)**, so focus order follows reading order. The "Continue" wording in older drafts is replaced by `step.next`.

**Step-done strip** (success pattern, inline, opaque):
- A `.content-panel`-like strip, `--space-3` padding, 1.5 px `--success` border, radius `--radius-field`. Check icon (`--success`), the label `step.done.label` ("Step done", `--text-label`, 600) and the `stepN.done` sentence (`--text-callout`, `--text-primary`).
- **Placement:** directly under the interactive area and above the step footer. It appears when the step becomes done, **with no auto-scroll and without shifting content above it**.
- It is not a live region (the polite announcement `a11y.nextReady` is the announcement). Without the strip, a sighted student would only see a marker change on the sticky bar, and Next may be below the fold.

### 7.12 Tags (V-05, V-06, V-15, V-22)
A tag is a short text label that states one state. `--text-label` 600, height 1.5rem, padding `0 var(--space-2)`, radius `--radius-xs`, background `--surface-content`, 1.5 px border, text `--text-primary`. The word is always visible, and an icon is added where noted.

| Tag | Text key | Icon | Border | Where | Lifetime |
|---|---|---|---|---|---|
| New | `step3.new` | none (the word is the cue) | `--text-primary` | Beside a newly revealed step 3 slider label | Until that slider is first moved |
| changed | `step2.changed` | delta triangle | `--text-primary` | Beside an HSV value that changed (step 2) | Until the next color move |
| Updating… | `status.processing` | info circle (`--accent`) | `--text-secondary` | Reserved slot (`--updating-slot-w`) in a panel title row | While a job is slow (over about 150 ms, ⚠️ untuned) |
| Just saved | `save.justSaved` | check circle (`--success`) | `--success` | On the newest list row | Until the list changes again or the page reloads |

No tag animates. Nothing moves when a tag appears or disappears, because each has a reserved slot or sits at the end of a line.

## 8. Controls

### 8.1 Buttons
All: `min-height: var(--target-min)`, padding `0 var(--space-5)`, radius `--radius-pill`, `--text-body`, weight 600, `font-family: var(--font-text)`, gap `--space-2` between icon and label. Transition `background-color var(--duration-fast) var(--ease-standard)`. Narrow: `width: 100%` when a button is the only action in its row. Pairs are listed in section 11.

| Variant | Rest | Hover or pressed | Disabled | Use |
|---|---|---|---|---|
| **Primary** | bg `--accent`, text `--on-accent`, no border | bg `--accent-hover` | bg `--disabled-bg`, text `--text-secondary`, no shadow | **One per screen**: Next (steps 1 to 4), Save (step 5) |
| **Secondary** | bg `--surface-content`, 1.5 px border `--accent`, text `--accent` | bg `--surface-page` | bg `--disabled-bg`, 1.5 px dashed `--swatch-border`, text `--text-secondary` | Back, Upload, samples, Restore, Cancel, Retry, Try again |
| **Destructive** | bg `--fail`, text `--on-fail`, trash icon | bg `--fail-hover` | as primary disabled | **Confirm Delete and Confirm Reset, inside the dialog only** (V-20) |
| **Destructive quiet** | bg `--surface-content`, 1.5 px border `--fail`, text `--fail` | bg `--surface-page` | as secondary disabled | "Delete" on a list row, "Reset app data…" |

- Icons accompany text, never replace it. Destructive buttons always carry the word ("Delete", "Reset data") and the trash icon.
- Primary buttons never appear on glass. Glass has only nav links, step buttons and the toast's Close button.
- Retry buttons in error strips are **secondary** (they do not count as the screen's primary).
- Focus: standard ring.

### 8.2 Links
Inline links: `--accent`, underlined always (2 px offset), `text-underline-offset: 0.2em`. Hover: `--accent-hover`. Allowed on `--surface-content` and `--surface-page` only. External links add the external icon and the words from `a11y.externalLink` (visually hidden is acceptable).

## 9. Feedback, dialog, lists, states

### 9.1 Confirmation dialog (V-20, orchestrator's ruling)
Native `<dialog>` with `showModal()`, `role="alertdialog"`, labelled by its title and described by its body. Used for **Delete one** and **Reset app data**.

| Part | Spec |
|---|---|
| Sheet | **Opaque** `--surface-content` (confirmed with Wren), radius `--radius-sheet`, `box-shadow: var(--shadow-sheet)`, padding `--space-6`, `max-width: 26rem`, width `calc(100% - 2 * var(--gutter))`, centered. Never glass |
| Backdrop | `::backdrop { background: var(--scrim); }`, no blur |
| Icon | Warning triangle in `--warning` (both actions are irreversible), `aria-hidden` |
| Title | `--text-title-2`, 600, from `dialog.delete.title` or `dialog.reset.title`. Not focusable |
| Body | `--text-body`, from `dialog.*.body*`. Names what is lost |
| Actions | Row, gap `--space-3`. **Cancel** (secondary) leading, then **Delete** or **Reset data** (**destructive: red, `--fail` fill, `--on-fail` text, trash icon**) trailing. Same for both dialogs. Narrow: stacked, Cancel first, destructive last, full width |
| **Initial focus** | **Cancel** (the least destructive action, WAI-ARIA alertdialog pattern). Set with `autofocus` on Cancel only. The confirm button never has `autofocus` |
| **Enter never destroys** | Initial focus is on Cancel, so Enter or Space there only closes the dialog. The confirm button is `type="button"` and acts only on a deliberate click or on Enter or Space **after Tab has focused it**. There is no `<form method="dialog">` with an implicit default submit button, and no `default` attribute or primary styling on the confirm button. Enter while the title or body has focus does nothing |
| Tab order | Cancel, then confirm. Focus is trapped inside (native modal) |
| Keyboard | Esc = Cancel. Click on the backdrop = Cancel. Focus returns to the control that opened it (or to the list heading if that item is gone) |
| Motion | Sheet fades and scales from 0.98 to 1 in `--duration-standard`. None under reduced motion |

⚠️ **Conflict to resolve with Wren:** her `ux-flow.md` §6 and `copy.md` §9 still say "initial focus on the dialog title, no default button". Under the orchestrator's ruling (initial focus on Cancel) her text needs updating. Everything else in her dialog behavior (Esc, backdrop click, red confirm, no Yes/No/OK, focus return) already matches. The "no default" intent (Return cannot confirm by reflex) is met, because the focused default is the safe action. Contrast pairs for the red confirm button are 🔎 in 11.1. ⚠️ Quinn runs a screen reader check on the initial focus.

### 9.2 Saved experiments list and the Save group (V-22)
**Save group** (step 5, after the images, only once a picture is loaded):
- Label `save.name.label` (`--text-label`, 600) and a **text field**: same box as the number field (7.3: `--border-field` `--swatch-border`, `--radius-field`, `min-height: var(--target-min)`, `--surface-content`) but `type="text"`, `maxlength="60"`, `font-family: var(--font-text)`, `--text-body`, left-aligned, width 100% up to 20rem, placeholder `save.name.placeholder` in `--text-secondary`.
- **Save experiment** button (**primary**, `save.button`) beside the field on desktop and tablet, below it full width on narrow.
- Under both, the note `save.where`, **always visible**, `--text-callout`, `--text-secondary`.
- While saving: the label stays, with `save.saving` in the status region. If storage is unavailable, `storage.unavailable` replaces the group.

**List.** `<ul>` of rows inside a `.content-panel`. Heading **`list.title`** ("Saved experiments", `--text-title-2`), then the list. Rows are separated by a 1 px `--separator` line (decorative). The note that experiments are stored only in this browser lives in `save.where`.

Row (grid, desktop: `1fr auto`; narrow: stacked):
- Line 1: **name** (`--text-headline`, 600, `--text-primary`), and on the newest row after a save the **Just saved tag** (7.12).
- Line 2: date (`--text-callout`, `--text-secondary`, from `Intl.DateTimeFormat`) and the coverage text, `list.item.meta` ("{date} · {pct} %") and `list.item.count` ("{n} of {total} pixels", `--font-numeric`, `--text-fine`).
- Line 3: thresholds, `list.item.thresholds`, `--font-numeric`, `--text-callout`. A wrapped hue range adds `list.item.wrap` ("(wraps)").
- Actions: **Restore** (secondary) and **Delete** (destructive quiet), gap `--space-2`, each 2.75 rem tall, accessible names `list.restore.aria` and `list.delete.aria`. Narrow: both full width side by side.
- Row hover: background `--surface-page`. Focus: ring on each button.
- Footer of the panel: **Reset app data…** (`list.reset`, destructive quiet), separated by a 1 px `--separator` rule and `--space-6` of space. Shown only when the list has at least one item.
- Empty: icon and `list.empty` (`--text-callout`, `--text-secondary`), no Reset button.
- Newly saved row: no highlight animation. The toast confirms, and the Just saved tag persists on the row (newest first).

### 9.3 Status and toast
**Inline status** (opaque, in the content flow): `.content-panel`-like strip, `--space-3` padding, 1.5 px border in the status color, radius `--radius-field`, icon (status color) and text (`--text-primary`, `--text-callout`). Use it for the engine status, the resize note, `step5.zero`, and **all errors** (`role="alert"`, next to their cause).

**Toast** (the only floating status, glass). **Success messages only** (V-21):
- Used for `save.done`, `restore.done`, `delete.done` and `reset.done`. **Errors never use the toast.** They are inline strips with `role="alert"`.
- `.toast.glass`, radius `--radius-control`, padding `--space-3 var(--space-5)`, `--text-callout`, text `--text-primary`, check icon in `--success` (4.64:1 or more on glass, 11.2). One toast at a time. `role="status"`.
- Contains the check icon, the message and a **Close** button (`toast.close`, 2.75rem tall, text and icon, a secondary-quiet style on glass using `--text-primary`).
- Position: fixed, `bottom: max(var(--space-4), env(safe-area-inset-bottom))`, centered, `max-width: 28rem`. Narrow: left and right `--gutter`.
- **It must not cover what the student is working with.** While a toast is visible, set `data-toast="open"` on `html`. `tokens.css` then sets `scroll-padding-bottom: var(--toast-clearance)` (5rem), so a focused Save button, or the new top list row, is scrolled above the toast. On narrow screens the toast is full width and 4s-short, never over the sliders (sliders sit above the Save group).
- **Duration:** 4 s then it fades in `--duration-standard`. **It is not dismissed while the pointer is over it or focus is inside it** (the timer restarts when both leave), which helps magnifier and keyboard users. Reduced motion: appears and disappears instantly.
- With reduced transparency or no `backdrop-filter`: solid `--glass-fallback` (text 16.01:1 light, 12.80:1 dark).

### 9.4 Loading, processing, empty and error states
| State | Visual |
|---|---|
| **Loading the engine** (background, step 1 stays usable) | One inline status strip, info icon plus `engine.loading` (`--text-callout`). **Static**: no spinner. **No control is disabled** (V-04). Sliders and fields work and queue their requests. Engine-dependent values show the placeholder "…" (with `aria-busy`), and the slot keeps its width. When ready the strip becomes the success pattern, `engine.ready`, and is removed after 3 s (instantly under reduced motion) |
| **Ready** | No chrome. Nothing shows |
| **Processing** (after a slider move or upload) | The **Updating tag** (7.12) in the reserved slot of the affected panel's title row, so the title does not shift (V-05). Numbers keep their previous value. **Images are never dimmed or overlaid** |
| **Empty** (no picture) | The Choose a picture panel (7.9) and the Saved list |
| **Error: engine failed to start** | Opaque strip with 2 px `--fail` border, x icon, title `engine.error.title` (`--text-headline`, serving as the visible word), body `engine.error.body` (`--text-callout`) and a **Retry** secondary button. Step 1 stays usable. Engine-dependent values show `engine.unavailable` and only these controls use the disabled style |
| **Error: bad file, storage full, blocked** | Same strip, next to the cause, with a secondary recovery button. Storage error codes are `quota`, `unavailable`, `blocked`, `version` |
| **Saved** | Toast (9.3) plus the Just saved tag |

## 10. How It Works and Resources pages

Shared frame: the header (section 5, no step bar, `html.no-stepbar`), `main`, footer. Page `h1` uses `--text-display`.

| Part | Spec |
|---|---|
| Intro | `h1`, then a one-sentence lead (`--text-headline`, 400, `--text-secondary`), max width `--prose-max` |
| Prose | `max-width: var(--prose-max)`, `--text-body`, `--lh-body`, paragraph gap `--space-4`, `h2` `--text-title-1` with `margin-top: var(--space-10)`, `h3` `--text-title-2`. Prose sits directly on `--surface-page`. Inline code uses `--font-numeric`, background `--surface-content`, 1 px `--separator`, radius `--radius-xs`, padding `0 0.25em` |
| Desktop (≥ 1024 px) | Two columns: a sticky "On this page" list (14 rem, links per 8.2, `top: calc(var(--sticky-h) + var(--space-4))`) and the article. Narrow: the list sits inline at the top, `--text-callout` |
| How It Works diagram | Four opaque cards (Page, Web Worker, OpenCV.js + WebAssembly, IndexedDB), each `--text-headline` title plus one line (`--text-callout`). Arrows with a text label between. Desktop: Page, Worker and OpenCV in a row, IndexedDB below Page. Narrow: vertical, down arrows. Cards are not color-coded, order and labels carry the meaning. Wrap the figure in `<figure>` with a `<figcaption>` that states the flow in words |
| Resources | A vertical list of `.content-panel` cards (padding `--space-5`, gap `--space-4`). Each: title as a link (`--text-headline`, `--accent`, underlined, external icon, `a11y.externalLink`), description (`--text-callout`, `--text-secondary`), URL as plain text (`--font-numeric`, `--text-fine`, `--text-secondary`). Whole-card clicking is not used; the title is the link |
| Footer | Page surface, top 1 px `--separator`, `--text-callout`, `--text-secondary`, from `footer.note` |
| No images or glass | These pages have no glass beyond the header |

## 11. Contrast results (both themes)

Method: WCAG 2.2 relative luminance and ratio, same as `knowledge/ui-designer-apple-liquid-glass/examples/02-contrast-check.py` (✅ formula checked: black on white 21:1, #767676 on white 4.54:1). Glass pairs are measured against the **worst backdrop** (tint composited over pure white and over pure black).

**Evidence.** Quinn's `tests/contrast.test.mjs` measures **every pair below** against `docs/design/tokens.css` (🔎 run, `tests/report.md`, 2026-12-09, Node v22.23.5). Every pair meets its threshold in both themes, and the light swatch-border-on-page pair is asserted to stay below 3 as documented. The values in the tables are my hand values, and the test's C-hand check confirmed each is within ±0.1 of the measured ratio, **except the bar fill pair, which was corrected to the measured values (5.56 light, 4.82 dark)**. The earlier 🧮 ⚠️ labels are therefore now 🔎. Exact measured figures are in the test's `TABLE` output.

No new contrast pair was added by this revision: the result strip, tags, step-done strip, disclosure, Save field and dialog buttons only reuse pairs listed here. The meter now uses the neutral bar fill, so the two earlier "accent meter fill" rows were removed (the accent against the surface pair stays as the accent text row).

### 11.1 Text pairs (need 4.5:1)

| Foreground | Background | Light | Dark | Evidence |
|---|---|---|---|---|
| `--text-primary` | `--surface-content` | 16.83 | 15.63 | 🔎 |
| `--text-secondary` | `--surface-content` | 7.54 | 7.69 | 🔎 |
| `--accent` | `--surface-content` | 5.57 | 6.48 | 🔎 |
| `--text-primary` | `--surface-page` | 15.08 | 19.3 | 🔎 (test run) |
| `--text-secondary` | `--surface-page` | 6.75 | 9.49 | 🔎 (test run) |
| `--accent` | `--surface-page` | 4.99 | 8.0 | 🔎 (test run; light is the tightest text pair, margin 0.49) |
| `--text-primary` | glass, worst backdrop | 11.92 | 9.80 | 🔎 |
| `--text-secondary` | glass, worst backdrop | 5.34 | 4.83 | 🔎 |
| `--text-primary` | `--glass-fallback` | 16.01 | 12.80 | 🔎 |
| `--text-secondary` | `--glass-fallback` | 7.17 | 6.30 | 🔎 |
| `--on-accent` | `--accent` (primary button) | 5.57 | 8.0 | 🔎 (test run) |
| `--on-accent` | `--accent-hover` | 6.94 | 10.1 | 🔎 (test run) |
| `--on-fail` | `--fail` (destructive button, dialog confirm) | 6.54 | 9.2 | 🔎 (test run) |
| `--on-fail` | `--fail-hover` | 9.11 | 11.1 | 🔎 (test run) |
| `--accent-hover` | `--surface-content` (link hover) | 6.94 | 8.2 | 🔎 (test run) |
| `--fail` | `--surface-content` (quiet destructive text) | 6.54 | 7.45 | 🔎 (test run) |
| `--fail` | `--surface-page` | 5.86 | 9.2 | 🔎 (test run) |
| `--success` | `--surface-content` | 6.55 | 9.05 | 🔎 (test run) |
| `--success` | `--surface-page` | 5.87 | 11.2 | 🔎 (test run) |
| `--warning` | `--surface-content` | 5.93 | 12.05 | 🔎 (test run) |
| `--warning` | `--surface-page` | 5.31 | 14.9 | 🔎 (test run) |
| `--text-secondary` | `--disabled-bg` (disabled buttons and fields) | 6.00 | 6.30 | 🔎 (test run) |
| `--surface-content` | `--text-primary` (current step number, inverse) | 16.83 | 15.63 | 🔎 |
| `--text-primary` | `--surface-page` (letter chip) | 15.08 | 19.3 | 🔎 (test run) |

Rule: **no `--accent` text on glass.** Accent on the worst glass backdrop is 3.95:1 light and 4.07:1 dark (🔎, the test asserts it stays below 4.5), so it fails 4.5:1. On glass, only `--text-primary` and `--text-secondary` are used. Accent appears on glass only as a 2 px underline (graphic, 3:1 is enough).

### 11.2 Non-text pairs (need 3:1)

| Element | Against | Light | Dark | Evidence |
|---|---|---|---|---|
| `--swatch-border` (swatch, field, canvas, tile) | `--surface-content` | 3.26 | 5.22 | 🔎 |
| `--swatch-border` | `--surface-page` | **2.92** | 6.44 | 🔎 **Known exception: below 3 in light.** The test asserts it stays below 3 so the rule stays visible. Bordered items therefore sit on `--surface-content` only (the test fails if this ever starts passing, so this row must then be updated) |
| `--swatch-border` | white tile (`--mask-white`) | 3.26 | 3.26 | 🔎 (test run) |
| `--swatch-border` | black tile (`--mask-black`) | 6.44 | 6.44 | 🔎 (test run) |
| **`--meter-fill` (= `--text-secondary`) bar fill** | `--track` over the surface | **5.56** | **4.82** | 🔎 **Corrected to the measured values** (the earlier hand values 5.9 and 5.5 were wrong by more than 0.1). Both are above 3:1 |
| `--text-primary` slider thumb border | `--surface-content` | 16.83 | 15.63 | 🔎 |
| Focus ring `--accent` | `--surface-content` | 5.57 | 6.48 | 🔎 |
| Focus ring `--accent` | `--surface-page` | 4.99 | 8.0 | 🔎 (test run) |
| Focus ring `--accent` | glass, worst backdrop | 3.95 | 4.07 | 🔎 (test run) |
| `--accent` border (secondary button) | `--surface-content` | 5.57 | 6.48 | 🔎 |
| `--success` icon | glass, worst backdrop (toast) | 4.64 | 5.68 | 🔎 (test run) |
| `--fail` icon | glass, worst backdrop | 4.63 | 4.68 | 🔎 (test run) |
| `--warning` icon | glass, worst backdrop | 4.20 | 7.56 | 🔎 (test run) |
| Status icons and borders (`--success`, `--fail`, `--warning`) | `--surface-content` | 6.55, 6.54, 5.93 | 9.05, 7.45, 12.05 | 🔎 (test run; same values as the text rows) |
| Locked step border and icon, `--text-secondary` | glass, worst backdrop | 5.34 | 4.83 | 🔎 |

Not required to meet 3:1, because they are decorative and never the only cue: `--separator` hairlines, step connectors, the `--range-dim` overlay.

### 11.3 Increased contrast overrides (`prefers-contrast: more`)
| Pair | Light | Dark | Evidence |
|---|---|---|---|
| `--swatch-border` override (`#6c6c70` light, `#aeaeb2` dark) on `--surface-content` | 5.23 | 7.69 | 🔎 (test run) |

### 11.4 Verify
Done by `tests/contrast.test.mjs` (Quinn). Remaining items for Quinn after this revision:
- Update that file's hand values for the bar fill pair (5.9 and 5.5 to 5.56 and 4.82), or its C-hand test keeps failing (it is the one failing test in `tests/report.md`).
- Delete or keep the two "accent meter fill" pairs (`accent meter fill vs surface-content` and `vs track`). They still pass, but the meter no longer uses the accent.
- The script's parser reads hex and `rgb(R G B / A)` tokens, light block first, then the single dark block, stopping at the first glass rule. **`tokens.css` keeps that order.** New tokens in this revision are not colors (sizes, a `var()` reference), so the parser ignores them.

## 12. Fallbacks and modes (all in `tokens.css`)

| Condition | Behavior |
|---|---|
| `prefers-reduced-transparency: reduce` (experimental ⚠️, MDN) | `.glass` uses solid `--glass-fallback`, `backdrop-filter: none` |
| No `backdrop-filter` (`@supports not`) | Same solid fallback |
| `prefers-reduced-motion: reduce` | Durations 0 ms, animations and transitions effectively off, `scroll-behavior: auto`. The disclosure chevron, tiles, toast and dialog change instantly. Every state change still shows through text and shape |
| `prefers-contrast: more` | Stronger `--swatch-border`, glass border in `--text-secondary` |
| `forced-colors: active` | `.glass` becomes Canvas and CanvasText. `forced-color-adjust: none` on swatches, tiles, canvases and the mini swatch and tile, so exact colors survive. Everything else follows system colors |
| Light and dark | Follow `prefers-color-scheme`. No manual toggle (not in scope, avoids a new control) |
| 200 % zoom | Falls into the narrow layout. Verify no horizontal scroll at 320 px CSS width |
| Short viewport (under 30rem tall) | The live result strip is not sticky |

## 13. Review checklist for the build (Sable's visual check)

1. `.glass` appears only on the header, the step bar and the toast. No panel, swatch, strip, dialog or image has `backdrop-filter`, `opacity` or `filter`.
2. Swatch and tile computed colors equal the data (`rgb(255, 128, 0)` and so on) and each has the border.
3. 255 and 0 tiles are both visible, in both themes, and the active tile is the larger one.
4. All numbers are tabular and do not move while a slider is dragged.
5. Done, current, available and locked steps differ without color. Status chips have icon and word.
6. Keyboard focus ring is visible on glass, page and content in both themes.
7. Reduced motion, reduced transparency and 200 % zoom behave as in section 12.
8. Dialog: red confirm button, initial focus on Cancel, Enter on Cancel only cancels, confirm never has `autofocus`.
9. Step 3: new row appears below with the "New" tag and the hint, nothing above shifts.
10. Step 4: no Pass or Fail chips in the Rule panel. Three check lines are in the Result panel even when S and V are collapsed.
11. Narrow (360 × 640): the live result strip stays visible while dragging in steps 3 to 5. Caption text is 14 px.
12. Only one primary button per step. A toast never covers Save.

## 14. Open items

| Item | Owner | Note |
|---|---|---|
| Update `ux-flow.md` §6 and `copy.md` §9 (dialog initial focus is now Cancel, not the title) | Wren (via the orchestrator) | Orchestrator's ruling on V-20. Section 9.1 |
| Add a string for the stepper "current and done" accessible name | Wren | Section 6, for example `stepper.currentDone.aria` |
| Confirm the desktop step 5 order (meter between the rule card and the images) | Wren | V-19. Fallback is the live strip at all widths. Section 3 |
| Check 1366 × 768 and 360 × 640 in a real viewport | Quinn | 🧮 arithmetic only so far (V-10, V-19) |
| Update the bar fill hand values in `tests/contrast.test.mjs` | Quinn | Section 11.4 |
| Verify `prefers-reduced-transparency` in the target browsers | Quinn | ⚠️ experimental feature |
| Confirm live-region behavior with VoiceOver and NVDA, and the dialog's initial focus on Cancel | Quinn | From the coverage meter note, and section 9.1 |
| Thumbs and tracks across Chromium, Firefox and WebKit | Leo | The `::-webkit-slider-*` and `::-moz-range-*` selectors need duplicate rules |
| Test the nav at 320 px width | Quinn, Leo | V-27, section 5 |

## 15. Review resolution (Wren's review, `docs/reviews/wren-on-sable-visual.md`)

| ID | Fix | Section |
|---|---|---|
| V-01 | Clause deleted. One step per screen, the stepper is the way back | 1, 3 |
| V-02 | Added the **Available** state. Current wins over done, with a check after the label | 6 |
| V-03 | Narrow `--stepbar-h` 4.25rem, `--sticky-h` and `scroll-padding-top` recomputed | 3, `tokens.css` |
| V-04 | Disabled style only for engine failure or no picture. Loading keeps controls enabled with "…" | 7.3, 9.4 |
| V-05 | Reserved Updating slot (`--updating-slot-w`) in title rows | 7.7, 7.12 |
| V-06 | Reveal spec: append below, no animation, "New" tag, hint line | 7.3b, 7.12 |
| V-07 | No chips in the Rule panel. Three check lines in the Result panel | 7.4, 7.6 |
| V-08 | Disclosure button, chevron icon, collapsed summary | 4, 7.4b |
| V-09 | Min and max side by side at 36rem and wider | 7.4 |
| V-10 | Narrow live result strip, opaque, sticky, not sticky on short viewports | 7.10, 3 |
| V-11 | Active tile larger in a fixed-height row | 7.6 |
| V-12 | BGR and RGBA bars removed. Index captions and one RGBA text line | 7.5, 7.3 |
| V-13 | Channel-only swatches dropped | 7.1, 7.2 |
| V-14 | S and V gradients only in step 3 | 7.3 |
| V-15 | Step 2 layout, "changed" tag, readouts only in steps 2 and 4 | 7.2, 7.2b, 7.12 |
| V-16 | Dropzone replaced by a plain panel, no drag-over | 7.9 |
| V-17 | Compact "Choose another picture" row. Only Save is primary in step 5 | 7.9, 8.1 |
| V-18 | Neutral meter fill (`--meter-fill`) | 7.8 |
| V-19 | Compact meter between the rule and the images, fallback stated | 3, 7.8 |
| V-20 | Red confirm, initial focus Cancel, Enter never destroys, opaque | 9.1, 8.1 |
| V-21 | Toast success only, scroll padding, paused on hover and focus | 9.3 |
| V-22 | Save group, Just saved tag, `list.title` | 9.2, 7.12 |
| V-23 | Step footer (Back, Next) and the step-done strip | 7.11 |
| V-24 | Caption 14 px, 13 px only for URLs and counts | 1, 2 |
| V-25 | All strings come from `copy.md` | top, throughout |
| V-26 | "Two kinds" count fixed, `--sticky-h` defined | 1, `tokens.css` |
| V-27 | `flex-wrap` on the nav | 5 |
| V-28 | A visible title may serve as the word | 4 |
