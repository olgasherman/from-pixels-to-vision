# HIG feedback, alerts and writing: saves, deletes, errors and microcopy

Reference note for Wren.

## Sources
| Source | Official URL | How it was read |
|---|---|---|
| HIG Feedback | <https://developer.apple.com/design/human-interface-guidelines/feedback> | Apple JSON content endpoint |
| HIG Alerts | <https://developer.apple.com/design/human-interface-guidelines/alerts> | same |
| HIG Writing | <https://developer.apple.com/design/human-interface-guidelines/writing> | same |
| HIG Inclusion | <https://developer.apple.com/design/human-interface-guidelines/inclusion> | same |
| HIG Accessibility | <https://developer.apple.com/design/human-interface-guidelines/accessibility> | same |

## Feedback (✅)
- "match the significance of the information to the way it's delivered … display status information in a passive way". → "Saved …" is an inline status, not a dialog.
- "Warn people when they initiate a task that can cause data loss that's unexpected and irreversible … don't warn people when data loss is the expected result of their action."

## Alerts (✅)
- "Use alerts sparingly."
- "Avoid displaying alerts for common, undoable actions, even when they're destructive … when people take an uncommon destructive action that they can't undo, it's important to display an alert". The app has no undo, so it confirms Delete and Reset all.
- Button titles: "Aim for a one- or two-word title that describes the result … Prefer verbs". "Always use 'Cancel' to title a button that cancels the alert's action." Avoid "Yes" and "No".
- "you don't want to make a Cancel button the default button. If you want to encourage people to read an alert … avoid making any button the default button." → Reset all has no default button.
- "Use the destructive style to identify a button that performs a destructive action people didn't deliberately choose." When people chose it (the Empty Trash example), the confirming button is **not** destructive-styled.
- Placement: the default button on the trailing side; Cancel on the leading side.

## Writing and inclusion (✅)
- Writing: "Determine your app's voice … What types of words are familiar to people using your app?" The audience is first-year CV students, so use friendly, precise language.
- Inclusion: "Avoid using specialized or technical terms without defining them." → Define *hue*, *saturation*, *value*, *mask* at first use. Never show "IndexedDB", "Blob" or "Wasm" in the UI.
- Accessibility: "Convey information with more than color alone." Results are text plus color.

## Applied
See `../examples/02-save-delete-reset-copy.md` (copy table) and `../examples/01-step-4-flow-spec.md` (result labels "255 · Selected" / "0 · Not selected").
