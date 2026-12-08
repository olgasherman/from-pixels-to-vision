---
name: apple-hig-interaction
description: Apple Human Interface Guidelines principles applied to this web app. Covers interactive onboarding, sliders with exact values, feedback and confirmations, data-loss warnings, and calm, focused layouts. Use when designing or implementing interactions, controls, flows, states or microcopy.
user-invocable: false
---

# Apple HIG interaction principles (for a web app)

Sources: Apple HIG at <https://developer.apple.com/design/human-interface-guidelines/>, pages *Onboarding*, *Sliders*, *Feedback*, *Accessibility* and *Color*. Read 2026-12-08 via Apple's documentation data endpoint. This is a **website inspired by** the HIG: do not use Apple logos, trademarks, SF Symbols assets or the "Apple" name in the UI.

## Principles (✅ quoted or paraphrased from the HIG)
- **Teach through interactivity.** People "grasp and retain information better when they can actually perform the task" (*Onboarding*).
- **Context-specific tips over long tutorials**, so people can "concentrate on a single action or task before encountering new information" (*Onboarding*). This matches `one-concept-learning-flow`.
- **Don't let large downloads hinder** the start (*Onboarding*). OpenCV loads in the background while step 1 is already usable.
- **Sliders** (*Sliders*):
  - minimum on the leading side and maximum on the trailing side;
  - "consider supplementing a slider with a corresponding text field and stepper" for exact values;
  - give **live feedback** as the value changes;
  - label the slider and its minimum and maximum values;
  - circular sliders suit values that repeat, a possible idea for **hue** (⚠️ design option, not required).
- **Feedback** (*Feedback*): match how prominent feedback is to how important it is. Show status passively, and interrupt only for possible data loss. "Warn people when they initiate a task that can cause data loss that's unexpected and irreversible." That applies to **Delete experiment** and **Reset all data**, but not to moving a slider.
- **Make all feedback accessible:** use text plus visual cues, never color alone (*Feedback*, *Color*).

## Applied to this app
- One primary action per screen. Secondary actions are quieter.
- Every slider shows the exact value in OpenCV units, plus a human unit (°/%), with an editable numeric field.
- States to design for every screen: *loading engine*, *ready*, *processing* (subtle and non-blocking), *empty* (no photo yet), *error with recovery*, *saved*.
- Confirmations: **Delete** and **Reset all data** need explicit confirmation that names what will be lost. **Save** shows quiet success ("Saved in this browser").
- Microcopy: short, friendly and concrete. Use second person ("Move the hue slider…"). No jargon without a one-line explanation.
- Keyboard: every control can be reached and operated, with visible focus, and focus is managed sensibly between steps.
