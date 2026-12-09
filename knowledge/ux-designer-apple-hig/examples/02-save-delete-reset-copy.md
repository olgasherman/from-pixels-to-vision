# Example 02: microcopy and confirmations for Save, Restore, Delete and Reset

> **UNTESTED: design documentation.** It follows Apple HIG *Alerts*, *Feedback* and *Writing*; the quotes are in `../docs/02-hig-feedback-alerts-writing.md`. The storage behavior it describes (explicit save only, delete, reset-all, a quota error) is tested in `indexeddb-expert` examples 01–03.

## Principles
1. **Nothing is saved automatically.** The only way in is the **Save** button in step 5 (project rule; `docs/03`).
2. **Confirm only data loss that can't be undone.** HIG *Alerts*: "when people take an uncommon destructive action that they can't undo, it's important to display an alert". The app has no undo, so Delete and Reset all are confirmed. Saving and restoring get quiet inline feedback (HIG *Feedback*: status "in a passive way").
3. Button titles are **one or two verbs** describing the result. "Cancel" is always titled "Cancel". HIG *Alerts*: "you don't want to make a Cancel button the default button".
4. **No destructive styling on the confirming button** when the person deliberately chose the action. HIG's Empty Trash example: the button "performs the person's original intent". For **Reset all**, which removes everything, make **no button the default**, so Return can't confirm it by reflex. HIG: "avoid making any button the default button" to encourage reading.
5. Say what is lost, in plain words and complete sentences.

## Copy table
| Moment | Pattern | Copy |
|---|---|---|
| Save (name field placeholder) | Inline field + button | Placeholder: *"Orange ball, outdoors"* · Button: **Save experiment** |
| Saved | Inline, non-blocking status (polite live region), fades after ~4 s and stays in the list | *"Saved "Orange ball, outdoors" to this browser."* |
| Where saves live (first save only) | One-line note | *"Experiments are stored only in this browser on this device. Clearing site data removes them."* |
| Restore | No confirmation; return to step 5 with the image and sliders set | *"Restored "Orange ball, outdoors"."* |
| Delete one | **Confirmation dialog** | Title: **Delete "Orange ball, outdoors"?** · Body: *"The photo and its settings will be removed from this browser. This can't be undone."* · Buttons: **Cancel** / **Delete** (Delete is the default, on the trailing side; not destructive-styled, because the person chose it) |
| Reset all | **Confirmation dialog** | Title: **Delete all saved experiments?** · Body: *"All 3 experiments and their photos will be removed from this browser. This can't be undone."* · Buttons: **Cancel** / **Delete all** (**no default button**) |
| After reset | Inline status | *"All saved experiments were deleted."* The empty list state follows |
| Empty list | Empty state | *"No saved experiments yet. Find a color in a photo, then choose Save experiment."* |
| Storage full (`QuotaExceededError`) | Inline error next to Save | *"There isn't enough storage space to save this photo. Delete an older experiment and try again."* |
| Storage unavailable (e.g. some private modes) | Inline error, Save disabled with a reason | *"Saving isn't available in this browser window. You can still explore; your work just won't be kept."* |
| Upgrade blocked (another tab) | Banner | *"Close other tabs with this lesson open to finish updating."* |

## What we don't do
- No "Are you sure?" on Save or Restore.
- No "Yes" / "No" buttons (HIG *Alerts*: avoid them).
- No "OK" buttons. No jargon ("IndexedDB", "Blob", "transaction") in the UI.
- No auto-save and no undo stack (out of scope; logged as a future idea).
