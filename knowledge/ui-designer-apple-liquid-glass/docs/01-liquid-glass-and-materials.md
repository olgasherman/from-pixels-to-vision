# Liquid Glass and materials, translated to the web

Reference note for Sable (`ui-designer-apple-liquid-glass`).

## Sources
| Source | Official URL | How it was read |
|---|---|---|
| HIG Materials | <https://developer.apple.com/design/human-interface-guidelines/materials> | Apple's JSON content endpoint (`developer.apple.com/tutorials/data/design/human-interface-guidelines/materials.json`), flattened to text. The HTML site needs JavaScript |
| HIG Layout | <https://developer.apple.com/design/human-interface-guidelines/layout> | same |
| HIG Dark Mode | <https://developer.apple.com/design/human-interface-guidelines/dark-mode> | same |
| MDN `backdrop-filter` | <https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/backdrop-filter> | mdn/content source |
| MDN `prefers-reduced-transparency` | <https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@media/prefers-reduced-transparency> | mdn/content source |

## What Apple says (✅ quotes from HIG)
- Materials: "Liquid Glass forms a distinct functional layer for controls and navigation elements … that floats above the content layer".
- Materials: "**Don't use Liquid Glass in the content layer.** … including it in the content layer can result in unnecessary complexity and a confusing visual hierarchy."
- Materials: "**Use Liquid Glass effects sparingly.** … If you apply Liquid Glass effects to a custom control, do so sparingly."
- Layout: "Differentiate controls from content. Take advantage of the Liquid Glass material … to provide a distinct appearance for your controls."
- Dark Mode: test "with Increase Contrast and Reduce Transparency turned on (both separately and together)", and keep the contrast ratio "no lower than 4.5:1".

## Why this matters more in a color lesson (🧮)
Glass tints and blurs whatever is behind it. If a swatch, the photo or the mask sat under glass, the student would read a **changed** color and the lesson would be wrong. So:
| Layer | Treatment |
|---|---|
| Content: swatches, photo, mask, isolated colors, numbers | **Opaque, neutral** surfaces. No filter, no opacity, no tint |
| Controls: the floating slider bar, step navigation | Glass: translucent tint + `backdrop-filter: blur() saturate()` |
| Dialogs (Delete, Reset) | Opaque sheet for maximum legibility (a ⚠️ design choice, to be reviewed with Wren) |

## Web implementation facts
- ✅ MDN `backdrop-filter`: it applies effects "to the area behind an element", so "the element or its background needs to be transparent or partially transparent".
- ✅ MDN marks `prefers-reduced-transparency` **experimental** (limited browser support). Declare a solid fallback in that media query **and** in `@supports not (backdrop-filter: …)`.
- 🔎 run (`../examples/01-glass-control-layer`, Chromium): glass only on the control group; panels opaque; the swatch shows exactly `rgb(255, 128, 0)`; the fallback rules are declared.
- 🔎 run (`../examples/02-contrast-check.py`): a 72 % tint failed WCAG 4.5:1 for secondary text over black content (3.80:1 light, 3.02:1 dark). **85 %** passes (5.34:1 and 4.83:1). Measure translucent surfaces against the **worst** backdrop, not the average.
- Apple trademarks, SF fonts and icons are not shipped. Use system font stacks (`-apple-system, …, system-ui`) (`docs/expert-roster.md`).
