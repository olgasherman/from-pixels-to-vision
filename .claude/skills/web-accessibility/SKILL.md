---
name: web-accessibility
description: Accessibility requirements for this educational web app. Covers contrast, not relying on color alone (essential in a color app), keyboard and screen reader support for sliders and canvases, focus management, text scaling and reduced motion/transparency. Use when designing, building or testing any UI.
user-invocable: false
---

# Web accessibility

Sources: Apple HIG *Accessibility*, *Color* and *Feedback* (✅ read 2026-12-08). ⚠️ The WCAG 2.2 site (<https://www.w3.org/TR/WCAG22/>) could not be reached from the research environment, so the WCAG thresholds below are standard values but were not re-verified here.

## Requirements
1. **Never rely on color alone.** ✅ HIG: "Convey information with more than color alone." Every color is also shown as **numbers**. The mask is black/white **plus** a text result ("Selected: 255"). The coverage is a number **plus** a bar.
2. **Color-blind friendly UI:** ✅ HIG warns about red-green and blue-orange pairs. Do not use red/green for success/error without icons and text.
3. **Contrast:** text and controls meet WCAG AA (⚠️ 4.5:1 body text, 3:1 large text and UI components) in **light and dark** themes, including over glass. Use the solid fallback when contrast fails.
4. **Text scaling:** ✅ HIG asks for text enlargement to at least 200%. Use `rem` units, and keep layouts working at 200% zoom.
5. **Keyboard:** every control can be reached with Tab. Sliders use native `<input type="range">`, or follow ARIA slider semantics with arrow and Page keys. Focus is always visible, and **focus moves to the new step's heading** when a step unlocks.
6. **Screen readers:**
   - Sliders have labels and `aria-valuetext` such as "Hue 60, 120 degrees".
   - Canvases have text alternatives (`role="img"` plus `aria-label`, updated with a summary such as "Mask: 23.4% of pixels selected").
   - Live results use `aria-live="polite"`, throttled so they don't flood the reader.
7. **Motion and transparency:** respect `prefers-reduced-motion` and `prefers-reduced-transparency`. ✅ HIG: "Be cautious with fast-moving and blinking animations."
8. **Targets and spacing:** comfortably sized controls with generous spacing. ✅ HIG suggests about 12 pt of padding around bezeled elements.
9. **Errors and confirmations** are announced, and their buttons are keyboard reachable.

## Checks (owned by `qa-test-engineer`)
- Keyboard-only walkthrough of steps 1–5.
- An automated scan (for example axe via Playwright, ⚠️ tool to confirm), plus a manual screen reader spot check.
- Contrast check of the tokens in both themes.
- 200% zoom and reduced-motion/transparency emulation in DevTools.
