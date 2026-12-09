# Example 03: component spec for the coverage meter (step 5)

> **UNTESTED: design documentation.** This shows the *format* of a component spec in `docs/design/visual-system.md`. The token values come from `01-glass-control-layer/tokens.css`. The contrast figures were measured by `02-contrast-check.py`. The rendering itself has not been built or tested.

## Purpose
Shows **what fraction of the photo's pixels the rule selects** (`countNonZero(mask) / (width × height)`, see `docs/01 §1.6`). It is the last number a student reads in step 5, and it is saved with an experiment.

## Anatomy
```
┌──────────────── content panel (opaque, --surface-content) ────────────────┐
│  Selected pixels                                         37.4 %           │  ← label (text-secondary) / value (text-primary, --font-numeric, tabular)
│  ███████████████▏                                                          │  ← bar: track + fill
│  48,210 of 128,800 pixels                                                  │  ← exact counts (text-secondary)
└────────────────────────────────────────────────────────────────────────────┘
```

## Visual rules
| Part | Token / value | Why |
|---|---|---|
| Container | `.content-panel` (opaque), **not** `.glass` | The meter is content (a result), not a control. HIG Materials puts Liquid Glass on the control layer only |
| Value | `--font-numeric`, `font-variant-numeric: tabular-nums`, one decimal | The digits don't jitter as the slider moves. One decimal matches the precision shown in `opencv-js-expert` example 02 |
| Bar fill | `--accent` (#0066cc light / #4da3ff dark) | A **neutral UI color**, never the selected color itself. A red fill would be confused with the photo's red. Contrast against the surface is 5.57:1 light and 6.48:1 dark (measured), above the 3:1 needed for a UI graphic (WCAG SC 1.4.11) |
| Track | `--swatch-border` at 30% over the surface | Visible but quieter than the fill |
| Radius | `--radius-panel` (16px) for the panel; the bar uses a full pill | Concentric shapes, as in HIG Layout |
| Motion | Bar width transitions over `--duration-standard` (240ms); **0ms** under `prefers-reduced-motion` | The change is perceivable without animation (the number changes too) |

## States
| State | Shows |
|---|---|
| No photo yet | Hidden (step 5 shows the upload prompt instead; Wren owns the copy) |
| Computing (first result after upload) | The previous value is dimmed, with no spinner. Results arrive in well under a second for a 1600 px image ⚠️ (timing to be measured by QA) |
| 0 % | Shows "0.0 %" and an empty bar, plus a hint from Wren's copy ("No pixels match this rule. Try widening Hue.") |
| 100 % | A full bar and "100.0 %" |

## Accessibility
- The number is **text**, so color is never the only signal (WCAG SC 1.4.1).
- Markup: `<meter min="0" max="100" value="37.4">` with a visible `<label>`. The numeric text sits in an `aria-live="polite"` region, which is updated **only after the slider settles** (the result of the latest job). This avoids flooding screen readers while the slider is dragged. ⚠️ The announcement behavior must be verified by QA with VoiceOver and NVDA.

## Open questions → Wren
- Should the exact pixel counts line be visible by default or sit behind "Show details"? It helps the math lesson, but it adds a second number.
