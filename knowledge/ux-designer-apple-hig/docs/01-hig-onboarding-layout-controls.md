# HIG for a five-stage learning experience: onboarding, layout, controls, loading

Reference note for Wren (`ux-designer-apple-hig`).

## Sources
| Source | Official URL | How it was read |
|---|---|---|
| HIG Onboarding | <https://developer.apple.com/design/human-interface-guidelines/onboarding> | Apple JSON content endpoint, flattened to text |
| HIG Layout | <https://developer.apple.com/design/human-interface-guidelines/layout> | same |
| HIG Sliders | <https://developer.apple.com/design/human-interface-guidelines/sliders> | same |
| HIG Color wells | <https://developer.apple.com/design/human-interface-guidelines/color-wells> | same |
| HIG Toggles | <https://developer.apple.com/design/human-interface-guidelines/toggles> | same |
| HIG Loading | <https://developer.apple.com/design/human-interface-guidelines/loading> | same |
| HIG Progress indicators | <https://developer.apple.com/design/human-interface-guidelines/progress-indicators> | same |
| Project | CLAUDE.md learning sequence; skill `one-concept-learning-flow` | repository |

## Onboarding → the five steps are the lesson (✅ quotes)
- "**Teach through interactivity.** People tend to grasp and retain information better when they can actually perform the task they're learning about instead of just viewing instructional material."
- "design a brief, enjoyable experience that doesn't require people to memorize a lot of information."
- "If it makes sense to offer a separate tutorial, consider making it optional … make sure it's easy for people to find."
- 🧮 Applied: each step has **one action** that produces the insight (change a color, move one slider, flip 255/0, upload and isolate). Explanations are one or two sentences beside the control. Earlier steps stay reachable.

## Layout (✅)
- "Use **progressive disclosure** to make layouts cleaner … An interface with too much content and too many choices makes it harder to find information quickly". This is the basis for hiding later controls until their step (`one-concept-learning-flow` rule 1).
- "Differentiate controls from content." (Liquid Glass on controls; see Sable's notes.)

## Controls (✅)
- Sliders: "Consider supplementing a slider with a corresponding text field and stepper … people may appreciate seeing the exact slider value". → Each H/S/V slider has a number field (🔎 `frontend-engineer` ex. 03).
- Sliders: "Use familiar slider directions": minimum on the leading side.
- Color wells: a color well "displays a color picker when people tap or click it". On the web, step 1 can use `<input type="color">` or preset swatches. ⚠️ The browser color picker's look varies by OS, so presets are more predictable for teaching.
- Toggles: for "two opposing values"; e.g. an optional "Show isolated colors" switch. Avoid adding one unless the step needs it.

## Loading (✅)
- "Show something as soon as possible … consider showing placeholder text". "Let people do other things in your app … while they wait".
- Progress indicators: determinate for a known duration, indeterminate for "loading or synchronizing complex data".
- 🧮 Applied: OpenCV (≈ 10.5 MiB) starts loading in step 1. Steps 1–3 can show values computed in the worker as soon as it's ready (🔎 ≈ 350 ms locally). A short indeterminate "Preparing the color engine…" appears only if a step needs the worker before it's ready. Init failure gets a plain-language error with Retry.
