# Copy: From Pixels to Vision (V3)

Owner: Wren (`ux-designer-apple-hig`). Accuracy reviewer: Iris (`opencv-js-expert`). Flow and states: [`ux-flow.md`](ux-flow.md) (V3 section first).

## How to read this file
- Every user-facing string has a **key**. Leo copies strings exactly. `{braces}` are placeholders filled by code.
- Format: one row per string, `| \`key\` | text |`. `tools/sync-copy.mjs` reads only those rows (it has no `--check` option; it regenerates `site/js/steps/copy.js`). Run `node tools/sync-copy.mjs` after any edit. A later row with the same key would win, so every key appears once.
- **Retired** V1 keys are moved to section 14 and kept, so old code and tests still resolve until Leo removes them. Do not use them in new code.
- Voice: friendly, second person, short sentences. Define a term at first use.
- Vocabulary: pixel, channel, hue, saturation, value, rule, mask, selected. V3 also allows "matches / does not match your rule" in stages 4 and 5. Avoid: true/false, threshold value. Technical words (IndexedDB, WebAssembly, Web Worker) appear only on How It Works.
- **Number format:** thousands separators from the browser locale (1,920,000). Percent with one decimal and a space before the sign: `23.4 %`. Degrees: `30°`. Ranges use an en dash: `0–255`, `0–179`.
- HSV values are OpenCV 8-bit: H 0–179, S 0–255, V 0–255. Degrees = H × 2. Percent = round(value ÷ 255 × 100). Verified numbers: `docs/reviews/iris-v3-numbers.md`.
- Facts every string must respect: OpenCV is a computer vision library with Python bindings; it conventionally lists color images as B, G, R. Browser canvas pixel data is RGBA, where A is alpha (opacity). Hue is 0–179 because 8-bit images store each number in one byte, so the 0–360° circle is halved. The mask is a yes-or-no record of a rule; it is never described as a grayscale conversion.
- No emoji. No Apple trademarks or logos.

---

## 1. Shell and navigation

| Key | String |
|---|---|
| `app.title` | From Pixels to Vision |
| `app.subtitle` | From numbers to color |
| `nav.lab` | Lab |
| `nav.how` | How It Works |
| `nav.resources` | Resources |
| `nav.aria` | Main |
| `skip` | Skip to lesson |
| `stage.nav.aria` | Lesson stages |
| `stage.1` | BGR |
| `stage.2` | Compare |
| `stage.3` | HSV |
| `stage.4` | Mask |
| `stage.5` | Picture |
| `stage.aria` | Stage {n} {title} |
| `stage.current.aria` | Stage {n} {title}, current |
| `stage.done.aria` | Stage {n} {title}, done |
| `stage.currentDone.aria` | Stage {n} {title}, current, done |
| `stage.back` | Back |
| `stage.next` | Next |
| `stage.back.aria` | Back to stage {n}: {title} |
| `stage.next.aria` | Next: stage {n}, {title} |
| `try.label` | Try it |
| `toast.close` | Close |
| `footer.note` | Everything runs in your browser. Your pictures are never uploaded. |

Note for Leo: `{title}` in the `stage.*.aria` strings is the short label (`stage.1` to `stage.5`). The visible text of a stage button is "1 BGR" (number, one space, label). WCAG 2.5.3 Label in Name wants the accessible name to contain that exact text, so the name is "Stage 1 BGR" (no colon: "Stage 1: BGR" does not contain "1 BGR"). Changed in the V3 review (`docs/reviews/wren-on-v3-build.md` W-03). Keep a real space between the number and the label in the visible text.

## 2. Engine, processing and global states

| Key | String |
|---|---|
| `engine.loading` | Preparing the color engine… |
| `engine.ready` | The color engine is ready. |
| `engine.unavailable` | Unavailable |
| `engine.error.title` | The color engine couldn't start |
| `engine.error.body` | Stage 1 still works. For the rest, check your connection and try again. |
| `engine.error.retry` | Retry |
| `engine.error.persist` | Still not working. Reload the page, or try a recent version of your browser. |
| `status.processing` | Updating… |
| `process.error` | Something went wrong while updating the picture. |
| `process.error.retry` | Try again |
| `process.error.persist` | It still didn't work. Try a smaller picture, or reload the page. |
| `field.invalid` | Enter a whole number from {min} to {max}. |

## 3. Stage 1: One pixel, three numbers

| Key | String |
|---|---|
| `step1.heading` | One pixel, three numbers |
| `step1.lead` | This rectangle represents one enlarged pixel. Move a slider and watch its color change. |
| `step1.swatch.label` | Your pixel |
| `step1.channel.b` | Blue (B) |
| `step1.channel.g` | Green (G) |
| `step1.channel.r` | Red (R) |
| `step1.channel.exact` | {channel}, exact value |
| `step1.range` | 0–255 |
| `step1.readout` | BGR = ({b}, {g}, {r}) |
| `step1.try` | Set B = 255, G = 0, R = 0. What color do you see? |
| `step1.q.bgr` | Why BGR rather than RGB? |
| `step1.a.bgr` | OpenCV is a computer vision library with Python bindings. By convention it lists the three numbers of a color image in the order blue, green, red. So (255, 0, 0) is blue here, not red. |
| `step1.q.rgba` | What is RGBA? |
| `step1.a.rgba` | A web page's canvas gives each pixel as four numbers: red, green, blue and alpha. Alpha is opacity, and 255 means fully opaque. |
| `step1.rgba` | Browser (R, G, B, A) = ({r}, {g}, {b}, 255) |

## 4. Stage 2: Same color, two encodings

| Key | String |
|---|---|
| `step2.heading` | Same color, two encodings |
| `step2.lead` | HSV represents the same color using three different numbers. |
| `step2.bgr.title` | BGR: blue, green, red |
| `step2.hsv.title` | HSV: the same color |
| `step2.h` | Hue |
| `step2.h.desc` | color family |
| `step2.h.range` | 0–179 |
| `step2.s` | Saturation |
| `step2.s.desc` | vivid or muted |
| `step2.s.range` | 0–255 |
| `step2.v` | Value |
| `step2.v.desc` | brightness |
| `step2.v.range` | 0–255 |
| `step2.preset.red` | Pure red |
| `step2.preset.pink` | Pink |
| `step2.preset.red.aria` | Set the color to pure red, BGR 0, 0, 255 |
| `step2.preset.pink.aria` | Set the color to pink, BGR 128, 128, 255 |
| `step2.try` | Compare pure red, BGR (0, 0, 255), with pink, BGR (128, 128, 255). Which HSV number changes? |
| `step2.q.discovery` | Show the discovery |
| `step2.a.discovery` | Two BGR numbers change (blue and green), but only Saturation changes in HSV. Hue and Value stay the same. Both colors belong to the same color family. |
| `step2.q.hue` | Why does Hue go from 0 to 179? |
| `step2.a.hue` | Hue is a position on a 0–360° color circle. An 8-bit image stores each number in one byte, so OpenCV halves hue to fit: 0–179 stands for 0°–358°. Multiply by 2 to get degrees. |

## 5. Stage 3: Build a color with HSV

| Key | String |
|---|---|
| `step3.heading` | Build a color with HSV |
| `step3.lead` | Change one slider at a time. Keep the other two fixed and observe the pixel. |
| `step3.hue.label` | Hue (color family) |
| `step3.hue.value` | H {h} (0–179) = {deg}° |
| `step3.sat.label` | Saturation (vivid or muted) |
| `step3.sat.value` | S {s} (0–255) = {pct} % |
| `step3.val.label` | Value (brightness) |
| `step3.val.value` | V {v} (0–255) = {pct} % |
| `step3.bgr` | BGR = ({b}, {g}, {r}) |
| `step3.try` | Keep H = 60 and V = 192. Move S from 255 to 128 to 0. What changes? Next, restore S and move V toward zero. |
| `step3.reset` | Reset to starting values |
| `step3.reset.done` | Starting values restored: hue 60, saturation 255, value 192. |
| `step3.q.gray` | Do white, gray and black have a Hue? |
| `step3.a.gray` | Not a meaningful one. When Saturation is 0, the color is white, gray or black, whatever the hue. OpenCV reports H 0 for them, the same number as red, so hue alone can't tell them apart. Saturation and Value can. |
| `step3.q.sat50` | What happens to Saturation at 50 % brightness? |
| `step3.a.sat50` | Press the button, then move S from 255 to 128 to 0. At zero Saturation the color is gray (128, 128, 128), darker than the gray you saw at Value 192, because Value is only 128. |
| `step3.sat50.set` | Set H 60, V 128 |
| `step3.sat50.done` | Set hue 60 and value 128. |

Slider ends: hue `0` and `179`; saturation and value `0` and `255`.

Decision D10: all three sliders show on arrival (wireframe p. 3). `step3.lead` and `step3.try` keep the wireframe wording unchanged: they already read correctly with three sliders visible, and TRY IT's order (Saturation first, then Value) is the one-at-a-time introduction. The hint, "Show all three sliders" button, "New" tags and reveal announcements are retired (section 14).

## 6. Stage 4: Creating a mask

| Key | String |
|---|---|
| `step4.heading` | Creating a mask |
| `step4.lead` | You want to find green pixels in a photograph. First, decide whether one pixel counts as green. |
| `step4.panel.pixel` | Fixed pixel |
| `step4.panel.rule` | Your green rule |
| `step4.panel.result` | Mask |
| `step4.pixel.hsv` | Hue = {h}, Saturation = {s}, Value = {v} |
| `step4.pixel.note` | This color does not change. |
| `step4.rule.hue` | Hue |
| `step4.rule.sat` | Saturation |
| `step4.rule.val` | Value |
| `step4.rule.min` | Min {channel} |
| `step4.rule.max` | Max {channel} |
| `step4.rule.accepts` | Accepted hues: {min}–{max}, both ends included |
| `step4.rule.unrestricted` | Saturation and Value: unrestricted |
| `step4.rule.summary` | Saturation {smin}–{smax}, value {vmin}–{vmax} |
| `step4.rule.more` | Optional Saturation and Value limits |
| `step4.check.pass` | {channel}: {value} is in {min}–{max}. Pass. |
| `step4.check.fail` | {channel}: {value} is not in {min}–{max}. Fail. |
| `step4.check.passWrap` | Hue: {value} is {min} or more, or {max} or less. Pass. |
| `step4.check.failWrap` | Hue: {value} is not {min} or more, and not {max} or less. Fail. |
| `step4.check.empty` | {channel}: min {min} is above max {max}, so no value passes. Fail. |
| `step4.mask.yes` | 255 · Matches your rule |
| `step4.mask.no` | 0 · Does not match your rule |
| `step4.mask.in` | Hue {h} is inside {min}–{max}. |
| `step4.mask.out` | Hue {h} is outside {min}–{max}. |
| `step4.mask.inWrap` | Hue {h} is {min} or more, or {max} or less. |
| `step4.mask.outWrap` | Hue {h} is not {min} or more, and not {max} or less. |
| `step4.mask.otherFail` | Hue {h} is inside {min}–{max}, but {channel} {value} is outside {lo}–{hi}. |
| `step4.mask.otherFailWrap` | Hue {h} is {min} or more, or {max} or less, but {channel} {value} is outside {lo}–{hi}. |
| `step4.mask.emptyFail` | Hue {h} is inside {min}–{max}, but the {channel} range is empty: min {lo} is above max {hi}. |
| `step4.mask.aria.yes` | This pixel matches your rule. Mask is white, 255. |
| `step4.mask.aria.no` | This pixel does not match your rule. Mask is black, 0. |
| `step4.try` | Move Min hue to 65. Does the mask turn black? Then restore 45. |
| `step4.mask.caption` | White = match. Black = no match. |
| `step4.mask.explain` | White (255) means the pixel matches your rule. Black (0) means it does not. We call this black-and-white record a mask: one yes-or-no answer per pixel. Later we use it to pick out matching pixels in a picture. |

Shared rule strings (stages 4 and 5):

| Key | String |
|---|---|
| `rule.reset` | Reset rule |
| `rule.reset.done` | Rule reset: hue 45–75, saturation and value 0–255. |
| `rule.wrapOn` | Wrap is on: this selects hues from {min} to 179 and from 0 to {max}. |
| `rule.minAboveMax` | Min is above max, so no value can pass. |
| `rule.q.wrap` | Can the minimum hue be above the maximum? |
| `rule.a.wrap` | Yes. Red sits at both ends of the hue scale, near 0 and near 179. When the minimum is above the maximum, the rule accepts hues from the minimum up to 179, and from 0 up to the maximum. Raise Min Saturation too, or white, gray and black are selected as well. |

Note: `{channel}` in `step4.rule.min` and `.max` is lowercase ("Min hue"). In `step4.mask.otherFail` and the check lines it is the capitalized name.

## 7. Stage 5: From one pixel to a picture

| Key | String |
|---|---|
| `step5.heading` | From one pixel to a picture |
| `step5.lead` | How much of this picture matches your green rule? Apply the same test to every pixel. |
| `step5.source.title` | Choose a picture |
| `step5.source.another` | Choose another picture |
| `step5.upload` | Upload photo |
| `step5.sample.1` | Fruit table |
| `step5.sample.2` | Autumn garden |
| `step5.samplesNote` | Sample scenes are generated pictures, not camera photos. |
| `step5.privacy` | Your picture stays on this device. Nothing is uploaded. |
| `step5.empty` | Choose a picture to begin. |
| `step5.reading` | Reading your picture… |
| `step5.resized` | Large picture: it is processed at {w} × {h} pixels. If you save it, the original file is kept. |
| `step5.rule.title` | Your green rule |
| `step5.rule.hue` | Hue (H, 0–179) |
| `step5.rule.sat` | Saturation (S, 0–255) |
| `step5.rule.val` | Value (V, 0–255) |
| `step5.panel.original` | Original |
| `step5.panel.mask` | Mask |
| `step5.panel.isolated` | Isolated colors |
| `step5.caption.original` | The input picture. |
| `step5.caption.mask` | White = match. Black = no match. |
| `step5.caption.isolated` | Only matching pixels keep their color. The checkerboard shows removed pixels. |
| `step5.alt.original` | Original picture, {w} by {h} pixels |
| `step5.alt.mask` | Mask: {pct} % of pixels match your rule |
| `step5.alt.isolated` | Isolated colors: {pct} % of pixels kept, the rest transparent |
| `step5.stats.pct` | {pct} % selected |
| `step5.stats.count` | {n} of {total} pixels |
| `step5.stats.note` | Share of pixels that match your rule. It is not a confidence score. |
| `step5.stats.aria` | {pct} percent selected, {n} of {total} pixels. |
| `step5.zero` | No pixels are selected. Widen the hue, saturation or value range. |
| `step5.all` | Every pixel is selected. Narrow the ranges to pick out one color. |
| `exp.1.q` | Why are unwanted pixels sometimes selected? |
| `exp.1.a` | Nearly gray pixels have almost no color, so their hue is unreliable. Some land inside your hue range. Press the button and watch the speckle leave the mask. |
| `exp.1.set` | Default rule with Min Saturation 60 |
| `exp.2.q` | Does brightness matter? |
| `exp.2.a` | Press the button. The shaded part of each green fruit, about two thirds of it, leaves the mask, but the wall speckle stays. Compare the masks, not only the percentages. |
| `exp.2.set` | Default rule with Min Value 150 |
| `exp.3.q` | Does the same rule work on another picture? |
| `exp.3.a` | Choose Autumn garden above. Your rule stays the same, and the picture changes. |
| `exp.set.done` | Rule set: {rule}. |

Upload errors:

| Key | String |
|---|---|
| `upload.error.type` | That file isn't a JPG or PNG. Choose a .jpg, .jpeg or .png file. |
| `upload.error.read` | That picture couldn't be opened. Try another JPG or PNG. |
| `upload.error.size` | That file is larger than {mb} MB. Try a smaller picture. |

(⚠️ The {mb} limit, proposed 25, is an assumption. Leo and Quinn to confirm against real phone photos; the 1600 px scaling is what protects memory.)

## 8. Save, list, restore, delete, reset

Unchanged from V1 except `list.summary` (new).

| Key | String |
|---|---|
| `save.title` | Save this experiment |
| `save.name.label` | Name |
| `save.name.placeholder` | Name (optional) |
| `save.name.fallback` | Untitled experiment |
| `save.button` | Save experiment |
| `save.saving` | Saving… |
| `save.where` | Experiments are stored only in this browser on this device. Clearing site data removes them. Your browser may also remove them if space runs low, when a private window closes, or (in Safari) after about a week of not using the app. |
| `save.done` | Saved "{name}" to this browser. Find it under Saved experiments. |
| `save.justSaved` | Just saved |
| `list.title` | Saved experiments |
| `list.summary` | Saved experiments ({n}) |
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

Mapping notes for Leo (unchanged):
- The storage error code `invalid` and every unknown code map to `storage.saveError`. Never show the module's English `err.message`.
- `storage.resetBlocked` is shown when Reset is blocked, instead of `storage.blocked`. It has no action button and uses `role="status"`.

## 9. Dialogs

Unchanged from V1: Cancel leading and first focus, no default button, Enter never triggers the destructive action, Escape or click outside cancels, confirm buttons use the destructive style with word plus icon.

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

## 10. Accessibility strings

| Key | String |
|---|---|
| `a11y.stageOpened` | Stage {n} of 5: {title}. |
| `a11y.hsv` | Hue {h}, Saturation {s}, Value {v} |
| `a11y.preset` | Color set to {name}. |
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

Static page (no script). Page title: **How it works**. `<title>`: How it works · From Pixels to Vision. Iris reviews accuracy. Structure and diagrams: `ux-flow.md` V3.5.

| Key | String |
|---|---|
| `how.lead` | Part A shows how a color rule picks pixels. Part B shows how the app runs in your browser. Your pictures never leave your device. |
| `how.a.title` | A. How color selection works |
| `how.a.table.caption` | Four shades of red |
| `how.a.table.note` | Saturation 127 and 128 are about half. The small difference is rounding. |
| `how.a.red.pure` | Pure red |
| `how.a.red.pink` | Pink |
| `how.a.red.dark` | Dark red |
| `how.a.red.muted` | Muted dark red |
| `how.a.table.col.bgr` | BGR (0–255 each) |
| `how.a.table.col.h` | Hue (0–179) |
| `how.a.table.col.s` | Saturation (0–255) |
| `how.a.table.col.v` | Value (0–255) |
| `how.a.same` | Notice that all four colors have the same Hue. This makes Hue a useful starting point for finding shades of red. Saturation and Value help narrow the selection further. |
| `how.a.other` | A mask can also be created using BGR, RGB, grayscale intensity, or other criteria. Our lab uses HSV because it is useful for exploring color families. |
| `how.a.pipeline` | Original image → Convert to HSV → Apply your rule → Binary mask → Isolate and count |
| `how.a.wrap` | Red is a special case. Its hue sits at both ends of the scale, so a red rule needs two checks combined with "or". That is what wrap does when min hue is above max hue. |
| `how.b.title` | B. How the app works |
| `how.b.opencv` | OpenCV is a computer vision library with Python bindings. OpenCV.js is a version built for web pages (this lab uses 4.13.0). It converts colors, runs the in-range checks that make the mask, and counts pixels. By convention OpenCV lists color images as B, G, R. A browser canvas gives pixels as R, G, B, A, where A is alpha, meaning opacity, so the lab converts them. In 8-bit images Hue is 0–179, because one byte can't hold 0–360°, and Saturation and Value are 0–255. |
| `how.b.wasm` | OpenCV is written in C++. WebAssembly lets browsers run code like that safely, in the browser's sandbox, at close to native speed. OpenCV.js is one file of about 10.5 MiB with the WebAssembly inside it. |
| `how.b.worker` | A Web Worker is a background thread. The lab starts one when the page opens and loads OpenCV there once. The page sends pixels and gets masks and counts back, so sliders stay smooth. If you drag quickly, only the newest result is shown. |
| `how.b.db` | IndexedDB is a database built into your browser. Nothing is saved until you press Save experiment. Then the lab stores the original picture file, your six range numbers, a name, the date and the coverage. You can restore an experiment, delete it, or reset all app data. |
| `how.b.limits` | Saved experiments stay in this browser on this device. There is no account and no server copy. Clearing site data removes them. Your browser may also remove them if space runs low, when a private window closes, or (in Safari) after about a week without a visit, so don't treat this as a backup. |
| `how.b.privacy` | There is no backend, no sign-in, no tracking and no AI service. The sample scenes are generated pictures, not camera photos. |

Links: **Back to the lab** and **More to read** (unchanged).

Removed from V1 as redundant: the numbered list "What happens to a picture", "That is why step 2 onward may say…", "This lab converts carefully so…", the four-technology lead. Diagram text and alt text are specified by Sable and Leo; arrow captions that repeat a paragraph are dropped.

## 12. Resources page

Content unchanged (only the shared header changes). Page title: **Resources**. Lead: `Go deeper with the official docs and the project links.` External links open in a new tab with the visually hidden `a11y.externalLink`; Leo adds the separating space in code.

### OpenCV
| Link text | URL | One-line description |
|---|---|---|
| OpenCV 4.13.0 documentation | https://docs.opencv.org/4.13.0/ | The official docs for the OpenCV version this lab uses. |
| OpenCV.js tutorials | https://docs.opencv.org/4.13.0/d5/d10/tutorial_js_root.html | Official tutorials for using OpenCV in the browser. |
| Changing colorspaces | https://docs.opencv.org/4.13.0/db/d64/tutorial_js_colorspaces.html | Converts colors and picks a range with inRange, the same idea as stages 4 and 5. |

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

## 13. Words to avoid and why

| Avoid | Use | Reason |
|---|---|---|
| true / false | matches your rule / does not match; selected (count) | Fixed vocabulary |
| threshold value | rule, range | Fixed vocabulary |
| "S 0 gives white" (stage 3) | "gray; white needs Value 255" | Iris: at V 192 and V 128, S 0 is gray |
| grayscale (for the mask) | yes-or-no record, mask | The mask is not a grayscale conversion |
| confidence, recognized (for the percentage) | share of pixels that match your rule | It is not an AI score |
| OK, Yes, No | A verb that names the result | HIG *Alerts* |
| IndexedDB, Blob, Wasm, worker (outside How It Works) | "this browser", "color engine" | HIG *Inclusion* |

## 14. Retired in V3 (V1 keys the V3 UI no longer uses)

Kept so old code and tests resolve. Leo removes them with the V1 code. Do not use in new code.

| Key | String |
|---|---|
| `step3.hint.s` | Move hue, and the next slider joins you. |
| `step3.hint.v` | Move saturation, and the last slider joins you. |
| `step3.showAll` | Show all three sliders |
| `step3.new` | New |
| `step3.reveal.s` | Saturation slider added. |
| `step3.reveal.v` | Value slider added. |
| `exp.title` | Optional experiments (Fruit table) |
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
| `step.back` | Back |
| `step.next` | Next: {title} |
| `step.title.1` | One pixel, three numbers |
| `step.title.2` | Same color, two encodings |
| `step.title.3` | Hue, saturation, value |
| `step.title.4` | Is this pixel in the range? |
| `step.title.5` | Find a color in a picture |
| `step1.bgrNote` | Python OpenCV stores each pixel as B, G, R, so blue comes first. A web page stores it as R, G, B, A (A is opacity), and this lab shows the OpenCV order, B, G, R. |
| `step1.prompt` | Try it: set blue to 255 and green and red to 0. Which color do you get? |
| `step1.tip` | The order matters. (255, 0, 0) is blue here, not red. |
| `step1.done` | That's a pixel: three numbers, 0–255 each. |
| `step2.changed` | changed |
| `step2.h.value` | H {h} (0–179) = {deg}° |
| `step2.s.value` | S {s} (0–255) = {pct} % |
| `step2.v.value` | V {v} (0–255) = {pct} % |
| `step2.why` | BGR mixes three lights, so one color is spread over three numbers. HSV splits it up: hue is the color, saturation is how strong it is, and value is how bright it is. |
| `step2.hueUnits` | OpenCV stores hue as half-degrees, 0–179, so it fits in one byte. Multiply by 2 to get degrees. |
| `step2.prompt` | Try it: set B 0, G 0, R 255 (red) and note its HSV numbers. Then raise B and G to 128 (pink). Compared with red, how many BGR numbers differ? How many HSV numbers? |
| `step2.answer` | Two BGR numbers differ from red, but only one HSV number does. Pink is the same hue as red, just less saturated: H 0, S 127, V 255. On the way, hue jumped because you changed one channel at a time. |
| `step2.done` | Same color, two encodings. HSV keeps "which color" in one number. |
| `step3.hue.tip` | Slide hue from 0 to 179. You travel around the color wheel and end up near where you started. |
| `step3.sat.tip` | Pull saturation down to 0. All the color drains out, whatever the hue is. At full value you get white; lower values give gray. |
| `step3.val.tip` | Pull value down to 0. Everything turns black. |
| `step3.gray` | Good to know: white, gray and black have no real hue. When OpenCV converts a gray pixel to HSV, it gives H 0, the same as red, so hue alone can't tell them apart. Saturation can: grays have S 0. |
| `step3.done` | Hue picks the color. Saturation and value change how strong and how bright it is. |
| `step4.panel.rule.note` | You change this |
| `step4.connector.1` | compared with |
| `step4.connector.2` | gives |
| `step4.result.sentence.selected` | This pixel gives 255 (selected). |
| `step4.result.sentence.not` | This pixel gives 0 (not selected). |
| `step4.pixel.bgr` | BGR (0–255): {b}, {g}, {r} |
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
| `tip.wrap` | Tip: red sits at both ends of the hue range, near 0 and near 179. Set min hue above max hue, for example min 170 and max 10, and the range wraps around to select red. Raise min saturation too, or white and gray are selected as well. |
| `step5.prompt.upload` | Narrow the hue range to find one color. |
| `step5.prompt.sample` | The rule is set to find one color. Move the hue range to find another. |
| `step5.done` | You found a color by rule. Coverage is selected pixels divided by all pixels. |
| `a11y.stepOpened` | Step {n} of 5: {title}. |
| `a11y.stepUnlocked` | Step {n} unlocked: {title}. |
| `a11y.nextReady` | You can continue to the next step. |
