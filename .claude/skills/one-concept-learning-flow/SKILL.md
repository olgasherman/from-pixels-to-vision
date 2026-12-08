---
name: one-concept-learning-flow
description: The five-step, one-concept-at-a-time learning sequence (BGR pixel, BGR vs HSV, H/S/V one at a time, single-pixel threshold, photo upload). Covers what each step adds, unlock rules and scope limits. Use when designing, building, reviewing or explaining any learning step, or when judging whether a feature overloads the learner.
user-invocable: false
---

# One concept at a time

Research: `docs/README.md` → "Learning sequence". Owner: `ux-designer-apple-hig` (Wren). Accuracy reviewer: `opencv-js-expert`. Scope guard: `orchestrator`.

## The sequence (each step adds exactly one new idea and one new control)
| Step | Concept | New control | Student sees | Done when the student… |
|---|---|---|---|---|
| 1 | A pixel is numbers in **B, G, R** order | A color picker or preset swatch | One swatch, then B, G, R values (0–255) | Changes the color and sees the three numbers change |
| 2 | **Same color, two encodings**: BGR vs HSV | None new (reuses the step 1 picker) | BGR and HSV side by side for the same swatch | Predicts which numbers change, for example for a darker red |
| 3 | **H, S, V on their own** | **One slider at a time**: H first, then S, then V, unlocked in turn | The swatch updates live; values in OpenCV units plus ° and % | Has moved each slider |
| 4 | **Thresholding** as a yes/no rule | The lower/upper rule (H, S, V ranges) | A **fixed** pixel, the rule, and the result **255 / 0** | Makes the pixel flip between selected and not selected |
| 5 | **Apply the rule to a whole photo** | Upload, then the HSV range | Original, binary mask, isolated colors, % selected; Save | Isolates a color and reads the coverage |

## Rules
1. **Never show a control before its step.** Later controls stay hidden, not just disabled.
2. A step unlocks after the previous one's "done when" (soft gate). Earlier steps stay revisitable.
3. ✅ Apple HIG (Onboarding): "Teach through interactivity", and prefer context-specific tips over long instructions. Explanations are one or two sentences next to the control, with optional "Learn more".
4. Keep the vocabulary consistent across steps: *pixel, channel, hue, saturation, value, rule, mask, selected*.
5. The red wrap-around and "grays have no hue" are **optional insights**, shown as tips in steps 3–5. They are never required to progress.
6. Saving, restoring and deleting experiments appear **only in step 5** (plus a "Saved experiments" list reachable from the step 5 screen).
7. Anything not on this table (filters, edge detection, other color spaces, multi-color selection, drawing tools) is **out of scope**. Reject it or log it as a future idea.
8. Start loading OpenCV during step 1, so step 5 never waits.

## Review questions for any screen
- What is the **one** new idea here? Can a first-year student say it in one sentence?
- How many controls are visible? Is each one needed for **this** step?
- Does every number shown have a unit or a range next to it?
