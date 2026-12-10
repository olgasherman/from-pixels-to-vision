# Copy: From Pixels to Vision (Version 2, "Guided Learning")

Owner: Wren (`ux-designer-apple-hig`). Accuracy reviewer: Iris (`opencv-js-expert`). Flow and states: [`ux-flow.md`](ux-flow.md). Numbers: [`../reviews/iris-v2-numbers.md`](../reviews/iris-v2-numbers.md) (🔎 run).

> **2026-12-10, second pass (Wren, after Leo's fixes 0042f4d).** Prediction feedback no longer gives the explanation away, because the prediction now comes before the steps. The "why" lives only in the Discovery. Changed keys: `step1.check.1.fb.c`, `step2.check.1.fb.a`, `step3.check.1.fb.a`, `.fb.b`, `.fb.c`, `step4.check.1.fb.a`, `.fb.b`, `step4.check.2.fb.a`, `.fb.b`, `step5.check.2.fb.a`, `.fb.b`, `step5.check.3.fb.a`. S-16 answered: `guide.exp.reset.hint` (shorter), `guide.free.banner` (drops the sentences that repeat the mode help). `step3.goal` is back to its original wording and the purpose moved into `step3.lead`, because the Goal block is scrolled out of view on arrival. New keys: `guide.exp.count.one` (use "Experiment: {title}" when a stage has one experiment), `guide.region.label` (accessible name of the guide column, replaces the stage heading). Leo: run `tools/sync-copy.mjs`.

## How to read this file
- Every user-facing string has a **key**. Leo copies strings exactly. `{braces}` are placeholders filled by code. `tools/sync-copy.mjs` reads only table rows of the form `| \`key\` | string |` on one line. Do not break a row across lines. Do not use the pipe character inside a string.
- Voice: friendly, second person, short sentences, concrete. HIG *Writing*: use familiar words; define a term at first use. Feedback is supportive: "Correct." and "Not quite." Never "wrong", "incorrect" or "failed" about the student.
- Vocabulary is fixed: pixel, channel, hue, saturation, value, rule, mask, selected. Avoid: true/false, match, threshold value. Technical words (OpenCV.js, WebAssembly, Web Worker, IndexedDB) appear **only** on the How It Works page.
- **No formulas** in the introduction or the experiments.
- **Number format:** thousands separators from the browser locale (1,920,000). Percent with one decimal and a space before the sign: `23.4 %`. Degrees: `30°`. Ranges use an en dash: `0–255`, `0–179`.
- HSV values are OpenCV 8-bit: H 0–179, S 0–255, V 0–255. Degrees = H × 2. Percent = round(value ÷ 255 × 100). 🔎 run: orange BGR 0, 128, 255 = HSV 15, 255, 255; red 0, 0, 255 = 0, 255, 255; pink 128, 128, 255 = 0, 127, 255; dark red 0, 0, 128 = 0, 255, 128; muted dark red 64, 64, 128 = 0, 128, 128.
- Do not say pink and muted dark red "share" a saturation: pink is S 127 and muted dark red is S 128 (rounding).
- No emoji. No Apple trademarks or logos in the UI.

### Changed after peer review (Iris I2, Felix HOW, Nora F)
- **Changed text:** `intro.rgba.body`, `intro.illustration.alt`, `step1.e3.watch`, `step2.check.1.fb.a`, `step2.e1.discovery`, `step4.lead`, `step4.understand.4`, `step4.rule.summary`, `step4.range.explain`, `step4.e1.fixed`, `step4.e1.change`, `step4.e4.discovery`, `rule.wrapOn`, `tip.wrap`, `step5.goal`, `step5.check.1.q`, `step5.e2.watch`, `step5.e2.discovery`, `guide.exp.reset.hint`, `storage.version`, `how.b.netlify.text`, `how.b.browser.text`, `how.b.worker.text`, `how.b.opencv.text`, `how.b.arrow.files`, `how.b.arrow.toWorker`, `how.b.seq.title`, `how.b.seq.1`, `how.b.seq.2`, `how.b.engine`, `how.storage`.
- **New keys:** `intro.ill.rule`, `step4.rule.summary.set`, `step5.guided.return`, `list.reset.hint`, `list.reset.aria`.
- **Display rules.** `step4.rule.summary` shows only when both the S and V ranges are exactly 0–255; otherwise show `step4.rule.summary.set`. `step5.guided.return` is shown when Back to Guided reloads the Fruit table (ux-flow §10). `list.reset.hint` is visible text under the Reset app data button, and `list.reset.aria` is its accessible name.
- Displayed coverage values are one decimal: 11.2, 50.6, 6.8, 6.6.

### Added after the V2 build review (Wren on Leo's build, `docs/reviews/wren-on-v2-build.md`)
- **New keys:** `step4.range.pixel`, `step2.locked.tag`, `step2.locked.aria`, `unlock.how.exp`, `unlock.last.free`, `guide.fixed.hint`, `guide.fixed.hint.link`.
- **Changed text:** `step3.goal` (now says why: so you can write a rule in step 4).
- Use: `unlock.how.exp` on stage 3 (its question only exists in experiment 5). `unlock.last.free` on stage 5 in Free exploration, instead of `unlock.last`. `guide.fixed.hint` is visible text in the experiment bar, followed by `guide.fixed.hint.link` as a button that switches to Free exploration. `step2.locked.tag` and `.aria` replace the Fixed chip on the stage 2 BGR sliders only.

### Changed or retired keys in V2 (for Leo)
- **Retired (removed from this file):** `step1.prompt`, `step1.tip`, `step1.done`, `step2.prompt`, `step2.answer`, `step2.done`, `step3.hue.tip`, `step3.sat.tip`, `step3.val.tip`, `step3.hint.s`, `step3.hint.v`, `step3.new`, `step3.reveal.s`, `step3.reveal.v`, `step3.done`, `step4.prompt.start`, `step4.tip.first`, `step4.prompt.back`, `step4.done`, `step5.done` (replaced by `step5.conclusion`). `step5.prompt.upload` and `step5.prompt.sample` are **kept** for Free exploration.
- **Rewritten text, same key:** `stepper.locked.aria`, `step1.lead`, `step1.bgrNote`, `step2.lead`, `step2.why`, `step3.lead`, `step3.gray`, `step4.lead`, `step5.lead`.
- **New:** everything under `intro.*`, `guide.*`, `unlock.*`, `step1.* … step5.*` goal, understand, experiment, check and discovery keys, `how.*`, and the `a11y.*` additions in section 12.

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
| `stepper.locked.aria` | Step {n}: {title}, locked. Answer the question or finish one experiment in step {prev} to unlock it. |
| `stepper.done.aria` | Step {n}: {title}, done |
| `stepper.current.aria` | Step {n}: {title}, current |
| `stepper.currentDone.aria` | Step {n}: {title}, current, done |
| `stepper.available.aria` | Step {n}: {title}, unlocked |
| `stepper.narrow` | Step {n} of 5: {title} |
| `step.done.label` | Step done |
| `toast.close` | Close |

(The stepper marker already shows the number, so the labels carry none.)

Note for Leo (label in name): in every `stepper.*.aria` string and in `stepper.narrow`, `{title}` is the **short stepper label** (`stepper.1` to `stepper.5`), not the long `step.title.N`.

| Key | String |
|---|---|
| `step.back` | Back |
| `step.next` | Next: {title} |
| `step.next.locked.aria` | Next: {title}. Locked. Answer the question or finish one experiment first. |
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

## 3. Introduction

| Key | String |
|---|---|
| `intro.title` | Same color. Different numerical descriptions. Different purposes. |
| `intro.kicker` | From pixels to vision |
| `intro.lead` | A computer doesn't see color the way you do. It sees numbers. In this lab you change those numbers, predict what happens, and then teach the computer to pick out a color in a photo. |
| `intro.illustration.alt` | Illustration. A grid of colored pixels. Next to it, the numbers hue 15, saturation 255 and value 255 for one orange pixel. Then a black-and-white mask grid of the same size, where white marks the nine orange pixels. The rule is hue 8 to 22, saturation 100 to 255, any value. Last, an eye with a green iris. |
| `intro.ill.pixels` | Colored pixels |
| `intro.ill.numbers` | HSV numbers |
| `intro.ill.mask` | Mask |
| `intro.ill.vision` | Vision |
| `intro.ill.caption` | Pixels become numbers. A rule turns the numbers into a mask. The mask lets a computer pick out one color. |
| `intro.ill.rule` | The rule in this picture: hue 8–22, saturation 100–255, and any value. It selects 9 of the 25 pixels, the orange ones. |
| `intro.why.title` | Why are there different ways to describe a color? |
| `intro.why.body` | Different jobs need different descriptions. A screen mixes light. A person choosing a color wants to say which color, how strong and how bright. A computer can use any of them, so you will meet four. |
| `intro.rgb.title` | RGB |
| `intro.rgb.body` | Red, green and blue light mixed together. It is the natural way for screens and digital color. |
| `intro.bgr.title` | BGR |
| `intro.bgr.body` | The same red, green and blue numbers in a different order, blue first. Python OpenCV uses this order. |
| `intro.rgba.title` | RGBA |
| `intro.rgba.body` | RGB plus a fourth number, alpha, for opacity: 255 is fully solid and 0 is fully see-through. Web pages hand over pixels this way. |
| `intro.hsv.title` | HSV |
| `intro.hsv.body` | Hue, saturation and value. It separates which color, how strong and how bright, which makes many selection tasks easier. |
| `intro.example` | One orange, four descriptions. RGB 255, 128, 0. BGR 0, 128, 255. RGBA 255, 128, 0, 255. HSV (OpenCV) 15, 255, 255. |
| `intro.how` | Each step has short experiments. You predict, try, and see what happens. You can switch to free exploration at any time. |
| `intro.unlock` | Steps unlock as you go. Answer the question in a step, or finish one experiment, to unlock the next. |
| `intro.noformulas` | No formulas here. You learn by changing numbers and watching what happens. |
| `intro.cta` | Start with step 1 |
| `intro.link` | Introduction |

## 4. The learning pattern (shared by every step)

| Key | String |
|---|---|
| `guide.goal.label` | Goal |
| `guide.understand.label` | Understand |
| `guide.understand.more` | More |
| `guide.try.label` | Try it yourself |
| `guide.check.label` | Check your understanding |
| `guide.discovery.label` | Discovery |
| `guide.mode.label` | How do you want to learn? |
| `guide.mode.guided` | Guided experiments |
| `guide.mode.free` | Free exploration |
| `guide.mode.guided.help` | Short experiments with set starting values. One thing changes at a time. |
| `guide.mode.free.help` | Every control is on. No instructions. |
| `guide.mode.announce.guided` | Guided experiments. One control changes at a time. |
| `guide.mode.announce.free` | Free exploration. All controls for this step are on. |
| `guide.free.banner` | Switch back to guided experiments any time. |
| `guide.exp.list` | Experiments |
| `guide.exp.count` | Experiment {n} of {total} |
| `guide.exp.state.todo` | Not started |
| `guide.exp.state.active` | Active |
| `guide.exp.state.done` | Done |
| `guide.exp.start` | Starting values |
| `guide.exp.fixed` | Stays fixed |
| `guide.exp.change` | Change only |
| `guide.exp.watch` | Watch for |
| `guide.exp.load` | Load starting values |
| `guide.exp.loaded` | Experiment {n} loaded. {values}. {change} |
| `guide.exp.changeOnly` | Only {name} can change. |
| `guide.exp.reset` | Reset this experiment |
| `guide.exp.reset.hint` | Back to the starting values. Saved experiments are not affected. |
| `guide.exp.count.one` | Experiment |
| `guide.region.label` | Instructions |
| `guide.exp.reset.done` | This experiment is back at its starting values. |
| `guide.free.reset` | Reset these controls |
| `guide.free.reset.done` | The controls are back at the step's starting values. |
| `guide.fixed.tag` | Fixed: {value} |
| `guide.fixed.aria` | {channel} is fixed at {value} for this experiment. Switch to free exploration to change it. |
| `guide.change.tag` | Change this |
| `guide.check.pick` | Pick an answer. |
| `guide.check.yours` | Your answer |
| `guide.check.correct` | Correct. |
| `guide.check.notquite` | Not quite. |
| `guide.check.retry` | Pick another answer to try again. |
| `guide.discovery.pending` | Finish the experiment to see what it shows. |
| `guide.discovery.show` | Show the discovery |
| `guide.discovery.revealed` | Discovery: {text} |
| `unlock.how` | To unlock step {n}: answer the question, or finish one experiment. |
| `unlock.how.exp` | To unlock step {n}: finish one experiment. |
| `unlock.met` | Step {n} is unlocked. |
| `unlock.last` | This is the last step. Finish the experiments, then explore freely with your own photo. |
| `unlock.last.free` | This is the last step. Choose a picture, set your rule, and save what you find. |
| `guide.fixed.hint` | Controls marked Fixed stay put, so only one thing changes. |
| `guide.fixed.hint.link` | Change them in free exploration |

## 5. Step 1: One pixel

| Key | String |
|---|---|
| `step1.heading` | One pixel, three numbers |
| `step1.goal` | A color pixel is three numbers, and their order matters. |
| `step1.lead` | A pixel is one tiny dot of color. Move a slider and watch the dot change. |
| `step1.understand` | A pixel is stored as three numbers from 0 to 255: how much blue, how much green and how much red. OpenCV in Python writes them in the order B, G, R. Many other tools write R, G, B. Same numbers, different order. |
| `step1.swatch.label` | Your pixel |
| `step1.channel.b` | Blue (B) |
| `step1.channel.g` | Green (G) |
| `step1.channel.r` | Red (R) |
| `step1.channel.exact` | {channel}, exact value |
| `step1.range` | 0–255 |
| `step1.readout` | Pixel (B, G, R) = ({b}, {g}, {r}) |
| `step1.rgba` | Browser (R, G, B, A) = ({r}, {g}, {b}, 255) |
| `step1.bgrNote` | RGB and BGR hold the same three numbers in a different order. Python OpenCV stores B, G, R. A web page stores R, G, B, A, where A is opacity (255 means fully solid). This lab shows B, G, R. |
| `step1.check.1.q` | A pixel is stored as BGR (0, 0, 255). Which color is it? |
| `step1.check.1.a` | Blue |
| `step1.check.1.b` | Green |
| `step1.check.1.c` | Red |
| `step1.check.1.fb.a` | Not quite. Blue is the first number in BGR, and the first number here is 0. Look at which position holds the 255. |
| `step1.check.1.fb.b` | Not quite. Green is the middle number, and the middle number here is 0. Look at which position holds the 255. |
| `step1.check.1.fb.c` | Correct, that is your prediction. Now test it: the experiments below let you build the color yourself. |
| `step1.e1.title` | Pure blue |
| `step1.e1.start` | B 0, G 0, R 0 (black) |
| `step1.e1.fixed` | G and R, both 0 |
| `step1.e1.change` | B |
| `step1.e1.step.1` | Move B up to 255. |
| `step1.e1.step.2` | Read the swatch and the three numbers. |
| `step1.e1.watch` | Which color you get, and where the 255 sits in the list. |
| `step1.e1.discovery` | Blue, with the 255 first: (255, 0, 0) in BGR is pure blue. |
| `step1.e2.title` | Pure green |
| `step1.e2.start` | B 0, G 0, R 0 (black) |
| `step1.e2.fixed` | B and R, both 0 |
| `step1.e2.change` | G |
| `step1.e2.step.1` | Move G up to 255. |
| `step1.e2.step.2` | Read the three numbers. |
| `step1.e2.watch` | Where the 255 sits this time. |
| `step1.e2.discovery` | Green sits in the middle: (0, 255, 0). It is in the middle in RGB too, so green looks the same in both orders. |
| `step1.e3.title` | Pure red |
| `step1.e3.start` | B 0, G 0, R 0 (black) |
| `step1.e3.fixed` | B and G, both 0 |
| `step1.e3.change` | R |
| `step1.e3.step.1` | Move R up to 255. |
| `step1.e3.step.2` | Compare the BGR line with the browser line below it. |
| `step1.e3.watch` | The BGR line says (0, 0, 255). The browser line says (255, 0, 0, 255): red first, then the opacity. |
| `step1.e3.discovery` | Red is last in BGR and first in RGB. Same color, same numbers, different order. That is why the order matters. |

## 6. Step 2: Same color, two encodings

| Key | String |
|---|---|
| `step2.heading` | Same color, two encodings |
| `step2.goal` | See why HSV is handier than BGR for choosing a color. |
| `step2.lead` | Your color is shown two ways. Press an example and compare. |
| `step2.understand` | BGR says how much blue, green and red light make a color. HSV describes the same color as hue (which color), saturation (how strong) and value (how bright). Your color is shown both ways. |
| `step2.bgr.title` | BGR: how much blue, green and red |
| `step2.hsv.title` | HSV: which color, how strong, how bright |
| `step2.h` | Hue (H) |
| `step2.s` | Saturation (S) |
| `step2.v` | Value (V) |
| `step2.h.value` | H {h} (0–179) = {deg}° |
| `step2.s.value` | S {s} (0–255) = {pct} % |
| `step2.v.value` | V {v} (0–255) = {pct} % |
| `step2.changed` | changed |
| `step2.locked.tag` | Set by the examples |
| `step2.locked.aria` | {channel} is set by the example you pressed. Switch to free exploration to change it. |
| `step2.why` | In BGR, one color is spread over three numbers, and a paler or darker version changes several of them. In HSV, hue stays put and only saturation or value moves. So one hue range can select many shades of a color. |
| `step2.hueUnits` | OpenCV stores hue as half-degrees, 0–179, so it fits in one byte. Multiply by 2 to get degrees. |
| `step2.lighting` | Real photos are messier. Light and shade can shift hue a little. A lit apple at BGR (40, 40, 220) has H 0. Its shaded side at BGR (20, 30, 120) has H 3. So we select a range of hues, not one exact number. |
| `step2.examples.label` | Try these reds |
| `step2.example.red` | Pure red |
| `step2.example.pink` | Pink |
| `step2.example.darkred` | Dark red |
| `step2.example.muted` | Muted dark red |
| `step2.check.1.q` | Several BGR numbers change from one of these reds to the next. Which HSV number do you think stays the same? |
| `step2.check.1.a` | Hue (H) |
| `step2.check.1.b` | Saturation (S) |
| `step2.check.1.c` | Value (V) |
| `step2.check.1.fb.a` | Correct, that is your prediction. Now test it: press each example and watch the HSV numbers. |
| `step2.check.1.fb.b` | Not quite. Saturation is how strong the color is, and pink is a weaker red than pure red. Try the examples and see which number does not move. |
| `step2.check.1.fb.c` | Not quite. Value is how bright the color is, and dark red is darker than pure red. Try the examples and see which number does not move. |
| `step2.e1.title` | Four versions of red |
| `step2.e1.start` | Pure red: BGR 0, 0, 255 |
| `step2.e1.fixed` | The examples set all the numbers |
| `step2.e1.change` | Which example is loaded |
| `step2.e1.step.1` | Press Pink. |
| `step2.e1.step.2` | Press Dark red. |
| `step2.e1.step.3` | Press Muted dark red. |
| `step2.e1.step.4` | After each one, compare the BGR numbers with the HSV numbers. |
| `step2.e1.watch` | Several BGR numbers move. Which HSV number never moves? |
| `step2.e1.discovery` | Hue stays 0 in all four. Pink has a lower saturation. Dark red has a lower value. Muted dark red has both. In BGR, different numbers moved each time, so it is hard to see that these are all red. In HSV, hue says "red" at once. |

## 7. Step 3: Hue, saturation, value

| Key | String |
|---|---|
| `step3.heading` | Hue, saturation, value |
| `step3.goal` | Understand what hue, saturation and value each do on their own. |
| `step3.lead` | In step 4 you will write a rule with H, S and V, so first learn what each one does. In each experiment, one slider can move. The others stay fixed. |
| `step3.understand.h` | Hue is the color family: red, yellow, green, blue and so on around a circle. |
| `step3.understand.s` | Saturation is how far the color is from neutral gray, compared with its value. 0 means no color at all. |
| `step3.understand.v` | Value is the largest of the three RGB numbers. It relates to brightness. 0 is black. |
| `step3.understand.s0` | At saturation 0, all three RGB numbers are equal, so hue has no visible effect. Above 0, hue matters again. At saturation 0, value decides black, gray or white. |
| `step3.understand.units` | OpenCV stores hue as 0–179 (half-degrees). Multiply by 2 for degrees. |
| `step3.hue.label` | Hue (H) |
| `step3.hue.value` | H {h} (0–179) = {deg}° |
| `step3.sat.label` | Saturation (S) |
| `step3.sat.value` | S {s} (0–255) = {pct} % |
| `step3.val.label` | Value (V) |
| `step3.val.value` | V {v} (0–255) = {pct} % |
| `step3.bgr` | Same color in BGR: ({b}, {g}, {r}) |
| `step3.gray` | Good to know: white, gray and black have no real hue. When OpenCV converts a gray pixel to HSV it gives H 0, the same as red, so hue alone can't tell them apart. Saturation can: grays have S 0. |
| `step3.e1.title` | Hue: the color families |
| `step3.e1.start` | H 60, S 255, V 255 (green) |
| `step3.e1.fixed` | S 255, V 255 |
| `step3.e1.change` | H |
| `step3.e1.step.1` | Move H slowly from 0 to 179. |
| `step3.e1.step.2` | Move it back to 0. |
| `step3.e1.watch` | The order of the colors, and what the two ends look like. |
| `step3.e1.discovery` | Hue picks the color family: red, yellow, green, cyan, blue, magenta, then red again. The two ends of the slider look almost the same, so hue is a circle. |
| `step3.e2.title` | Saturation: strength of color |
| `step3.e2.start` | H 60, S 255, V 255 (green) |
| `step3.e2.fixed` | H 60, V 255 |
| `step3.e2.change` | S |
| `step3.e2.step.1` | Move S down toward 0. |
| `step3.e2.watch` | What the green turns into. |
| `step3.e2.discovery` | Saturation is color strength. As it falls the green fades, and at 0 no color is left. With the value at 255, that is white. |
| `step3.e3.title` | Value: brightness |
| `step3.e3.start` | H 60, S 255, V 255 (green) |
| `step3.e3.fixed` | H 60, S 255 |
| `step3.e3.change` | V |
| `step3.e3.step.1` | Move V down toward 0. |
| `step3.e3.watch` | What the green turns into. |
| `step3.e3.discovery` | Value is brightness. As it falls the green gets darker, and at 0 it is black, whatever the hue and saturation are. |
| `step3.e4.title` | Saturation again, at half value |
| `step3.e4.start` | H 60, S 255, V 128 (dark green) |
| `step3.e4.fixed` | H 60, V 128 |
| `step3.e4.change` | S |
| `step3.e4.step.1` | Move S down toward 0. |
| `step3.e4.watch` | The color it ends on. Is it the same as in experiment 2? |
| `step3.e4.discovery` | This time you end on gray, not white. At saturation 0 the color is neutral, and value decides how bright that neutral is: black, gray or white. |
| `step3.e5.title` | Does hue always matter? |
| `step3.e5.start` | H 60, S 0, V 128 (gray) |
| `step3.e5.fixed` | V 128 |
| `step3.e5.change` | H first, then S |
| `step3.e5.step.1` | Move only H across its whole range. Watch the swatch. |
| `step3.e5.step.2` | Put H back where you like. Now raise only S to about 30. |
| `step3.e5.step.3` | Move only H across its range again. |
| `step3.e5.hint` | If the tint is hard to see at S 30, try S 60. At V 128, S 30 makes the channels differ by only 15, and S 60 by 30. |
| `step3.e5.watch` | Does the color change at S 0? And after you raise S? |
| `step3.e5.discovery.1` | At saturation 0 the swatch stays gray whatever the hue is. All three RGB numbers are equal, so hue has nothing to change. |
| `step3.e5.discovery.2` | Once saturation is above 0, the color has a tint and hue matters again. At S 30 the tint is faint. At S 60 it is clear. |
| `step3.check.1.q` | The pixel is gray: H 60, S 0, V 128. If you change only the hue, what happens to the color you see? |
| `step3.check.1.a` | It cycles through colors |
| `step3.check.1.b` | It stays gray |
| `step3.check.1.c` | It turns black |
| `step3.check.1.fb.a` | Not quite. Think about what saturation 0 means for this pixel. Then test it: move only the hue slider and watch the swatch. |
| `step3.check.1.fb.b` | Correct, that is your prediction. Now test it: move only the hue slider across its whole range and watch the swatch. |
| `step3.check.1.fb.c` | Not quite. Black comes from value 0, and the value here is 128. Test it: move only the hue slider and watch the swatch. |

Slider ends: hue `0` and `179`; saturation and value `0` and `255`.

## 8. Step 4: The rule

| Key | String |
|---|---|
| `step4.heading` | Is this pixel in the range? |
| `step4.goal` | Tell apart the pixel, your rule and the result. |
| `step4.purpose` | Can you teach a computer to recognize an orange pixel? The computer does not know the word orange. It knows numerical values. You decide the rule. |
| `step4.lead` | A rule gives a minimum and a maximum for hue, saturation and value. Saturation and value start at 0–255, which every pixel passes. A pixel is selected only if all three checks pass. The min and max count as inside. |
| `step4.understand.1` | The pixel never changes. |
| `step4.understand.2` | You create the rule. |
| `step4.understand.3` | The mask is the rule's result: white (255) is selected, black (0) is excluded. |
| `step4.understand.4` | Every check must pass. A range of 0–255 always passes. |
| `step4.panel.pixel` | Pixel data |
| `step4.panel.rule` | Rule |
| `step4.panel.result` | Result |
| `step4.panel.rule.note` | You change this |
| `step4.connector.1` | compared with |
| `step4.connector.2` | gives |
| `step4.rule.summary` | Saturation 0–255 and value 0–255: every pixel passes these. |
| `step4.rule.summary.set` | Saturation {smin}–{smax}, value {vmin}–{vmax}. These limits still apply while hidden. |
| `step4.result.sentence.selected` | This pixel gives 255 (selected). |
| `step4.result.sentence.not` | This pixel gives 0 (not selected). |
| `step4.pixel.note` | This pixel never changes. Only the rule does. |
| `step4.pixel.bgr` | BGR (0–255): {b}, {g}, {r} |
| `step4.pixel.hsv` | HSV: H {h} (0–179), S {s} (0–255), V {v} (0–255) |
| `step4.rule.hue` | Hue |
| `step4.rule.min` | Min {channel} |
| `step4.rule.max` | Max {channel} |
| `step4.rule.more` | Add saturation and value limits |
| `step4.more.why` | Hue says which color. Saturation and value say how strong and how bright. |
| `step4.more.tag` | Used in experiment 4 |
| `step4.more.opened` | Saturation and value limits are now showing. |
| `step4.rule.sat` | Saturation |
| `step4.rule.val` | Value |
| `step4.range.explain` | The bright part of each bar, between the two ticks, is your range. The faded part is outside it. The dot is the pixel's own value: if the dot is in the bright part, that check passes. A value on a tick counts as inside. |
| `step4.range.pixel` | Pixel {value} |
| `step4.checks.explain` | Each channel gets its own Pass or Fail. The pixel is selected only if every check passes. |
| `step4.check.pass` | {channel}: {value} is in {min}–{max}. Pass. |
| `step4.check.fail` | {channel}: {value} is not in {min}–{max}. Fail. |
| `step4.check.passWrap` | Hue: {value} is {min} or more, or {max} or less. Pass. |
| `step4.check.failWrap` | Hue: {value} is not {min} or more, and not {max} or less. Fail. |
| `step4.result.selected` | 255 · Selected |
| `step4.result.notSelected` | 0 · Not selected |
| `step4.result.why.selected` | All the checks pass, so the mask pixel is 255 (white). |
| `step4.result.why.not` | At least one check fails, so the mask pixel is 0 (black). |
| `step4.result.aria.selected` | Selected, 255 |
| `step4.result.aria.not` | Not selected, 0 |
| `step4.e1.title` | Hue only |
| `step4.e1.start` | Hue 0–30, saturation 0–255, value 0–255 |
| `step4.e1.fixed` | Saturation and value limits (0–255) |
| `step4.e1.change` | Nothing needs to change. Min and max hue are on if you want to try. |
| `step4.e1.step.1` | Read the pixel: its hue is 15. |
| `step4.e1.step.2` | Read the rule: hue 0–30. |
| `step4.e1.step.3` | Check the Result panel. |
| `step4.e1.watch` | The hue check and the result. |
| `step4.e1.discovery` | Hue 15 is inside 0–30, so the hue check passes. Saturation and value are not limited, so they pass too. Result: 255, selected. |
| `step4.check.1.q` | The orange pixel has hue 15. The rule is hue 0–30. Does the pixel pass? |
| `step4.check.1.a` | Yes, it is selected (255) |
| `step4.check.1.b` | No, it is not selected (0) |
| `step4.check.1.fb.a` | Correct. Confirm it in the Result panel: read the hue check. |
| `step4.check.1.fb.b` | Not quite. Remember that the min and max count as inside. Read the hue check in the Result panel to see what happens. |
| `step4.e2.title` | Raise the minimum hue |
| `step4.e2.start` | Hue 0–30, saturation 0–255, value 0–255 |
| `step4.e2.fixed` | Max hue 30, saturation, value |
| `step4.e2.change` | Min hue |
| `step4.e2.step.1` | Move the min hue up to 20. |
| `step4.e2.watch` | The hue check and the result. |
| `step4.e2.discovery` | Hue 15 is now below the minimum of 20, so the hue check fails and the result is 0. The pixel did not change. The rule did. |
| `step4.e3.title` | Put it back |
| `step4.e3.start` | Hue 20–30, saturation 0–255, value 0–255 |
| `step4.e3.fixed` | Max hue 30, saturation, value |
| `step4.e3.change` | Min hue |
| `step4.e3.step.1` | Move the min hue back down to 0. |
| `step4.e3.watch` | The hue check and the result. |
| `step4.e3.discovery` | Same pixel, same rule as before, and the result is 255 again. A rule is a yes-or-no test that you can change. |
| `step4.e4.title` | Add a value limit |
| `step4.e4.start` | Hue 0–30, saturation 0–255, value 0–255 |
| `step4.e4.fixed` | Hue 0–30, saturation |
| `step4.e4.change` | Max value |
| `step4.e4.step.1` | Open the saturation and value limits. They open for you in this experiment. |
| `step4.e4.step.2` | Lower the max value to 200. |
| `step4.e4.watch` | The hue check, the value check and the result. |
| `step4.e4.discovery` | The hue is still right, but the pixel's value is 255, which is above the new maximum of 200. One failed check is enough: every check must pass, so the result is 0. |
| `step4.check.2.q` | The hue is still right. If you lower the max value to 200, what happens? |
| `step4.check.2.a` | It is still selected |
| `step4.check.2.b` | It is not selected |
| `step4.check.2.fb.a` | Not quite. Every check must pass, and the rule would now have a value limit as well. Test it: lower the max value to 200 and read the value check. |
| `step4.check.2.fb.b` | Correct, that is your prediction. Now test it: lower the max value to 200 and read the Result panel. |
| `step4.end` | We have taught the computer to make a decision about one pixel. What happens when we apply the same rule to every pixel in a photograph? |

Sentence case: `{channel}` in `step4.rule.min` and `step4.rule.max` must be lowercase, so the labels read "Min hue" and "Max saturation". Leo: lowercase the channel name before filling the string.

Shared rule notes (steps 4 and 5):

| Key | String |
|---|---|
| `rule.wrapOn` | Wrap is on: this selects hues from {min} to 179 and from 0 to {max}. The bar shows two bright ends. |
| `rule.minAboveMax` | Min is above max, so no value can pass. |
| `tip.wrap` | Tip: red sits at both ends of the hue range, near 0 and near 179. Set min hue above max hue, for example min 170 and max 10, and the range wraps around to select red. Raise min saturation too, or white, gray and black are selected as well. |

## 9. Step 5: Find a color in a picture

| Key | String |
|---|---|
| `step5.heading` | Find a color in a picture |
| `step5.goal` | Apply your rule to every pixel of a picture. |
| `step5.lead` | The same rule now runs on every pixel. White in the mask means selected. |
| `step5.out.original` | Original: the photo, unchanged. |
| `step5.out.mask` | Binary mask: a map of selection decisions. White is selected, black is excluded. It is not a grayscale photo. |
| `step5.out.isolated` | Isolated colors: the original colors of the selected pixels. |
| `step5.coverage.explain` | Coverage is the percentage of all processed pixels that follow your rule. It is not a score for how well the computer recognized an object. |
| `step5.compare` | Compare the masks, not only the percentages. Two very different masks can have nearly the same coverage. |
| `step5.guided.sample` | Sample: Fruit table |
| `step5.saved.link` | Saved experiments |
| `step5.guided.return` | Guided experiments use the Fruit table sample. Your current picture and rule are not saved unless you press Save experiment. |
| `step5.explore` | Explore freely |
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
| `step5.e1.title` | Pick a color family |
| `step5.e1.start` | H {hmin}–{hmax}, S 0–255, V 0–255 |
| `step5.e1.fixed` | Saturation and value limits (0–255) |
| `step5.e1.change` | The hue range |
| `step5.e1.step.1` | Look at the mask. The greens are selected. So is a faint speckle on the gray wall and the white plate. |
| `step5.e1.step.2` | Move only the hue range to {h2min}–{h2max}. |
| `step5.e1.step.3` | Look at the mask again. Then press Reset this experiment. |
| `step5.e1.watch` | Which color family is selected, and the coverage number. |
| `step5.e1.discovery` | Changing only the hue range changed which color family is selected. The photo and the saturation and value limits did not change. Hue 10–20 selects the oranges and, surprisingly, the pale wooden table: it is a very faded orange. |
| `step5.check.1.q` | The page says "{pct0} % of the picture". What does that mean? |
| `step5.check.1.a` | {pct0} % of the pixels follow my rule |
| `step5.check.1.b` | The computer is {pct0} % sure it found a green fruit |
| `step5.check.1.c` | {pct0} % of the picture is green fruit |
| `step5.check.1.fb.a` | Correct. Coverage counts the pixels that satisfy your rule, out of all pixels. |
| `step5.check.1.fb.b` | Not quite. Coverage is not a confidence score. The computer is not recognizing fruit. It only counts the pixels that follow your rule. |
| `step5.check.1.fb.c` | Not quite. Your rule selects pixels, not fruit. Look at the mask: the speckle on the wall and plate is selected too. |
| `step5.e2.title` | Raise the minimum saturation |
| `step5.e2.start` | H {hmin}–{hmax}, S 0–255, V 0–255 |
| `step5.e2.fixed` | Hue range, max saturation, value |
| `step5.e2.change` | Min saturation |
| `step5.e2.step.1` | Look at the speckle on the wall and plate. |
| `step5.e2.step.2` | Raise only min saturation to {smin}. |
| `step5.e2.step.3` | Compare the mask. Then press Reset this experiment. |
| `step5.e2.watch` | The speckle, and the green fruit. The speckle goes almost as soon as you start. |
| `step5.e2.discovery` | The speckle disappears and the fruit stays. Those pixels are almost gray, so their saturation is near 0. When saturation is near 0, hue means nothing, so noise gives them a random hue, and some land in the green range. This is step 3, experiment 5, in a whole picture. |
| `step5.check.2.q` | Some speckle on the wall and plate is selected. Which limit do you think removes it? |
| `step5.check.2.a` | Min saturation |
| `step5.check.2.b` | Min value |
| `step5.check.2.fb.a` | Correct, that is your prediction. Now test it: raise only min saturation and watch the speckle. |
| `step5.check.2.fb.b` | Not quite. Test your guess: raise only min saturation and watch the speckle. Experiment 3 tests min value. |
| `step5.e3.title` | Raise the minimum value |
| `step5.e3.start` | H {hmin}–{hmax}, S 0–255, V 0–255 |
| `step5.e3.fixed` | Hue range, saturation, max value |
| `step5.e3.change` | Min value |
| `step5.e3.step.1` | Raise only min value to {vmin}. |
| `step5.e3.step.2` | Compare the mask with the one from experiment 2. |
| `step5.e3.watch` | Which parts of the fruit turn black. Does the speckle go? |
| `step5.e3.discovery` | The shaded side of each green fruit disappears, because those pixels are too dark. The speckle on the bright wall stays. Coverage is close to the last experiment, but the mask is very different. |
| `step5.check.3.q` | Which areas will disappear when you raise min value? |
| `step5.check.3.a` | Darker areas |
| `step5.check.3.b` | Brighter areas |
| `step5.check.3.fb.a` | Correct, that is your prediction. Now test it: raise only min value and watch which parts turn black. |
| `step5.check.3.fb.b` | Not quite. Raising the minimum removes pixels below it, and those are the dark ones. |
| `step5.conclusion` | You have built a classical computer-vision pipeline for color: convert the pixels to HSV, apply rules made of numbers, make a mask, and count. There was no object recognition and no AI model. Only your rules. |

Upload errors:

| Key | String |
|---|---|
| `upload.error.type` | That file isn't a JPG or PNG. Choose a .jpg, .jpeg or .png file. |
| `upload.error.read` | That picture couldn't be opened. Try another JPG or PNG. |
| `upload.error.size` | That file is larger than {mb} MB. Try a smaller picture. |

(⚠️ The {mb} limit, proposed 25, is an assumption. Leo and Quinn to confirm against real phone photos; the 1600 px scaling is what protects memory.)

## 10. Save, list, restore, delete, reset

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
| `list.reset.hint` | Deletes every saved experiment from this browser. It does not change the controls. |
| `list.reset.aria` | Reset app data: delete all saved experiments |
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
| `storage.version` | This lesson changed in another tab. Reload this page to keep saving. |
| `storage.version.reload` | Reload |
| `storage.saveError` | The experiment couldn't be saved. Try again. |

Mapping notes for Leo:
- The storage error code `invalid` maps to `storage.saveError`. Never show the module's English `err.message`. Every other unknown code also maps to `storage.saveError`.
- `storage.resetBlocked` is shown when **Reset** is blocked, instead of `storage.blocked`. It has **no action button**: the reset stays pending and finishes by itself when the other tab closes. Use `role="status"`.
- "Reset app data…" deletes saved experiments and is different from "Reset this experiment" (`guide.exp.reset`), which only returns the controls to their starting values.

## 11. Dialogs (HIG *Alerts*)

Rules applied: Cancel is always titled "Cancel", always on the leading side. Initial focus goes to Cancel. Button titles are one or two verbs. No Yes, No or OK. Escape or a click outside = Cancel.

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

Focus and buttons: **initial focus is on Cancel** (WAI-ARIA alertdialog pattern). **Enter never triggers the destructive action**: neither dialog has a default or submit button. Tab order: Cancel, then the confirm button. The confirm buttons are red, with the destructive style (word plus icon, never color alone). Lesson progress isn't stored, so reset does not affect the lesson.

## 12. Accessibility strings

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
| `a11y.check.group` | Question: {question} |
| `a11y.check.selected` | Selected. {feedback} |
| `a11y.mode.group` | Learning mode |
| `a11y.exp.fixedControl` | Fixed control |
| `a11y.exp.list` | Experiments for this step |
| `a11y.exp.toggle` | Experiment {n}: {title}. {state}. |
| `a11y.example.pressed` | {name}, selected |
| `a11y.illustration` | Illustration |

---

## 13. How It Works page

Page title: **How it works**. `<title>`: How it works · From Pixels to Vision. Two stories. Accuracy: `docs/01`–`03`; Iris to review. Diagram content is in `ux-flow.md` §16.

| Key | String |
|---|---|
| `how.title` | How it works |
| `how.lead` | Two stories. First, how a computer finds a color in a picture. Second, how the technologies in this lab work together. Your pictures never leave your device. |
| `how.a.title` | Story A: How a computer finds a color |
| `how.a1.title` | Why HSV is easier than BGR for choosing a color |
| `how.a1.body` | Take four versions of red: pure, pink, dark and muted. In BGR their numbers all differ, so no single number says "this is red". In HSV the hue is 0 in every case. Only saturation and value change. So one hue range can select many shades of red. Real light can shift hue a little, so we always choose a range, not one exact number. |
| `how.a1.caption` | Four reds. Their BGR numbers all differ. Their hue is always 0. |
| `how.a1.swatch.red` | Pure red. BGR 0, 0, 255. HSV 0, 255, 255. |
| `how.a1.swatch.pink` | Pink. BGR 128, 128, 255. HSV 0, 127, 255. |
| `how.a1.swatch.darkred` | Dark red. BGR 0, 0, 128. HSV 0, 255, 128. |
| `how.a1.swatch.muted` | Muted dark red. BGR 64, 64, 128. HSV 0, 128, 128. |
| `how.a2.title` | From a photo to a mask, in five steps |
| `how.a2.alt` | Pipeline diagram. Original photo, then convert to HSV, then apply your rule, then binary mask, then isolate colors and count. |
| `how.a2.box.1.title` | Original photo |
| `how.a2.box.1.text` | Each pixel is red, green, blue and opacity. |
| `how.a2.box.2.title` | Convert to HSV |
| `how.a2.box.2.text` | Each pixel becomes hue, saturation and value. |
| `how.a2.box.3.title` | Apply your rule |
| `how.a2.box.3.text` | Is each pixel inside your ranges? |
| `how.a2.box.4.title` | Binary mask |
| `how.a2.box.4.text` | White is selected. Black is not. |
| `how.a2.box.5.title` | Isolate and count |
| `how.a2.box.5.text` | Keep the original colors where the mask is white. Count the white pixels. |
| `how.a2.arrow.1` | drop opacity, convert |
| `how.a2.arrow.2` | your min and max |
| `how.a2.arrow.3` | yes (255) or no (0) for every pixel |
| `how.a2.arrow.4` | keep colors where white, count |
| `how.a2.body` | The mask is a map of yes-or-no decisions, one per pixel. Coverage is the number of white pixels divided by all pixels. It tells you how much of the picture follows your rule. It does not tell you what the picture shows. |
| `how.a2.red` | Red is a special case. Its hue sits at both ends of the scale, so a red rule uses two ranges combined with "or". That is what wrap does when min hue is above max hue. |
| `how.b.title` | Story B: How the technologies work together |
| `how.b.alt` | Architecture diagram. Netlify delivers static files to your browser. The page sends image data and your rule to a Web Worker. The worker uses OpenCV.js, with WebAssembly running the compiled code, and sends the mask, the isolated colors and the percentage back. Only when you press Save, the page stores the photo and settings in IndexedDB on this device. No photo is uploaded. |
| `how.b.boundary` | Stays on your device |
| `how.b.netlify.title` | Netlify |
| `how.b.netlify.text` | Delivers the static files: the pages, the code and OpenCV.js. It runs no code for you and never sees your photo. |
| `how.b.browser.title` | Your browser: page and JavaScript |
| `how.b.browser.text` | Shows the lab, reads your photo on this device, shrinks a large one to at most 1,600 pixels on its longest side, sends the pixels and your rule to the worker, and draws the results. |
| `how.b.worker.title` | Web Worker |
| `how.b.worker.text` | A background thread. It loads OpenCV.js once and does all the color work there, so the sliders stay smooth while a picture is processed. |
| `how.b.opencv.title` | OpenCV.js |
| `how.b.opencv.text` | The computer-vision library. It converts colors, checks ranges, makes the mask, keeps the selected colors and counts them. |
| `how.b.wasm.title` | WebAssembly |
| `how.b.wasm.text` | Runs OpenCV's compiled code quickly and safely inside the browser. |
| `how.b.idb.title` | IndexedDB |
| `how.b.idb.text` | A database in this browser. It holds saved experiments, and only when you press Save. |
| `how.b.arrow.files` | static files only |
| `how.b.arrow.toWorker` | the picture once, then your rule |
| `how.b.arrow.fromWorker` | mask, isolated colors, % selected |
| `how.b.arrow.save` | photo and settings, only on Save |
| `how.b.arrow.none` | no photo is uploaded |
| `how.b.seq.title` | What happens when you move a slider on a photo |
| `how.b.seq.1` | The page sends only your new rule to the worker. The picture is already there. |
| `how.b.seq.2` | The worker uses OpenCV.js on the HSV copy it made when the picture loaded. WebAssembly runs the compiled range check, mask and count. |
| `how.b.seq.3` | The worker sends back the mask, the isolated colors and the count. |
| `how.b.seq.4` | The page draws them. Only the newest result is shown. |
| `how.b.seq.5` | Nothing leaves your device. |
| `how.b.engine` | OpenCV is written in C++. WebAssembly is a compact format that lets browsers run code like that at close to native speed inside the browser's sandbox. OpenCV.js comes as one file of about 10.5 MiB with the WebAssembly inside it. This lab uses OpenCV.js 4.13.0. It starts loading as soon as you open the lab, which is why a step may say "Preparing the color engine…" for a moment. |
| `how.b.order` | Python tutorials show colors as B, G, R. Browsers hand over R, G, B, A. The lab converts carefully so the B, G, R numbers match Python OpenCV, and HSV is computed from the right channel order. In 8-bit images, hue runs from 0 to 179 (half-degrees), and saturation and value run from 0 to 255. |
| `how.storage` | Nothing is saved until you press Save experiment. You find it in step 5, in Free exploration. Then the lab stores the original picture file and its file name, your six range numbers, the pixel counts, a name, the date and the coverage. You can restore an experiment, delete it, or reset all app data. Saved experiments stay in this browser on this device. There is no account and no server copy. Large pictures are processed at a smaller size, but Save keeps your original file. Clearing your site data removes them. Your browser may also remove them if space runs low, when a private window closes, or (in Safari) after about a week of not using the app, so don't treat this as a backup of your only copy of a picture. |
| `how.privacy` | There is no backend, no sign-in, no tracking and no AI service. The sample scenes are generated pictures, not camera photos. |
| `how.link.lab` | Back to the lab |
| `how.link.more` | More to read |

## 14. Resources page (unchanged)

Page title: **Resources**. `<title>`: Resources · From Pixels to Vision. Lead: `Go deeper with the official docs and the project links.` External links open in a new tab; append the visually hidden text `a11y.externalLink`. Use `rel="noopener noreferrer"`. The string has no leading space on purpose. Leo's code must add the separating space, so the name reads "guide (opens in a new tab)".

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

Note for Leo: the Human Interface Guidelines link text avoids the "Apple" name in the UI (project rule). The URL itself is given by the user and kept as is.

---

## 15. Words to avoid and why

| Avoid | Use | Reason |
|---|---|---|
| true / false | selected / not selected | Fixed vocabulary |
| match, mismatch | pass, fail (per check); selected (overall) | Fixed vocabulary |
| threshold value | rule, range | Fixed vocabulary |
| wrong, incorrect, failed (about the student) | Not quite | Supportive feedback |
| OK, Yes, No | A verb that names the result | HIG *Alerts* |
| IndexedDB, Blob, Wasm, worker (outside How It Works) | "this browser", "color engine" | HIG *Inclusion* |
| camera photo (for samples) | generated picture | Samples are generated by a script |
| "Restore" for returning an experiment to its start | "Reset this experiment" | Restore belongs to saved experiments |
| formulas | plain-words definitions | No formulas before the experiments |
