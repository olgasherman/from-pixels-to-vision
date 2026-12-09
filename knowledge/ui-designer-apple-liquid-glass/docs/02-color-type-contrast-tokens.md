# Color, typography, contrast and the token set

Reference note for Sable.

## Sources
| Source | Official URL | How it was read |
|---|---|---|
| HIG Color | <https://developer.apple.com/design/human-interface-guidelines/color> | Apple JSON content endpoint |
| HIG Typography | <https://developer.apple.com/design/human-interface-guidelines/typography> | same |
| HIG Accessibility | <https://developer.apple.com/design/human-interface-guidelines/accessibility> | same |
| HIG Motion | <https://developer.apple.com/design/human-interface-guidelines/motion> | same |
| WCAG 2.2 Understanding 1.4.3 Contrast (Minimum) | <https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html> | GitHub source `w3c/wcag` (w3.org blocked) |
| WCAG 2.2 Understanding 1.4.11 Non-text Contrast | <https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html> | GitHub source `w3c/wcag` |
| WCAG 2.2 Understanding 1.4.1 Use of Color | <https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html> | GitHub source `w3c/wcag` |
| MDN `prefers-reduced-motion` | <https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@media/prefers-reduced-motion> | mdn/content |

## Color (✅ HIG Color)
- "Avoid using the same color to mean different things." → The accent color is for interactivity only. It is never a data color, and never the same as a color students select.
- "Avoid relying solely on color to differentiate between objects, indicate interactivity, or communicate essential information."
- "Make sure all your app's colors work well in light, dark, and increased contrast contexts."

## Typography (✅ HIG Typography)
- "In general, avoid light font weights … prefer Regular, Medium, Semibold, or Bold".
- Follow the recommended default and minimum sizes. On the web: a 16 px body, and sizes in `rem` so browser zoom and text scaling work.
- 🧮 Numbers that change live (H, S, V, coverage) use **tabular figures** (`font-variant-numeric: tabular-nums`) so they don't jitter. 🔎 checked in example 01.

## Contrast (WCAG via HIG Accessibility)
- ✅ HIG Accessibility: "Strive to meet color contrast minimum standards"; ✅ HIG Dark Mode: "no lower than 4.5:1".
- WCAG: 4.5:1 for normal text (1.4.3 AA); 3:1 for large text and for UI component boundaries and graphics (1.4.11).
- Formula: relative luminance with the sRGB transfer, then (L1 + 0.05)/(L2 + 0.05). It is implemented in `../examples/02-contrast-check.py` and sanity-checked (black/white 21:1; #767676 on white 4.54:1).

## Token set (from `../examples/01-glass-control-layer/tokens.css`)
| Group | Tokens |
|---|---|
| Text | `--text-primary`, `--text-secondary`, `--accent` |
| Content layer | `--surface-page`, `--surface-content`, `--swatch-border` |
| Control layer | `--glass-tint` (85 %), `--glass-blur` (20px), `--glass-saturate`, `--glass-border`, `--glass-shadow`, `--glass-fallback` |
| Shape / motion / type | `--radius-control`, `--radius-panel`, `--duration-standard` (0 ms under reduced motion), `--font-text`, `--font-numeric` |
- A swatch border at ≥ 3:1 against the surface keeps white and black swatches visible (🔎 3.26:1 light, 5.22:1 dark).

## Motion (✅ HIG Motion)
- "Aim for brevity and precision in feedback animations." Use about 200–250 ms transitions, and none under `prefers-reduced-motion`.
