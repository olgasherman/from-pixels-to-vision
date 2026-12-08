---
name: liquid-glass-visual-system
description: The app's Apple-inspired Liquid Glass visual language for the web. Covers glass only on the control layer, neutral color-true content surfaces, CSS backdrop-filter tokens, typography, light/dark themes and reduced transparency/motion. Use when defining or implementing design tokens, components, themes or any visual styling.
user-invocable: false
---

# Liquid Glass visual system (web interpretation)

Sources: Apple HIG *Materials* and *Color* (<https://developer.apple.com/design/human-interface-guidelines/materials>), read 2026-12-08. Owner: `ui-designer-apple-liquid-glass` (Sable). Implementer: `frontend-engineer`.

## HIG rules that shape this app (✅)
- Liquid Glass "forms a distinct functional layer for **controls and navigation**" that floats above content.
- "**Don't use Liquid Glass in the content layer.**"
- "**Use Liquid Glass effects sparingly.**"
- The regular variant "blurs and adjusts the luminosity of background content to maintain legibility". The clear variant only goes "over visually rich backgrounds", with about a 35% dark dimming layer if the content is bright.
- Choose materials by **meaning**, not by the color they add.

## Critical rule for a color-teaching app
**Glass must never change a color the student is judging.** Swatches, the photo, the mask and the isolated image always sit on **opaque, neutral** surfaces (pure white, neutral gray or black, or a checkerboard for transparency). Glass is only for navigation, the step bar, control panels and dialogs. Never put a tinted glass layer over a swatch.

## Tokens (proposal; Sable finalizes them in `docs/design/`)
```css
:root {
  --glass-bg: rgb(255 255 255 / 0.55);   --glass-border: rgb(255 255 255 / 0.6);
  --glass-blur: 20px;  --glass-saturate: 160%;
  --surface-neutral: #ffffff;  --surface-neutral-dark: #1c1c1e;   /* content layer: opaque */
  --radius-s: 10px; --radius-m: 16px; --radius-l: 24px;
  --space-1: 4px; --space-2: 8px; --space-3: 12px; --space-4: 16px; --space-6: 24px; --space-8: 32px;
  --font-sans: -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif;
  --font-mono: ui-monospace, "SF Mono", Menlo, Consolas, monospace;   /* numbers */
}
.glass { background: var(--glass-bg); backdrop-filter: blur(var(--glass-blur)) saturate(var(--glass-saturate)); }
@media (prefers-reduced-transparency: reduce) { .glass { background: var(--surface-neutral); backdrop-filter: none; } }
@media (prefers-reduced-motion: reduce) { * { transition: none !important; animation: none !important; } }
@media (prefers-color-scheme: dark) { /* dark tokens */ }
```
- ⚠️ Browser support for `backdrop-filter` and `prefers-reduced-transparency` must be checked, with a solid fallback.
- Pixel values use a **monospace, tabular** font so digits don't jump while sliders move.
- Motion: short (150–250 ms), meaningful transitions between steps. No looping or blinking animation.
- Light and dark themes are both designed. Contrast is checked in both (see `web-accessibility`).
- Components to specify: step bar, swatch, channel readout (B/G/R and H/S/V chips), labelled slider with a numeric field, range control, image panel (original / mask / isolated on a checkerboard), coverage meter (number + bar), save sheet, experiment list row, confirmation dialog, toast.
