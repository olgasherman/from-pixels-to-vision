// Stage 2: the same color in two encodings. HSV comes from the worker (RGBA -> RGB -> HSV), never from JS.
// The stage's one new control is a group of four example buttons. Guided: the BGR sliders are locked and the examples set the numbers.
import { t, degrees, percent255 } from './copy.js';
import { h, icon, lessonIcon, createLive, createStore, rafThrottle, setTextKeep } from './ui.js';
import { panel, createSwatch, bgrSliders, enginePlaceholder, sameRgb } from './common.js';
import { createStage } from './guide.js';

// The four reds (BGR). HSV numbers on screen always come from the engine, never from this table.
const EXAMPLES = [
  { id: 'red', key: 'step2.example.red', bgr: [0, 0, 255] },
  { id: 'pink', key: 'step2.example.pink', bgr: [128, 128, 255] },
  { id: 'darkred', key: 'step2.example.darkred', bgr: [0, 0, 128] },
  { id: 'muted', key: 'step2.example.muted', bgr: [64, 64, 128] },
];
const toRgb = ([b, g, r]) => [r, g, b];
const RED_RGB = toRgb(EXAMPLES[0].bgr);

export function createStep2(ctx) {
  const color = createStore([...RED_RGB]);
  let hsv = null;                      // last HSV from the engine, for the current color
  let baseline = null;                 // HSV of pure red: what "changed" is measured against
  let active = false;
  const pressedIds = new Set();        // examples the student pressed in this experiment
  let stage = null;

  const swatch = createSwatch();
  const liveEl = h('div', { class: 'sr-only' });
  const live = createLive(liveEl);

  const sliders = bgrSliders('s2', color, { onInput() { requestHsv(); } });

  // ---- the example buttons (the one new control)
  const exampleLabel = h('p', { class: 'field-label example-label', id: 's2-examples-label' }, t('step2.examples.label'));
  const changeTag = h('span', { class: 'vchip vchip--change guide-tag' }, lessonIcon('lb-change'), t('guide.change.tag'));
  const exampleBtns = EXAMPLES.map((ex) => {
    const btn = h('button', { type: 'button', class: 'btn btn-secondary example-btn', 'aria-pressed': 'false', dataset: { example: ex.id } }, t(ex.key));
    btn.addEventListener('click', () => {
      color.set(toRgb(ex.bgr), 'example'); sliders.sync(); renderColor(); requestHsv(); markPressed(); lockSliders();
      if (stage && stage.mode === 'guided') {
        pressedIds.add(ex.id);
        if (pressedIds.size >= 2) stage.complete(stage.active);
      }
    });
    return btn;
  });
  const exampleGroup = h('div', { class: 'example-group', role: 'group', 'aria-labelledby': 's2-examples-label' },
    h('div', { class: 'example-head' }, exampleLabel, changeTag), h('div', { class: 'btn-row' }, ...exampleBtns));
  function markPressed() {
    const rgb = color.get();
    EXAMPLES.forEach((ex, i) => exampleBtns[i].setAttribute('aria-pressed', String(sameRgb(rgb, toRgb(ex.bgr)))));
  }

  // ---- HSV readout
  const rows = {};
  for (const key of ['h', 's', 'v']) {
    const value = h('span', { class: 'hsv-value num' });
    const tag = h('span', { class: 'tag tag--changed', hidden: true }, icon('delta'), t('step2.changed'));
    rows[key] = { value, tag, el: h('div', { class: 'hsv-row' }, h('span', { class: 'letter-chip', 'aria-hidden': 'true' }, key.toUpperCase()), h('span', { class: 'hsv-value-wrap' }, h('span', { class: 'sr-only' }, `${t(`step2.${key}`)}: `), value), h('span', { class: 'tag-slot' }, tag)) };
  }
  const hsvPanelBody = h('div', { class: 'hsv-rows', 'aria-busy': 'true' }, rows.h.el, rows.s.el, rows.v.el);

  function renderHsv() {
    hsvPanelBody.setAttribute('aria-busy', hsv ? 'false' : 'true');
    if (!hsv) {
      const text = enginePlaceholder(ctx);
      for (const k of ['h', 's', 'v']) { rows[k].value.textContent = text; rows[k].tag.hidden = true; }
      return;
    }
    const [hh, s, v] = hsv;
    const keep = /= \d+(?:°| %)/;                          // "= 100 %" and "= 30°" never break between the number and its sign (W10)
    setTextKeep(rows.h.value, t('step2.h.value', { h: hh, deg: degrees(hh) }), keep);
    setTextKeep(rows.s.value, t('step2.s.value', { s, pct: percent255(s) }), keep);
    setTextKeep(rows.v.value, t('step2.v.value', { v, pct: percent255(v) }), keep);
    ['h', 's', 'v'].forEach((k, i) => { rows[k].tag.hidden = !(baseline && baseline[i] !== hsv[i]); });
    live.set(`${rows.h.value.textContent}. ${rows.s.value.textContent}. ${rows.v.value.textContent}.`);
  }
  function renderColor() { swatch.set(color.get()); }

  const requestHsv = rafThrottle(async () => {
    const rgb = [...color.get()];
    try {
      const r = await ctx.vision.convertPixel(rgb);
      if (!r) return;                                       // superseded: draw nothing
      if (!sameRgb(rgb, color.get())) return;
      hsv = r.hsv;
      if (sameRgb(rgb, RED_RGB)) baseline = r.hsv;          // the baseline is always pure red
      renderHsv();
    } catch (err) {
      if (err && err.code === 'restarted') return;
      hsv = null; renderHsv();
    }
  });

  color.subscribe((_, source) => { if (source !== 's2' && source !== 'example') sliders.sync(); renderColor(); markPressed(); if (active) requestHsv(); });

  // ---- guided locks. The examples set the numbers, so the sliders are locked without a "Fixed" chip (the values change with each example).
  function lockSliders() {
    const [r, g, b] = color.get();
    const value = { b, g, r };
    for (const ch of ['b', 'g', 'r']) sliders.rows[ch].guide('locked', { value: value[ch] });
  }
  function setGuidedUi(on) {
    changeTag.hidden = !on;
    if (on) lockSliders(); else for (const ch of ['b', 'g', 'r']) sliders.rows[ch].guide(null);
  }

  stage = createStage(ctx, {
    n: 2,
    total: 1,
    fixedHint: false,                  // no control here is marked Fixed: the BGR sliders are "Set by the examples"
    understand: ['step2.understand'],
    checks: [{ key: 'step2.check.1', correct: 'a', exp: null }],
    freeChecks: ['step2.check.1'],
    announceChange: [false],
    applyExperiment(i, why) {
      if (why !== 'lock') {
        pressedIds.clear();
        color.set([...RED_RGB], 'example'); sliders.sync(); renderColor(); markPressed(); requestHsv();
      }
      setGuidedUi(true);
    },
    applyFree() { setGuidedUi(false); },
    freeReset() { color.set([...RED_RGB], 'example'); sliders.sync(); renderColor(); markPressed(); requestHsv(); },
  });

  stage.labSlot.append(
    h('div', { class: 'lab-top' },
      panel(t('step1.swatch.label'), swatch.el),
      panel(null, exampleGroup)),
    h('div', { class: 'two-panels' },
      panel(t('step2.bgr.title'), sliders.el),
      panel(t('step2.hsv.title'), hsvPanelBody, liveEl)),
    h('p', { class: 'note' }, t('step2.why')),
    h('p', { class: 'note' }, t('step2.hueUnits')),
    h('p', { class: 'note' }, t('step2.lighting')));
  renderColor(); renderHsv(); markPressed();

  return {
    n: 2, section: stage.section, heading: stage.heading, stage,
    onEnter() { active = true; stage.start(); sliders.sync(); renderColor(); markPressed(); requestHsv(); },
    onLeave() { active = false; },
    refresh() { if (active) requestHsv(); },
    setUnlock: stage.setUnlock,
  };
}
