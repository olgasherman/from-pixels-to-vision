# Example 01: flow spec for step 4, the single-pixel threshold

> **UNTESTED: design documentation.** This is an example of a per-step spec in `docs/design/ux-flow.md`. The unlock logic it describes is modelled and tested in `03-step-unlock-model.mjs`. The HSV numbers were verified in `opencv-js-expert` example 01.

## The one new idea
**A rule turns a color into yes or no.** If a pixel's H, S and V are all inside the ranges, the result is **255 (selected)**; otherwise it is **0 (not selected)**.

## What's on screen
| Element | New in this step? | Notes |
|---|---|---|
| The fixed pixel swatch (orange, RGB 255, 128, 0 → HSV 15, 255, 255) | No (from steps 1–3, now **locked**) | Locked so that only the rule changes. Learners don't mix up "changing the color" with "changing the rule" |
| Its HSV values | No | Shown with the units that step 3 taught |
| **The rule: lower and upper for H, S, V** | **Yes, the only new control** | Six number+slider pairs in one group. Only H is expanded at first; S and V start at the full range 0–255 and are collapsed under "Also limit saturation and value" |
| The result: **255 / 0** plus "Selected" / "Not selected" | Yes (an output, not a control) | Text plus an icon, never color alone |

Hidden until step 5: upload, mask, isolated colors, coverage, Save.

## The interaction, step by step
1. **Arrive.** The rule starts as H 10–20 (it contains the pixel's H 15), so the first thing the learner sees is **"255 · Selected"**.
   - Tip, one sentence: *"The pixel's hue, 15, is between 10 and 20, so the rule says yes."*
2. **Try it.** The prompt reads: *"Move the upper hue below 15."*
   - The result flips to **"0 · Not selected"**. This is the step's "aha".
3. **Done when** the result has been **both 255 and 0** at least once. Then "Next: try it on a photo" appears (soft gate; HIG: teach through interactivity).
4. **Optional insight**, never required:
   - *"Red sits at both ends of the hue range (0 and 179). To select all reds you need two rules. Step 5 shows how."*

## States and edge cases
| Situation | Behavior |
|---|---|
| lower > upper on a channel | Allowed (OpenCV `inRange` simply selects nothing). Show an inline note: *"The lower value is above the upper value, so nothing can match."* Don't block the input; that is a valid experiment |
| Keyboard user | Every slider has a number field. Arrow keys move by 1 and Page Up/Down by 10 (native `input[type=range]`) |
| Screen reader | The result text sits in a polite live region: "Selected, 255" / "Not selected, 0" |
| Returning to step 3 | Allowed. The step 4 rule values are kept |

## Microcopy (Wren owns; reviewed by `opencv-js-expert` for accuracy)
- Heading: **"Is this pixel in the range?"**
- Result labels: **"255 · Selected"** / **"0 · Not selected"**
- Avoid: "true/false", "match/mismatch", "threshold value" (vocabulary rule: use *rule, selected, mask*).
