// Stage 1: one pixel, three numbers (B, G, R). No engine needed: the numbers are the slider values.
import { t } from './copy.js';
import { h, createLive, disclosure } from './ui.js';
import { stepShell, card, tryIt, createSwatch, bgrSliders, stickyStrip } from './common.js';

export function createStep1(ctx) {
  const { section, heading, body } = stepShell(1);
  const color = ctx.color;
  let done = false;

  const swatch = createSwatch();
  const readout = h('p', { class: 'readout-l num' });
  const rgba = h('p', { class: 'rgba-line num' });
  const liveEl = h('div', { class: 'sr-only' });
  const live = createLive(liveEl);
  const miniSwatch = createSwatch({ big: false });
  const stripText = h('span', { class: 'num' });

  const sliders = bgrSliders('s1', color, {
    onInput() { if (!done) { done = true; ctx.markDone(1); } },
  });

  function render() {
    const [r, g, b] = color.get();
    swatch.set([r, g, b]); miniSwatch.set([r, g, b]);
    readout.textContent = t('step1.readout', { b, g, r });
    rgba.textContent = t('step1.rgba', { r, g, b });
    stripText.textContent = readout.textContent;
    live.set(readout.textContent);
  }
  color.subscribe((_, source) => { if (source !== 's1') sliders.sync(); render(); });

  const qBgr = disclosure(t('step1.q.bgr'), h('p', {}, t('step1.a.bgr')));
  const qRgba = disclosure(t('step1.q.rgba'), h('p', {}, t('step1.a.rgba')), rgba);

  body.append(
    stickyStrip(miniSwatch.el, stripText),
    h('div', { class: 'cards cards--2' },
      card(null, sliders.el),
      card(null, swatch.el, readout, liveEl)),
    tryIt({ instruction: t('step1.try'), questions: [qBgr, qRgba] }),
  );
  render();

  return { n: 1, section, heading, onEnter() { sliders.sync(); render(); }, isDone: () => done };
}
