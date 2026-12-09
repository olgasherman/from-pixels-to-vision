# Copy: From Pixels to Vision

Owner: Wren (`ux-designer-apple-hig`). Accuracy reviewer: Iris (`opencv-js-expert`). Flow and states: [`ux-flow.md`](ux-flow.md).

## How to read this file
- Every user-facing string has a **key**. Leo copies strings exactly. `{braces}` are placeholders filled by code.
- Voice: friendly, second person, short sentences, concrete. HIG *Writing*: use familiar words; define a term at first use.
- Vocabulary is fixed: pixel, channel, hue, saturation, value, rule, mask, selected. Avoid: true/false, match, threshold value. Technical words (IndexedDB, WebAssembly, Web Worker) appear **only** on the How It Works page.
- **Number format:** thousands separators from the browser locale (1,920,000). Percent with one decimal and a space before the sign: `23.4 %`. Degrees: `30°`. Channel ranges are written with an en dash: `0–255`, `0–179`.
- HSV values are OpenCV 8-bit: H 0–179, S 0–255, V 0–255. Degrees = H × 2. Percent = round(value ÷ 255 × 100). Example values (🔎 run, `docs/01` §1.4): orange BGR 0, 128, 255 = HSV 15, 255, 255; red BGR 0, 0, 255 = HSV 0, 255, 255; pink BGR 128, 128, 255 = HSV 0, 127, 255.
- No emoji. No Apple trademarks or logos in the UI.

---

## 1. Shell

| Key | String |
|---|---|
| `app.title` | From Pixels to Vision |
| `app.subtitle` | Seeing color in numbers |
| `nav.lab` | Lab |
| `nav.how` | How It Works |
| `nav.resources` | Resources |
| `nav.aria` | Main |
| `skip` | Skip to lesson |
| `stepper.aria` | Lesson steps |
| `stepper.1` | One pixel |
| `stepper.2` | Two encodings |
| `stepper.3` | H, S, V |
| `stepper.4` | The rule |
| `stepper.5` | A picture |
| `stepper.locked` | Locked |
| `stepper.locked.aria` | Step {n}: {title}, locked. Finish step {prev} first. |
| `stepper.done.aria` | Step {n}: {title}, done |
| `stepper.current.aria` | Step {n}: {title}, current |
| `stepper.currentDone.aria` | Step {n}: {title}, current, done |
| `stepper.available.aria` | Step {n}: {title}, unlocked |
| `stepper.narrow` | Step {n} of 5: {title} |
| `step.done.label` | Step done |
| `toast.close` | Close |

(The stepper marker already shows the number, so the labels carry none.)

Note for Leo (label in name): in every `stepper.*.aria` string and in `stepper.narrow`, `{title}` is the **short stepper label** (`stepper.1` to `stepper.5`, for example "The rule"), not the long `step.title.N`. The accessible name then contains the visible text. The long title stays in the step heading, `step.next` and `a11y.stepOpened`.

| `step.back` | Back |
| `step.next` | Next: {title} |
| `step.title.1` | One pixel, three numbers |
| `step.title.2` | Same color, two encodings |
| `step.title.3` | Hue, saturation, value |
| `step.title.4` | Is this pixel in the range? |
| `step.title.5` | Find a color in a picture |
| `footer.note` | Everything runs in your browser. Your pictures are never uploaded. |

## 2. Engine, processing and global states

| Key | String |
|---|---|
| `engine.loading` | Preparing the color engine… |
| `engine.ready` | The color engine is ready. |
| `engine.unavailable` | Unavailable |
| `engine.error.title` | The color engine couldn't start |
| `engine.error.body` | Step 1 still works. For the rest, check your connection and try again. |
| `engine.error.retry` | Retry |
| `engine.error.persist` | Still not working. Reload the page, or try a recent version of your browser. |
| `status.processing` | Updating… |
| `process.error` | Something went wrong while updating the picture. |
| `process.error.retry` | Try again |
| `process.error.persist` | It still didn't work. Try a smaller picture, or reload the page. |
| `field.invalid` | Enter a whole number from {min} to {max}. |

## 3. Step 1: One pixel, three numbers

| Key | String |
|---|---|
| `step1.heading` | One pixel, three numbers |
| `step1.lead` | A pixel is one tiny dot of color. Move the sliders and watch the dot change. |
| `step1.swatch.label` | Your pixel |
| `step1.channel.b` | Blue (B) |
| `step1.channel.g` | Green (G) |
| `step1.channel.r` | Red (R) |
| `step1.channel.exact` | {channel}, exact value |
| `step1.range` | 0–255 |
| `step1.readout` | Pixel (B, G, R) = ({b}, {g}, {r}) |
| `step1.rgba` | Browser (R, G, B, A) = ({r}, {g}, {b}, 255) |
| `step1.bgrNote` | Python OpenCV stores each pixel as B, G, R, so blue comes first. A web page stores it as R, G, B, A (A is opacity), and this lab shows the OpenCV order, B, G, R. |
| `step1.prompt` | Try it: set blue to 255 and green and red to 0. Which color do you get? |
| `step1.tip` | The order matters. (255, 0, 0) is blue here, not red. |
| `step1.done` | That's a pixel: three numbers, 0–255 each. |

## 4. Step 2: Same color, two encodings

| Key | String |
|---|---|
| `step2.heading` | Same color, two encodings |
| `step2.lead` | Your color is shown two ways. Change it and compare. |
| `step2.bgr.title` | BGR: how much blue, green and red |
| `step2.hsv.title` | HSV: which color, how strong, how bright |
| `step2.h` | Hue (H) |
| `step2.s` | Saturation (S) |
| `step2.v` | Value (V) |
| `step2.h.value` | H {h} (0–179) = {deg}° |
| `step2.s.value` | S {s} (0–255) = {pct} % |
| `step2.v.value` | V {v} (0–255) = {pct} % |
| `step2.changed` | changed |
| `step2.why` | BGR mixes three lights, so one color is spread over three numbers. HSV splits it up: hue is the color, saturation is how strong it is, and value is how bright it is. |
| `step2.hueUnits` | OpenCV stores hue as half-degrees, 0–179, so it fits in one byte. Multiply by 2 to get degrees. |
| `step2.prompt` | Try it: set B 0, G 0, R 255 (red) and note its HSV numbers. Then raise B and G to 128 (pink). Compared with red, how many BGR numbers differ? How many HSV numbers? |
| `step2.answer` | Two BGR numbers differ from red, but only one HSV number does. Pink is the same hue as red, just less saturated: H 0, S 127, V 255. On the way, hue jumped because you changed one channel at a time. |
| `step2.done` | Same color, two encodings. HSV keeps "which color" in one number. |

## 5. Step 3: Hue, saturation, value

| Key | String |
|---|---|
| `step3.heading` | Hue, saturation, value |
| `step3.lead` | Build a color from H, S and V. Move one slider at a time. |
| `step3.hue.label` | Hue (H) |
| `step3.hue.value` | H {h} (0–179) = {deg}° |
| `step3.hue.tip` | Slide hue from 0 to 179. You travel around the color wheel and end up near where you started. |
| `step3.sat.label` | Saturation (S) |
| `step3.sat.value` | S {s} (0–255) = {pct} % |
| `step3.sat.tip` | Pull saturation down to 0. All the color drains out, whatever the hue is. At full value you get white; lower values give gray. |
| `step3.val.label` | Value (V) |
| `step3.val.value` | V {v} (0–255) = {pct} % |
| `step3.val.tip` | Pull value down to 0. Everything turns black. |
| `step3.hint.s` | Move hue, and the next slider joins you. |
| `step3.hint.v` | Move saturation, and the last slider joins you. |
| `step3.new` | New |
| `step3.reveal.s` | Saturation slider added. |
| `step3.reveal.v` | Value slider added. |
| `step3.bgr` | Same color in BGR: ({b}, {g}, {r}) |
| `step3.gray` | Good to know: white, gray and black have no real hue. When OpenCV converts a gray pixel to HSV, it gives H 0, the same as red, so hue alone can't tell them apart. Saturation can: grays have S 0. |
| `step3.done` | Hue picks the color. Saturation and value change how strong and how bright it is. |

Slider ends: hue `0` and `179`; saturation and value `0` and `255`.

## 6. Step 4: Is this pixel in the range?

| Key | String |
|---|---|
| `step4.heading` | Is this pixel in the range? |
| `step4.lead` | A rule gives a minimum and a maximum for H, S and V. A pixel is selected only if all three are inside. The min and max count as inside. |
| `step4.panel.pixel` | Pixel data |
| `step4.panel.rule` | Rule |
| `step4.panel.result` | Result |
| `step4.panel.rule.note` | You change this |
| `step4.connector.1` | compared with |
| `step4.connector.2` | gives |
| `step4.rule.summary` | Saturation {smin}–{smax}, value {vmin}–{vmax} |
| `step4.result.sentence.selected` | This pixel gives 255 (selected). |
| `step4.result.sentence.not` | This pixel gives 0 (not selected). |

(The panel number is a badge drawn by the layout, so the titles carry none.)
| `step4.pixel.note` | This pixel never changes. Only the rule does. |
| `step4.pixel.bgr` | BGR (0–255): {b}, {g}, {r} |
| `step4.pixel.hsv` | HSV: H {h} (0–179), S {s} (0–255), V {v} (0–255) |
| `step4.rule.hue` | Hue |
| `step4.rule.min` | Min {channel} |
| `step4.rule.max` | Max {channel} |

| `step4.rule.more` | Also limit saturation and value |
| `step4.rule.sat` | Saturation |
| `step4.rule.val` | Value |
| `step4.check.pass` | {channel}: {value} is in {min}–{max}. Pass. |
| `step4.check.fail` | {channel}: {value} is not in {min}–{max}. Fail. |
| `step4.check.passWrap` | Hue: {value} is {min} or more, or {max} or less. Pass. |
| `step4.check.failWrap` | Hue: {value} is not {min} or more, and not {max} or less. Fail. |
| `step4.result.selected` | 255 · Selected |
| `step4.result.notSelected` | 0 · Not selected |
| `step4.result.why.selected` | All three checks pass, so the mask pixel is 255 (white). |
| `step4.result.why.not` | At least one check fails, so the mask pixel is 0 (black). |
| `step4.result.aria.selected` | Selected, 255 |
| `step4.result.aria.not` | Not selected, 0 |
| `step4.prompt.start` | Move the upper hue below 15. |
| `step4.tip.first` | The pixel's hue, 15, is between 0 and 30, so the rule says yes. The min and max count as inside. |
| `step4.prompt.back` | Now change the rule so the pixel is selected again. |
| `step4.done` | That's thresholding: a yes or no, 255 or 0. Next, the same rule runs on every pixel of a picture. |

Sentence case (m5): `{channel}` in `step4.rule.min` and `step4.rule.max` must be lowercase, so the labels read "Min hue" and "Max saturation", not "Min Hue". The copy is already correct; this is a Leo code issue (lowercase the channel name before filling the string).

Shared rule notes (steps 4 and 5):

| Key | String |
|---|---|
| `rule.wrapOn` | Wrap is on: this selects hues from {min} to 179 and from 0 to {max}. |
| `rule.minAboveMax` | Min is above max, so no value can pass. |
| `tip.wrap` | Tip: red sits at both ends of the hue range, near 0 and near 179. Set min hue above max hue, for example min 170 and max 10, and the range wraps around to select red. Raise min saturation too, or white and gray are selected as well. |

## 7. Step 5: Find a color in a picture

| Key | String |
|---|---|
| `step5.heading` | Find a color in a picture |
| `step5.lead` | The same rule now runs on every pixel. White in the mask means selected. |
| `step5.source.title` | Choose a picture |
| `step5.source.another` | Choose another picture |
| `step5.upload` | Upload JPG or PNG |
| `step5.sample.1` | Use sample: Fruit table |
| `step5.sample.2` | Use sample: Autumn garden |
| `step5.samplesNote` | Sample scenes are generated pictures, not camera photos. |
| `step5.privacy` | Your picture stays on this device. Nothing is uploaded. |
| `step5.empty` | Choose a picture to begin. |
| `step5.reading` | Reading your picture… |
| `step5.resized` | Large picture: it is processed at {w} × {h} pixels. If you save it, the original file is kept. |
| `step5.rule.title` | Rule |
| `step5.rule.hue` | Hue (H, 0–179) |
| `step5.rule.sat` | Saturation (S, 0–255) |
| `step5.rule.val` | Value (V, 0–255) |
| `step5.panel.original` | Original |
| `step5.panel.mask` | Mask |
| `step5.panel.isolated` | Isolated colors |
| `step5.caption.original` | Your picture. |
| `step5.caption.mask` | White (255) is selected. Black (0) is not selected. |
| `step5.caption.isolated` | Selected pixels keep their color. The checkerboard shows removed pixels. |
| `step5.alt.original` | Original picture, {w} by {h} pixels |
| `step5.alt.mask` | Mask: {pct} % of pixels selected |
| `step5.alt.isolated` | Isolated colors: {pct} % of pixels kept, the rest transparent |
| `step5.stats.count` | Selected: {n} of {total} pixels |
| `step5.stats.pct` | {pct} % of the picture |
| `step5.stats.aria` | Selected {n} of {total} pixels, {pct} percent. |
| `step5.prompt.upload` | Narrow the hue range to find one color. |
| `step5.prompt.sample` | The rule is set to find one color. Move the hue range to find another. |
| `step5.zero` | No pixels are selected. Widen the hue, saturation or value range. |
| `step5.all` | Every pixel is selected. Narrow the ranges to pick out one color. |
| `step5.done` | You found a color by rule. Coverage is selected pixels divided by all pixels. |

Upload errors:

| Key | String |
|---|---|
| `upload.error.type` | That file isn't a JPG or PNG. Choose a .jpg, .jpeg or .png file. |
| `upload.error.read` | That picture couldn't be opened. Try another JPG or PNG. |
| `upload.error.size` | That file is larger than {mb} MB. Try a smaller picture. |

(⚠️ The {mb} limit, proposed 25, is an assumption. Leo and Quinn to confirm against real phone photos; the 1600 px scaling is what protects memory.)

## 8. Save, list, restore, delete, reset

| Key | String |
|---|---|
| `save.title` | Save this experiment |
| `save.name.label` | Name |
| `save.name.placeholder` | Orange ball, outdoors |
| `save.name.fallback` | Untitled experiment |
| `save.button` | Save experiment |
| `save.saving` | Saving… |
| `save.where` | Experiments are stored only in this browser on this device. Clearing site data removes them. Your browser may also remove them if space runs low, when a private window closes, or (in Safari) after about a week of not using the app. |
| `save.done` | Saved "{name}" to this browser. |
| `save.justSaved` | Just saved |
| `list.title` | Saved experiments |
| `list.empty` | No saved experiments yet. Find a color in a picture, then choose Save experiment. |
| `list.item.meta` | {date} · {pct} % selected |
| `list.item.count` | {n} of {total} pixels |
| `list.item.thresholds` | H {hmin}–{hmax} · S {smin}–{smax} · V {vmin}–{vmax} |
| `list.item.wrap` | (wraps) |
| `list.restore` | Restore |
| `list.restore.aria` | Restore {name} |
| `list.delete` | Delete |
| `list.delete.aria` | Delete {name} |
| `list.reset` | Reset app data… |
| `list.error` | Saved experiments couldn't be loaded. |
| `list.error.retry` | Try again |
| `restore.done` | Restored "{name}". |
| `restore.error` | That experiment couldn't be opened. |
| `delete.done` | Deleted "{name}". |
| `delete.error` | That experiment couldn't be deleted. Try again. |
| `reset.done` | All saved experiments were deleted. |
| `reset.error` | App data couldn't be reset. Try again. |

Storage states:

| Key | String |
|---|---|
| `storage.unavailable` | Saving isn't available in this browser window. You can still explore; your work just won't be kept. |
| `storage.quota` | There isn't enough storage space to save this picture. Delete an older experiment and try again. |
| `storage.blocked` | Close other tabs with this lesson open to finish updating. |
| `storage.blocked.retry` | Try again |
| `storage.resetBlocked` | Another tab with this lesson is open. The reset will finish when you close it. |
| `storage.version` | This lesson was updated in another tab. Reload this page to keep saving. |
| `storage.version.reload` | Reload |
| `storage.saveError` | The experiment couldn't be saved. Try again. |

Mapping notes for Leo:
- The storage error code `invalid` maps to `storage.saveError`. Never show the module's English `err.message`. Every other unknown code also maps to `storage.saveError`.
- `storage.resetBlocked` is shown when **Reset** is blocked, instead of `storage.blocked` (which says "updating"). It has **no action button**. The reset stays pending and finishes by itself when the other tab closes, and then the banner clears and the list shows `list.empty`. A "Try again" button would call `refreshList`, not Reset, so it would mislead. Use `role="status"`, and keep `storage.blocked` plus `storage.blocked.retry` for blocked upgrades and list loading.

## 9. Dialogs (HIG *Alerts*)

Rules applied: Cancel is always titled "Cancel", always on the leading side. Initial focus goes to Cancel (orchestrator decision, resolves V-20). Button titles are one or two verbs. No Yes, No or OK. Escape or a click outside = Cancel.

| Key | String |
|---|---|
| `dialog.delete.title` | Delete "{name}"? |
| `dialog.delete.body` | The picture and its settings will be removed from this browser. This can't be undone. |
| `dialog.delete.cancel` | Cancel |
| `dialog.delete.confirm` | Delete |
| `dialog.reset.title` | Reset app data? |
| `dialog.reset.body.one` | The 1 saved experiment and its picture will be removed from this browser. This can't be undone. |
| `dialog.reset.body.many` | All {n} saved experiments and their pictures will be removed from this browser. This can't be undone. |
| `dialog.reset.cancel` | Cancel |
| `dialog.reset.confirm` | Reset data |

Focus and buttons (orchestrator decision, resolves V-20): **initial focus is on Cancel** (the WAI-ARIA alertdialog pattern: focus the least destructive action). **Enter never triggers the destructive action**: neither dialog has a default or submit button, so the confirm button runs only when it has been focused with Tab and then pressed. Tab order: Cancel, then the confirm button. The confirm buttons are red, with the destructive style (word plus icon, never color alone). Lesson progress isn't stored, so reset does not affect the lesson.

## 10. Accessibility strings

| Key | String |
|---|---|
| `a11y.stepOpened` | Step {n} of 5: {title}. |
| `a11y.stepUnlocked` | Step {n} unlocked: {title}. |
| `a11y.nextReady` | You can continue to the next step. |
| `a11y.swatch` | Color swatch: blue {b}, green {g}, red {r} |
| `a11y.valuetext.b` | Blue {v} |
| `a11y.valuetext.g` | Green {v} |
| `a11y.valuetext.r` | Red {v} |
| `a11y.valuetext.h` | Hue {h}, {deg} degrees |
| `a11y.valuetext.s` | Saturation {s}, {pct} percent |
| `a11y.valuetext.v` | Value {v}, {pct} percent |
| `a11y.valuetext.minH` | Minimum hue {h}, {deg} degrees |
| `a11y.valuetext.maxH` | Maximum hue {h}, {deg} degrees |
| `a11y.valuetext.minS` | Minimum saturation {s}, {pct} percent |
| `a11y.valuetext.maxS` | Maximum saturation {s}, {pct} percent |
| `a11y.valuetext.minV` | Minimum value {v}, {pct} percent |
| `a11y.valuetext.maxV` | Maximum value {v}, {pct} percent |
| `a11y.pass` | Pass |
| `a11y.fail` | Fail |
| `a11y.externalLink` | (opens in a new tab) |

---

## 11. How It Works page

Page title: **How it works**. `<title>`: How it works · From Pixels to Vision. Accuracy: `docs/01`–`03`; Iris to review.

**Lead:** This lab runs in your browser. It uses four ideas: OpenCV.js to work with color, WebAssembly to run it fast, a Web Worker to keep the page smooth, and IndexedDB to keep your saved experiments. Your pictures never leave your device.

### What happens to a picture
1. Your browser reads the picture as pixels. Each pixel is four numbers: red, green, blue and opacity (RGBA).
2. OpenCV drops the opacity and converts each pixel from RGB to HSV.
3. It checks every pixel against your rule: is hue, saturation and value between your minimum and maximum? Selected pixels become 255 in the mask. All others become 0.
4. It keeps the original color where the mask is 255. That is the "isolated colors" picture.
5. It counts the 255s and divides by the number of pixels. That is the percentage selected.

Red is a special case. Its hue sits at both ends of the scale, so a red rule needs two checks combined with "or". That is what wrap does when min hue is above max hue.

### OpenCV.js
OpenCV is a widely used library for computer vision. OpenCV.js is a version of it built for web pages. This lab uses version 4.13.0. It does the color conversions, the in-range checks that make the mask, and the pixel counting.

Python tutorials show colors as B, G, R. Browsers hand over R, G, B, A. This lab converts carefully so the B, G, R numbers are in the same order OpenCV in Python uses, and HSV is computed from the right channel order. In 8-bit images, hue runs from 0 to 179 (half-degrees), and saturation and value run from 0 to 255.

### WebAssembly
OpenCV is written in C++. WebAssembly is a compact format that lets browsers run code like that safely, inside the browser's sandbox, at close to native speed. OpenCV.js comes as one file of about 10.5 MiB with the WebAssembly inside it, so the browser downloads a single file.

### Web Workers
Heavy work can freeze a page. A Web Worker is a background thread that does work without blocking the page. This lab starts one worker when the page opens and loads OpenCV there, once. The page sends pixels to the worker and gets masks and counts back, so sliders stay smooth. If you drag quickly, only the newest result is shown.

That is why step 2 onward may say "Preparing the color engine…" for a moment while OpenCV starts.

### IndexedDB
IndexedDB is a database built into your browser. Nothing is saved until you press **Save experiment**. Then the lab stores the original picture file, your six range numbers, a name, the date and the coverage. You can restore an experiment, delete it, or reset all app data.

Saved experiments stay in this browser on this device. There is no account and no server copy. Clearing your site data removes them. Your browser may also remove them if space runs low, when a private window closes, or (in Safari) after about a week of not using the app, so don't treat this as a backup of your only copy of a picture.

### Privacy
There is no backend, no sign-in, no tracking and no AI service. The sample scenes are generated pictures, not camera photos.

Link: **Back to the lab** (to the lesson). Link: **More to read** (to the Resources page).

## 12. Resources page

Page title: **Resources**. `<title>`: Resources · From Pixels to Vision. Lead: `Go deeper with the official docs and the project links.` External links open in a new tab; append the visually hidden text `a11y.externalLink`. Use `rel="noopener noreferrer"`. The string has no leading space on purpose. Leo's code must add the separating space (for example a `" "` text node before the hidden span), so the name reads "guide (opens in a new tab)" and not "guide(opens...". This is a code fix, not a copy change.

### OpenCV
| Link text | URL | One-line description |
|---|---|---|
| OpenCV 4.13.0 documentation | https://docs.opencv.org/4.13.0/ | The official docs for the OpenCV version this lab uses. |
| OpenCV.js tutorials | https://docs.opencv.org/4.13.0/d5/d10/tutorial_js_root.html | Official tutorials for using OpenCV in the browser. |
| Changing colorspaces | https://docs.opencv.org/4.13.0/db/d64/tutorial_js_colorspaces.html | Converts colors and picks a range with inRange, the same idea as steps 4 and 5. |

### In the browser
| Link text | URL | One-line description |
|---|---|---|
| WebAssembly (MDN) | https://developer.mozilla.org/en-US/docs/WebAssembly | What WebAssembly is and how browsers run it. |
| Web Workers API (MDN) | https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API | How background threads keep a page responsive. |
| IndexedDB API (MDN) | https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API | The browser database that holds saved experiments. |

### Design and publishing
| Link text | URL | One-line description |
|---|---|---|
| Human Interface Guidelines | https://developer.apple.com/design/human-interface-guidelines | Design guidance that inspired this lab's layout and wording. |
| Netlify docs | https://docs.netlify.com/ | How static sites like this one are published. |

### This project
| Link text | URL | One-line description |
|---|---|---|
| Source code on GitHub | https://github.com/olgasherman/from-pixels-to-vision | The code for this lab. |
| Professor's guide | https://cvfinal-doc-scanner.netlify.app/guide/ | (none: link text only, no description) |

Note for Leo: the Human Interface Guidelines link text avoids the "Apple" name in the UI (project rule from the `apple-hig-interaction` skill). The URL itself is given by the user and kept as is.

---

## 13. Words to avoid and why

| Avoid | Use | Reason |
|---|---|---|
| true / false | selected / not selected | Fixed vocabulary |
| match, mismatch | pass, fail (per check); selected (overall) | Fixed vocabulary |
| threshold value | rule, range | Fixed vocabulary |
| OK, Yes, No | A verb that names the result | HIG *Alerts* |
| IndexedDB, Blob, Wasm, worker (outside How It Works) | "this browser", "color engine" | HIG *Inclusion*: don't use specialized terms without defining them |
| camera photo (for samples) | generated picture | Samples are generated by a script (`docs/decisions.md`) |
