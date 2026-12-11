# From Pixels to Vision: V3 Refinement Specification

Source: the product owner, 2026-12-11. The wireframes in `docs/v3/wireframes.pdf` are the visual specification: follow their layout, information hierarchy and educational sequence closely. This file restates the specification for the team. Where it and the wireframes differ, `docs/decisions.md` records which one wins.

Branches:
- All V3 work goes on `refinement-v3`, created from the V1 production commit `785ce62`.
- `main` (V1, production), `baseline-v1` (a permanent copy of V1) and `education-v2` (V2) are preserved.
- Nothing is merged into `main` until the product owner approves.

## 1. Product decision
Build V3 on `refinement-v3`, using V1 as the foundation. V2 is a reference for selectively reusable educational content and visual components, not the architectural or interface foundation.

Two human testers independently found V2 more difficult to use than its educational purpose justified. The functionality was substantially correct, but these interfered with learning:
- excessive instructions;
- competing panels;
- quizzes;
- scrolling;
- navigation restrictions.

**Our objective is not to add more educational material. It is to reduce the effort required to understand the existing concepts.**

The application should teach computer vision through:
- experimentation;
- visual feedback;
- curiosity;
- a gradual sense of accomplishment.

## 2. Non-negotiable preservation requirements
Preserve the working V1 technical implementation wherever possible:
- OpenCV.js integration and the tested color conversions.
- The WebAssembly and Web Worker architecture.
- HSV thresholding, hue wrapping, mask generation, isolated colors and pixel coverage calculations.
- Image loading, resizing and processing.
- The existing sample images.
- Personal JPG and PNG uploads.
- The IndexedDB database structure and saved-experiment compatibility.
- Save, restore, delete and reset.
- The existing privacy guarantees.
- Error handling, memory management and accessibility safeguards.
- The existing Resources content.
- Research documentation, agent definitions, reviews and development history.

Prohibited and preserved:
- No backend, authentication, new dependencies, AI inference, external image uploads or additional storage requirements.
- Do not modify `main` or `education-v2`.
- Do not rewrite working technical components merely to accommodate visual changes.

## 3. Global educational and interaction requirements
**Interaction first.**
- The learner meets a working visual experiment immediately.
- Introduce one new concept at a time. Each stage keeps recognizable elements from the previous stage.
- Put concise instructions immediately next to the relevant controls.
- Prefer a visual demonstration over a paragraph explaining the same thing.

**Navigation.**
- All five stages are accessible at any time. Remove navigation locks and mandatory completion conditions.
- Keep progress indicators as positive reinforcement. Keep stage numbers visible even after completion.
- Show clearly visible Back and Next buttons near the top of the stage.
- Never require correct quiz answers to proceed.
- Keep progressive disclosure of educational controls where useful, but give an obvious way to reveal them without completing a task.

**Layout.**
- Use V1's clean visual structure as the reference, and use the available horizontal space intelligently.
- Keep controls and their visual results visible together.
- No independent scrolling panels; use normal page scrolling.
- No unexpected scrolling when selecting an experiment or opening an explanation.
- Keep responsive layouts for smaller screens.
- Judge the desktop experience at normal 100 % browser zoom.

**Explanations.** There are three types of educational information:
1. Essential information needed to understand the current experiment: visible immediately.
2. Short experiment instructions: specific numerical actions and what to observe.
3. Additional explanations: optional expandable questions.

Use meaningful questions rather than generic information panels. Examples:
- "Why BGR instead of RGB?"
- "Why does Hue range from 0 to 179?"
- "Do white, gray and black have a Hue?"
- "Why are unwanted pixels sometimes selected?"

Expandable explanations open inline and close in the same location. Do not import V2's extensive quiz system, its multiple competing educational panels, or its mandatory guided learning workflow.

## 4. Persistent header and branding
The header is larger, recognizable and persistent. It contains:
- **Logo:** a simplified visual logo derived from V2's introductory illustration. It suggests colored pixels → black-and-white mask → vision.
  - No technical numbers, A/B/C labels, detailed rules or explanatory text in the logo.
  - Use meaningful color, not decorative rainbow styling.
- **Name:** From Pixels to Vision. It appears in the persistent header only; remove the repeated large application title from the individual lab stages.
- **Subtitle:** From numbers to color.
- **Navigation:** keep Lab, How It Works and Resources.

Do not create a separate introductory page.

## 5. Stage 1: One pixel, three numbers
Preserve V1's immediate, simple BGR experiment.

Suggested introduction: "A pixel is a tiny element of a digital image. The rectangle represents one enlarged pixel. Move the sliders and watch its color change."

Desktop layout: BGR sliders and BGR numerical values | large live color rectangle; then Try it yourself; then optional explanations.

Rules:
- All three BGR sliders stay freely interactive. No HSV on this stage.
- Keep the simple experiment: "Set Blue to 255, Green to 0 and Red to 0. What color do you get?"
- Move the detailed RGB/BGR/RGBA explanation and the browser RGBA readout into optional expandable sections. Suggested questions: "Why BGR instead of RGB?" and "How does a browser represent color?"
- Explain that OpenCV conventionally uses BGR for color images and that browser canvas pixel data uses RGBA. Describe Alpha as opacity.
- OpenCV is a computer vision library with Python bindings, not exclusively a Python library.
- No V2 multiple guided exercises or quizzes.

## 6. Stage 2: Same color, two encodings
Keep V1's continuity: the familiar BGR sliders stay interactive, and the HSV values are introduced.

Suggested introduction: "BGR represents a color by its blue, green and red components. HSV represents the same color using three different properties."

Desktop layout: the large live color rectangle; BGR controls (Blue, Green, Red) | HSV readouts (Hue: color family; Saturation: vivid or muted; Value: brightness); then Try it yourself.

Rules:
- Make the HSV values visually prominent and easy to compare. Use full component names, not unexplained H, S and V abbreviations.
- The BGR sliders stay freely adjustable.
- Borrow two presets from V2: pure red BGR (0, 0, 255) and pink BGR (128, 128, 255).
- Ask: "Compare the BGR and HSV numbers. Which numbers change? Which stay the same?"
- Optional "Show the discovery": "Two BGR components change, but only Saturation changes in HSV. Hue and Value remain the same. Both colors belong to the same color family."
- Move the explanation of OpenCV's 0–179 Hue range into an optional question.
- Do not bring in all of V2's color comparison exercises.

## 7. Stage 3: Build a color with HSV
Continuity with stage 2. Suggested introduction: "Previously, you changed BGR and observed HSV. Now change the HSV numbers yourself and watch how they affect the color."

V1's layout is preserved: HSV controls | large live color rectangle with the equivalent BGR numbers. Also keep V1's progressive introduction of Hue, Saturation and Value, and its dynamic slider gradients.

The interaction stays simple:
- move Hue through its range to explore color families;
- move Saturation to zero and observe the neutral color;
- move Value to zero and observe black.

Label Value clearly as brightness. The explanation of achromatic colors stays available through "Do white, gray and black have a Hue?"

Optional experiment borrowed from V2: **Saturation at 50 % brightness.**
- Set Hue to 60 and Value to 128.
- Change Saturation to 255, then 128, then 0, and observe the live color rectangle.
- Discovery: at zero Saturation the color becomes gray rather than white, because Value is only 128.

Rules:
- Do not show precomputed color swatches that reveal the answer before the experiment.
- Provide a simple way to restore starting values.
- Do not require any of these experiments for navigation.

## 8. Stage 4: Creating a mask
The most important conceptual revision. Its purpose is to introduce a mask as the representation of a color-selection decision, using one pixel.

Start with a practical question: "Imagine you want to find all the green pixels in a photograph. How can you define which colors count as green? Let's start with one pixel."

The setup:
- A fixed green pixel, instead of V1's orange pixel. Suggested HSV H = 60, S = 255, V = 192. Verify all corresponding numerical values with the existing OpenCV implementation.
- The initial Hue rule is 45–75. Saturation and Value start unrestricted.

Desktop layout, with the three primary components visible together:

| 1. Our pixel | 2. Your rule | 3. Mask |
|---|---|---|
| Large green rectangle; fixed HSV values | Minimum Hue slider; Maximum Hue slider; accepted range | Large white or black rectangle; 255 or 0; "Matches / Does not match your rule" |

Below them: Try it yourself, a short explanation of the mask, and optional additional limits.

**Pixel.** Make clear that the original pixel does not change.

**Rule.** Explain that the minimum and maximum Hue define which hues the student counts as the green color family. If a visual range indicator is kept, it must be clearly distinguishable from the movable sliders and must not look like an interactive control.

**Mask.** It is the primary result, not a secondary status panel.
- One large rectangle that switches between white and black immediately as the rule changes.
- Result wording: "Hue 60 matches your rule." / "Hue 60 does not match your rule."
- Meaning: "White (255) means the pixel matches your color selection rule. Black (0) means it does not." "We call this black-and-white representation a mask. It records which pixels satisfy our rule. We can then use it to extract matching pixels from a picture."
- The original pixel stays unchanged. Do not describe mask generation as converting the original image to grayscale.

**Experiment.** "Change the minimum Hue to 65. Watch what happens to the mask. Change it back to 45." Provide Reset.

Other rules:
- Additional Saturation and Value limits stay available through progressive disclosure.
- Detailed channel-by-channel pass/fail results may appear when the additional limits are introduced, but must not dominate the initial experiment.
- Keep correct hue wrapping. Clearly indicate when wrapping is active, with an optional explanation.
- Every explanation matches the current rule and result.

## 9. Stage 5: From one pixel to a picture
This stage applies the previous experiment to every pixel of an image.

Start with a practical question: "How much of this picture matches our definition of green?" Suggested explanation: "Instead of checking just one pixel, apply your color selection rule to every pixel in the picture."

Automatically load the existing Fruit table sample on first entry, unless an image or restored experiment is already active, so the learner immediately sees a working example.

Desktop layout, from top to bottom:
1. Fruit table | Autumn garden | Upload your photo.
2. ORIGINAL ("All colors") | MASK ("White: matches; Black: does not") | ISOLATED COLORS ("Matching pixels in original colors"): three large images.
3. Your selection rule: Hue range, Saturation range, Value range.
4. Percentage matching your rule, and selected pixel count / total processed pixels.
5. Save experiment.
6. Optional guided experiments, then optional explanations.
7. Saved experiments.

Rules:
- Original, Mask and Isolated colors sit side by side on desktop, at comparable sizes, as a visually understandable sequence.
- Use the existing sample images and real computed results, not static illustrations.
- Keep the images and rule controls close enough that the student can see the effect of a slider without repeatedly scrolling.
- Keep all six threshold controls. Use compact, clearly labeled controls and the existing dynamic range indicators. No competing controls or unnecessary status labels.

Explain:
- the mask identifies which pixels match the rule;
- the isolated image shows those pixels in their original colors;
- the checkerboard represents removed pixels;
- the percentage is the proportion of processed pixels matching the rule, not an AI confidence score or an object recognition result.

Also:
- Free exploration is immediately available. Saving never requires completing a lesson or entering a separate mode.
- Optional guided experiments may reuse useful V2 content but are short and unobtrusive.
- Keep V1's saved experiments and their compatibility.
- No navigation link that jumps to a partially obscured section of the page.

## 10. How It Works
Keep both stories: (A) how color selection works; (B) how the application's technologies work together. Reuse the useful V2 diagrams.

**Story A.**
- Keep the comparison of four shades of red with their BGR and HSV representations, and let the color table carry the concept.
- Concise explanation: "Notice that all four colors have the same Hue. This makes Hue a useful starting point for finding shades of red. Saturation and Value help narrow the selection further."
- Clarify explicitly: "A mask can also be created using BGR, RGB, grayscale intensity, or other criteria. Our lab uses HSV because it is useful for exploring color families." Do not imply that HSV is required for masks or universally superior.
- Keep the pipeline: Original image → Convert to HSV → Apply your rule → Binary mask → Isolate and count.

**Story B.**
- Keep the architecture diagram: Netlify static hosting, browser and JavaScript, Web Worker, OpenCV.js, WebAssembly, IndexedDB, and local image processing and storage.
- Keep the technically important explanations, the privacy information and the storage limitations.
- Remove redundant captions and repeated descriptions of the same relationships.

Both stories:
- Use natural scrolling, with diagrams close to their explanations.
- This page is reference material, so it can be more technical than the lab.

## 11. Resources
Leave the existing V1 Resources content unchanged. Apply only the shared header and the necessary visual-consistency changes.

## 12. Team workflow and scope control
- Use the existing specialist agents and their knowledge. The education, visual design, integration and testing specialists collaborate on this bounded refinement. Consult the technical specialists when a change affects their components.
- Before implementation, inspect V1 and V2 and identify the minimum changes needed to meet this specification. Reuse existing components where practical. Do not launch another open-ended redesign.
- When choosing between adding another educational element and preserving simplicity, prefer simplicity unless the element is essential to understanding the concept.
- Document material decisions and deviations from this specification.

## 13. Acceptance criteria
V3 is successful when:
- a new student can immediately interact with stage 1;
- each stage introduces one recognizable new concept;
- no stage is inaccessible because of an incomplete experiment;
- essential instructions are short, specific and next to the relevant controls;
- additional explanations are available without dominating the experiment;
- stage 4 makes the purpose and meaning of a mask unmistakable, and its pixel, rule and mask stay visible together;
- stage 5 immediately shows a working image example, and its original, mask and isolated image are visually connected;
- adjusting controls gives immediate, correct visual feedback;
- no unnecessary scrolling or unexpected jumps interfere with experimenting;
- existing technical functionality and saved-experiment compatibility stay intact.

Testing and review:
- Run the existing technical regression tests. Update the tests whose assumptions intentionally change, such as locked navigation, and add focused tests for the revised interactions.
- Do not remove meaningful technical tests merely to obtain passing results.
- Capture desktop screenshots at 100 % zoom, including a representative 1366 × 768 viewport, and check the responsive layouts.
- The team reviews the visual experience against these requirements, not merely that the requested components exist.

## 14. Delivery
Commit and push all V3 changes to `refinement-v3` only.

Provide a concise completion report:
- what changed;
- what was preserved;
- which V2 components were reused;
- test results;
- screenshots or their repository locations;
- known limitations and deviations;
- branch name and final commit.

Do not merge into `main` or change the production deployment. Human acceptance testing and final production approval stay with the product owner.

## Wireframe notes (`docs/v3/wireframes.pdf`, 5 pages)
Every page shares:
- the header: logo (pixel grid > mask grid > eye), "From Pixels to Vision", "From numbers to color", and Lab / How It Works / Resources on the right;
- a row of five stage buttons ("1 BGR", "2 Compare", "3 HSV", "4 Mask", "5 Picture"), with the current one filled green, then Back and Next on the right.

Below that, each page has a heading, one lead sentence, two or three white cards side by side, and a full-width green-tinted "TRY IT" box.

| Page | Heading | Lead sentence | Cards | TRY IT | Footer note |
|---|---|---|---|---|---|
| 1 | BGR: One pixel, three numbers | "This rectangle represents one enlarged pixel. Move a slider and watch its color change." | Left: Blue/Green/Red sliders with values. Right: color rectangle and "BGR = (255, 0, 0)" | "Set B = 255, G = 0, R = 0. What color do you see?", then "Optional: Why BGR rather than RGB? +  What is RGBA? +" | "Begin directly with the lab. Navigation never requires completing an exercise." |
| 2 | Same color, two encodings | "HSV represents the same color using three different numbers." | Left: BGR sliders. Right: color rectangle, then "H 0 Hue: color family", "S 127 Saturation: vivid or muted", "V 255 Value: brightness" | "Compare pure red (0, 0, 255) with pink (128, 128, 255). Which HSV number stays the same? Show discovery +" | "HSV values are read-only here. Use actual conversion results; optional explanation rather than a locked quiz." |
| 3 | Build a color with HSV | "Change one slider at a time. Keep the other two fixed and observe the pixel." | Left: Hue 60, Saturation 255, Value 192 sliders. Right: color rectangle and "BGR = (0, 192, 0)" | "Keep H = 60 and V = 192. Move S from 255 to 128 to 0. What changes? Next, restore S and move V toward zero. Why does gray have no meaningful hue? +" | "Progressively reveal controls, but allow access to all. Optional experiments; use hue/brightness gradients." |
| 4 | Creating a mask | "You want to find green pixels in a photograph. First, decide whether one pixel counts as green." | Three cards. "1 Fixed pixel": green rectangle, "H = 60 S = 255 V = 192", "This color does not change." "2 Your green rule": Minimum hue 45 and Maximum hue 75 sliders, "S and V unrestricted", "Optional S / V limits +". "3 Mask result": large white rectangle, "255 \| Matches rule", "Hue 60 is inside 45-75." | "Move minimum hue to 65. Does the mask turn black? Then restore 45. A mask records each match: white (255) means selected; black (0) means not selected." | "Keep the original pixel, editable rule and live mask visible together. Do not represent fixed hue as a slider." |
| 5 | From one pixel to a picture | "How much of this picture matches your green rule? Apply the same test to every pixel." | Buttons: Fruit table \| Autumn garden \| Upload photo. Three images side by side: Original ("The input picture"), Mask ("White = match; black = no match"), Isolated colors ("Only matching original pixels remain", checkerboard). Below, one rule panel: Min hue 45 and Max hue 75 sliders side by side, "S / V range controls +", "Reset rule"; on the right "NN% selected", "N of M pixels", "Save experiment", "Saved list +" | (none) | "In production retain actual sample photographs, live calculations and saved experiments." |

On page 5 there is no Next button. The page is labelled "V3 / N of 5".
