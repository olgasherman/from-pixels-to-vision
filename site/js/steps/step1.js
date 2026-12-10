// Stage 1: one pixel, three numbers (B, G, R). No engine needed: the numbers are the slider values.
// Guided: three experiments (pure blue, green, red), one channel enabled at a time. Free: all three, starting at orange.
import { t } from './copy.js';
import { h, createLive, createStore } from './ui.js';
import { panel, createSwatch, bgrSliders } from './common.js';
import { createStage } from './guide.js';

const BLACK = [0, 0, 0];
const FREE_START = [255, 128, 0];                    // RGB orange = B 0, G 128, R 255
// Each experiment moves one channel. `index` is the position in the RGB store ([r, g, b]).
const EXPERIMENTS = [{ ch: 'b', index: 2 }, { ch: 'g', index: 1 }, { ch: 'r', index: 0 }];

export function createStep1(ctx) {
  const color = createStore([...BLACK]);             // RGB. Stage 1 keeps its own pixel: every experiment loads its starting values
  const swatch = createSwatch();
  const readout = h('p', { class: 'readout num' });
  const rgba = h('p', { class: 'readout-sub num' });
  const liveEl = h('div', { class: 'sr-only' });
  const live = createLive(liveEl);
  let stage = null;

  const sliders = bgrSliders('s1', color, {
    onInput(next) {
      if (!stage || stage.mode !== 'guided') return;
      const e = EXPERIMENTS[stage.active];
      const others = EXPERIMENTS.filter((x) => x !== e).every((x) => next[x.index] === 0);
      if (next[e.index] === 255 && others) stage.complete(stage.active);
    },
  });

  function render() {
    const [r, g, b] = color.get();
    swatch.set([r, g, b]);
    readout.textContent = t('step1.readout', { b, g, r });
    rgba.textContent = t('step1.rgba', { r, g, b });
    live.set(`${readout.textContent}. ${rgba.textContent}`);
  }
  color.subscribe((_, source) => { if (source !== 's1') sliders.sync(); render(); });

  function lockFor(i) {
    EXPERIMENTS.forEach((e, idx) => sliders.rows[e.ch].guide(idx === i ? 'change' : 'fixed', { value: 0 }));
  }

  stage = createStage(ctx, {
    n: 1,
    total: 3,
    understand: ['step1.understand'],
    checks: [{ key: 'step1.check.1', correct: 'c', exp: null }],
    freeChecks: ['step1.check.1'],
    applyExperiment(i, why) { if (why !== 'lock') { color.set([...BLACK], 'apply'); sliders.sync(); render(); } lockFor(i); },
    applyFree() { EXPERIMENTS.forEach((e) => sliders.rows[e.ch].guide(null)); },
    freeReset() { color.set([...FREE_START], 'apply'); sliders.sync(); render(); },
    valuesHold(i) { const c = color.get(); return EXPERIMENTS.every((e, idx) => idx === i || c[e.index] === 0); },
  });

  stage.labSlot.append(h('div', { class: 'lab-split' },
    h('div', { class: 'lab-main' },
      panel(null, sliders.el, readout, rgba, liveEl),
      h('p', { class: 'note' }, t('step1.bgrNote'))),
    h('div', { class: 'lab-side' }, panel(t('step1.swatch.label'), swatch.el))));
  render();

  return {
    n: 1, section: stage.section, heading: stage.heading, stage,
    onEnter() { stage.start(); sliders.sync(); render(); },
    setUnlock: stage.setUnlock,
  };
}
