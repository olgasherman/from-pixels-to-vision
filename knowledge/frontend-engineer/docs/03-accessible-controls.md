# Accessible controls for a color-teaching app

Reference note for `frontend-engineer` (shared ground with the `web-accessibility` skill and with Wren).

## Sources
| Source | Official URL | How it was read |
|---|---|---|
| MDN ARIA `slider` role | <https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Roles/slider_role> | mdn/content source |
| WAI-ARIA APG: Slider pattern | <https://www.w3.org/WAI/ARIA/apg/patterns/slider/> | GitHub source `w3c/aria-practices` (w3.org was blocked) |
| WCAG 2.2 Understanding 1.4.1 Use of Color | <https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html> | GitHub source `w3c/wcag` |
| MDN `prefers-reduced-motion` | <https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@media/prefers-reduced-motion> | mdn/content |

## Sliders
- Use the native `<input type="range">` with a visible `<label for>`. It already has the slider role and keyboard support (arrows by `step`, Page Up/Down, Home/End). 🔎 run (`qa-test-engineer` example 03): ArrowRight +1, End → 179, Home → 0 in Chromium.
- ✅ MDN slider role: "`aria-valuetext` … is included when the `aria-valuenow` numeric value doesn't reflect the intended value", and it "must be updated as the value … is updated". It can be used on `<input>`. For hue, "Hue 60, 120 degrees" carries the unit the number lacks.
- Show a visible focus ring (`:focus-visible` outline). 🔎 run: outline-style `solid` on focus.

## Color is the subject, so never the only signal
- ✅ WCAG 1.4.1: color must not be "the only visual means of conveying information". The result of a rule is text ("255 · Selected"), the coverage is a number, and swatches carry an `aria-label` with their values.
- Canvas results (mask and isolated image) get `role="img"` and a label that includes the coverage.

## Motion and live regions
- Respect `prefers-reduced-motion` (no animated transitions; values still update).
- Put the result text in an `aria-live="polite"` region that changes only when a result is **shown**, not on every slider tick (latest-wins already limits this).
