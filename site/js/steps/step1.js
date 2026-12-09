// Step 1: one pixel, three numbers (B, G, R). No engine needed: the numbers are the slider values.
import { t } from './copy.js';
import { h, createLive } from './ui.js';
import { stepShell, panel, createSwatch, bgrSliders } from './common.js';

export function createStep1(ctx) {
  const { section, heading, body } = stepShell(1);
  const color = ctx.color;
  let done = false;

  const swatch = createSwatch();
  const readout = h('p', { class: 'readout num' });
  const rgba = h('p', { class: 'readout-sub num' });
  const liveEl = h('div', { class: 'sr-only' });
  const live = createLive(liveEl);
  const doneNote = h('p', { class: 'insight', hidden: true }, t('step1.done'));

  const sliders = bgrSliders('s1', color, {
    onInput() {
      if (!done) { done = true; doneNote.hidden = false; ctx.markDone(1); }
    },
  });

  function render() {
    const [r, g, b] = color.get();
    swatch.set([r, g, b]);
    readout.textContent = t('step1.readout', { b, g, r });
    rgba.textContent = t('step1.rgba', { r, g, b });
    live.set(readout.textContent);
  }
  color.subscribe((_, source) => { if (source !== 's1') sliders.sync(); render(); });

  body.append(h('div', { class: 'step-grid' },
    h('div', { class: 'col-controls' },
      panel(null, sliders.el),
      h('p', { class: 'note' }, t('step1.bgrNote')),
      h('p', { class: 'prompt' }, t('step1.prompt')),
      h('p', { class: 'tip' }, t('step1.tip')),
      doneNote,
    ),
    h('div', { class: 'col-result' },
      panel(t('step1.swatch.label'), swatch.el, readout, rgba, liveEl),
    ),
  ));
  render();

  return { n: 1, section, heading, onEnter() { sliders.sync(); render(); }, isDone: () => done };
}
