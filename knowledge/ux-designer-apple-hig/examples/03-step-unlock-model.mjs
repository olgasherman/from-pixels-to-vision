// Wren example 03: the five-step unlock rules as a tiny state model, so the flow spec is testable.
// Rules from the one-concept-learning-flow skill: each step adds ONE control; later controls are HIDDEN
// (not disabled); a step unlocks after the previous step's "done when"; earlier steps stay revisitable.
// Run: node knowledge/ux-designer-apple-hig/examples/03-step-unlock-model.mjs

export const STEPS = [
  { id: 1, concept: 'BGR pixel', newControls: ['colorPicker'], doneWhen: (s) => s.colorChanges >= 1 },
  { id: 2, concept: 'BGR vs HSV', newControls: [], doneWhen: (s) => s.colorChanges >= 2 },
  { id: 3, concept: 'H, S, V on their own', newControls: ['hueSlider', 'satSlider', 'valSlider'], doneWhen: (s) => s.moved.h && s.moved.s && s.moved.v },
  { id: 4, concept: 'Single-pixel threshold', newControls: ['hsvRange'], doneWhen: (s) => s.results.has(255) && s.results.has(0) },
  { id: 5, concept: 'Photo', newControls: ['upload', 'hsvRange', 'save'], doneWhen: () => false },
];

export function initialState() {
  return { step: 1, unlocked: 1, colorChanges: 0, moved: { h: false, s: false, v: false }, results: new Set() };
}

// Step 3 shows its sliders one at a time: H, then S after H moved, then V after S moved.
export function visibleControls(state) {
  const visible = new Set();
  for (const step of STEPS.filter((st) => st.id <= state.step)) step.newControls.forEach((c) => visible.add(c));
  if (state.step === 3) {
    if (!state.moved.h) { visible.delete('satSlider'); visible.delete('valSlider'); }
    else if (!state.moved.s) visible.delete('valSlider');
  }
  if (state.step >= 4) ['hueSlider', 'satSlider', 'valSlider'].forEach((c) => visible.delete(c)); // replaced by the range rule
  if (state.step >= 4) visible.delete('colorPicker');   // the pixel is fixed in step 4
  return visible;
}

export function reduce(state, action) {
  const s = { ...state, moved: { ...state.moved }, results: new Set(state.results) };
  switch (action.type) {
    case 'color-changed': s.colorChanges++; break;
    case 'slider-moved': s.moved[action.channel] = true; break;
    case 'threshold-result': s.results.add(action.value); break;
    case 'go-to':
      if (action.step <= s.unlocked) s.step = action.step;   // can't skip ahead
      return s;
    default: throw new Error(`unknown action ${action.type}`);
  }
  if (s.step === s.unlocked && STEPS[s.step - 1].doneWhen(s) && s.unlocked < 5) s.unlocked++;
  return s;
}

// ---- self-test: one simulated learner ----
let failures = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ` (${detail})` : ''}`); if (!ok) failures++; };
const list = (st) => [...visibleControls(st)].sort().join(',') || '(none)';

let s = initialState();
check('step 1 shows only the color picker', list(s) === 'colorPicker', list(s));
s = reduce(s, { type: 'go-to', step: 5 });
check('cannot jump ahead to step 5', s.step === 1);
s = reduce(s, { type: 'color-changed' });
check('changing the color unlocks step 2', s.unlocked === 2);
s = reduce(s, { type: 'go-to', step: 2 });
check('step 2 adds no new control', list(s) === 'colorPicker', list(s));
s = reduce(s, { type: 'color-changed' }); s = reduce(s, { type: 'go-to', step: 3 });
check('step 3 starts with the hue slider only', list(s) === 'colorPicker,hueSlider', list(s));
s = reduce(s, { type: 'slider-moved', channel: 'h' });
check('saturation appears after hue was moved', list(s).includes('satSlider') && !list(s).includes('valSlider'), list(s));
s = reduce(s, { type: 'slider-moved', channel: 's' });
s = reduce(s, { type: 'slider-moved', channel: 'v' });
check('moving all three unlocks step 4', s.unlocked === 4);
s = reduce(s, { type: 'go-to', step: 4 });
check('step 4: fixed pixel, only the range rule', list(s) === 'hsvRange', list(s));
s = reduce(s, { type: 'threshold-result', value: 255 });
check('seeing only "selected" does not unlock step 5', s.unlocked === 4);
s = reduce(s, { type: 'threshold-result', value: 0 });
check('seeing both 255 and 0 unlocks step 5', s.unlocked === 5);
check('upload and save stay hidden until step 5 is opened', !visibleControls(s).has('upload') && !visibleControls(s).has('save'));
s = reduce(s, { type: 'go-to', step: 5 });
check('step 5 adds upload and save', list(s) === 'hsvRange,save,upload', list(s));
s = reduce(s, { type: 'go-to', step: 2 });
check('earlier steps stay revisitable', s.step === 2 && s.unlocked === 5);
const newIn = (id) => STEPS[id - 1].newControls.filter((c) => !STEPS.slice(0, id - 1).some((p) => p.newControls.includes(c)));
check('step 2 adds no control (same picker, new view)', newIn(2).length === 0);
check('step 3 adds three sliders, but shown one at a time (checked above)', newIn(3).length === 3);
check('step 4 adds exactly one control: the range rule', newIn(4).join() === 'hsvRange');
// Step 5 adds the upload (its one new idea) plus Save, which the project brief requires for step 5 only.
// This is a deliberate, documented exception to "one control per step" (CLAUDE.md, learning sequence step 5).
check('step 5 adds upload plus Save (documented exception)', newIn(5).join() === 'upload,save', newIn(5).join());
process.exit(failures ? 1 : 0);
