// Stage 4: one fixed pixel, a changing rule, a result of 255 or 0. Three distinct panels: pixel data, rule, result.
// The pixel's HSV and the pass/fail checks come from the worker (convert-pixel, threshold-pixel).
// Saturation and value limits ALWAYS apply. The disclosure only shows or hides their controls (ux-flow section 9).
import { t } from './copy.js';
import { h, icon, lessonIcon, clear, createLive, rafThrottle } from './ui.js';
import { createSwatch, enginePlaceholder, stickyStrip } from './common.js';
import { createRule, RULE_KEYS } from './rule.js';
import { createStage } from './guide.js';

const PIXEL_RGB = [255, 128, 0];                    // orange: BGR 0,128,255 = HSV 15,255,255
const FULL = { smin: 0, smax: 255, vmin: 0, vmax: 255 };
const EXPERIMENTS = [
  { values: { hmin: 0, hmax: 30, ...FULL }, change: ['hmin', 'hmax'] },     // E1: nothing needs to change, hue is on if the student wants to try
  { values: { hmin: 0, hmax: 30, ...FULL }, change: ['hmin'] },
  { values: { hmin: 20, hmax: 30, ...FULL }, change: ['hmin'] },
  { values: { hmin: 0, hmax: 30, ...FULL }, change: ['vmax'] },
];
const FREE_START = { hmin: 0, hmax: 30, ...FULL };   // H 0-30 (Iris M3): the fail zone is min H 16 and up, no wrap
const E1 = 0; const E2 = 1; const E3 = 2; const E4 = 3;

export function createStep4(ctx) {
  let pixel = null;                                  // { bgr, hsv } from the engine
  let active = false;
  let sawSelected = false;
  let sawNot = false;
  let stage = null;

  // ---- panel 1: pixel data ----
  const swatch = createSwatch();
  swatch.set(PIXEL_RGB);                             // the pixel never changes; its RGB is the lesson's input
  const bgrLine = h('p', { class: 'readout num' });
  const hsvLine = h('p', { class: 'readout num' });
  const pixelPanel = h('div', { class: 'content-panel panel panel--data' },
    h('h3', { class: 'panel-title' }, h('span', { class: 'badge', 'aria-hidden': 'true' }, '1'), t('step4.panel.pixel')),
    swatch.el, bgrLine, hsvLine, h('p', { class: 'note' }, t('step4.pixel.note')));

  // ---- panel 2: rule ----
  const rule = createRule({
    id: 's4',
    marker: true,
    titles: { h: t('step4.rule.hue'), s: t('step4.rule.sat'), v: t('step4.rule.val') },
    initial: { lower: [0, 0, 0], upper: [30, 255, 255] },
    onInput: () => { updateSummary(); request(); },
  });
  const moreBody = h('div', { class: 'more-body', id: 's4-more', hidden: true }, rule.groups.s.el, rule.groups.v.el);
  const summary = h('span', { class: 'more-summary num' });
  const moreBtn = h('button', { type: 'button', class: 'disclosure', 'aria-expanded': 'false', 'aria-controls': 's4-more' },
    h('span', { class: 'disclosure-main' }, h('span', { class: 'disclosure-label' }, t('step4.rule.more')), summary), icon('chevron'));
  const moreTag = h('span', { class: 'vchip vchip--wrap more-tag' }, t('step4.more.tag'));
  function setDisclosure(open) {
    moreBtn.setAttribute('aria-expanded', String(open));
    moreBody.hidden = !open;
    summary.hidden = open;
  }
  moreBtn.addEventListener('click', () => setDisclosure(moreBtn.getAttribute('aria-expanded') !== 'true'));
  const moreRow = h('div', { class: 'more-row' }, moreBtn, h('p', { class: 'more-why' }, t('step4.more.why'), ' ', moreTag));

  function updateSummary() {
    const { lower, upper } = rule.get();
    const full = lower[1] === 0 && upper[1] === 255 && lower[2] === 0 && upper[2] === 255;
    summary.textContent = full ? t('step4.rule.summary') : t('step4.rule.summary.set', { smin: lower[1], smax: upper[1], vmin: lower[2], vmax: upper[2] });
  }
  const wrapTip = h('p', { class: 'tip', hidden: true }, t('tip.wrap'));
  const rulePanel = h('div', { class: 'content-panel panel panel--rule' },
    h('h3', { class: 'panel-title' }, h('span', { class: 'badge', 'aria-hidden': 'true' }, '2'), t('step4.panel.rule')),
    h('p', { class: 'you-change' }, t('step4.panel.rule.note')),
    h('p', { class: 'note' }, t('step4.range.explain')),
    rule.groups.h.el, moreRow, moreBody, wrapTip);

  // ---- panel 3: result ----
  const checkEls = {};
  const checkList = h('ul', { class: 'checks' });
  for (const ch of ['h', 's', 'v']) {
    checkEls[ch] = { chip: h('span', { class: 'chip' }), text: h('span', { class: 'check-text' }) };
    checkList.append(h('li', { class: 'check', 'data-channel': ch }, checkEls[ch].chip, checkEls[ch].text));
  }
  const tile255 = h('div', { class: 'tile-wrap' }, h('div', { class: 'mask-tile mask-tile--255' }), h('p', { class: 'tile-label' }, icon('check'), t('step4.result.selected')));
  const tile0 = h('div', { class: 'tile-wrap' }, h('div', { class: 'mask-tile mask-tile--0' }), h('p', { class: 'tile-label' }, icon('x'), t('step4.result.notSelected')));
  const sentence = h('p', { class: 'result-sentence num' });
  const why = h('p', { class: 'note' });
  const liveEl = h('div', { class: 'sr-only' });
  const live = createLive(liveEl);
  const resultPanel = h('div', { class: 'content-panel panel panel--result', 'aria-busy': 'true' },
    h('h3', { class: 'panel-title' }, h('span', { class: 'badge', 'aria-hidden': 'true' }, '3'), t('step4.panel.result')),
    h('p', { class: 'note' }, t('step4.checks.explain')),
    checkList, h('div', { class: 'tiles' }, tile255, tile0), sentence, why, liveEl);

  const stripTile = h('span', { class: 'mini-tile' });
  const stripText = h('span', { class: 'num' });

  function connector(captionKey) {
    return h('div', { class: 'connector', 'aria-hidden': 'true' }, icon('arrow'), h('span', {}, t(captionKey)));
  }

  // ---- rendering ----
  function renderPixel() {
    if (!pixel) {
      const text = enginePlaceholder(ctx);
      bgrLine.textContent = text; hsvLine.textContent = text;
      return;
    }
    const [b, g, r] = pixel.bgr; const [hh, s, v] = pixel.hsv;
    bgrLine.textContent = t('step4.pixel.bgr', { b, g, r });
    hsvLine.textContent = t('step4.pixel.hsv', { h: hh, s, v });
  }

  function checkSentence(ch, value, lo, hi, ok) {
    const wrap = ch === 'h' && lo > hi;
    if (wrap) return t(ok ? 'step4.check.passWrap' : 'step4.check.failWrap', { value, min: lo, max: hi });
    const channel = t({ h: 'step4.rule.hue', s: 'step4.rule.sat', v: 'step4.rule.val' }[ch]);
    return t(ok ? 'step4.check.pass' : 'step4.check.fail', { channel, value, min: lo, max: hi });
  }

  /** Put a sentence in the element, keeping each range like "0–30" on one line (a break inside it reads badly). */
  function setCheckText(el, text) {
    clear(el);
    text.split(/(\d+–\d+)/).forEach((part, i) => el.append(i % 2 ? h('span', { class: 'nowrap' }, part) : part));
  }

  const sameRule = (a, b) => a.lower.every((v, i) => v === b.lower[i]) && a.upper.every((v, i) => v === b.upper[i]);

  function renderResult(res, snapshot) {
    resultPanel.setAttribute('aria-busy', 'false');
    ['h', 's', 'v'].forEach((ch, i) => {
      const ok = res.checks[ch];
      const el = checkEls[ch];
      el.chip.className = `chip chip--${ok ? 'pass' : 'fail'}`;
      el.chip.textContent = '';
      el.chip.append(icon(ok ? 'check' : 'x'), t(ok ? 'a11y.pass' : 'a11y.fail'));
      setCheckText(el.text, checkSentence(ch, pixel.hsv[i], snapshot.lower[i], snapshot.upper[i], ok));
    });
    const pass = res.maskValue === 255;
    tile255.classList.toggle('is-active', pass);
    tile0.classList.toggle('is-active', !pass);
    sentence.textContent = t(pass ? 'step4.result.sentence.selected' : 'step4.result.sentence.not');
    why.textContent = t(pass ? 'step4.result.why.selected' : 'step4.result.why.not');
    stripTile.className = `mini-tile mini-tile--${pass ? '255' : '0'}`;
    clear(stripText).append(icon(pass ? 'check' : 'x'), t(pass ? 'step4.result.selected' : 'step4.result.notSelected'));
    live.set(t(pass ? 'step4.result.aria.selected' : 'step4.result.aria.not'));
    progress(pass, res, snapshot);
  }

  function progress(pass, res, snapshot) {
    if (pass) sawSelected = true; else sawNot = true;
    wrapTip.hidden = !(stage && stage.mode === 'free' && sawSelected && sawNot);
    // Guided targets. Only a result for the rule that is on screen now counts (an older frame may arrive late).
    if (!stage || stage.mode !== 'guided' || !sameRule(snapshot, rule.get())) return;
    const i = stage.active;
    if (i === E2 && snapshot.lower[0] >= 20 && !pass) stage.complete(E2);
    else if (i === E3 && snapshot.lower[0] === 0 && pass) stage.complete(E3);
    else if (i === E4 && snapshot.upper[2] <= 200 && !pass && res.checks.h) stage.complete(E4);
  }

  const request = rafThrottle(async () => {
    if (!pixel) return;
    const snapshot = rule.get();
    try {
      const res = await ctx.vision.thresholdPixel(pixel.hsv, snapshot.lower, snapshot.upper);
      if (!res) return;
      renderResult(res, snapshot);
    } catch (err) {
      if (err && err.code === 'restarted') return;
      resultPanel.setAttribute('aria-busy', 'false');
      for (const ch of ['h', 's', 'v']) { checkEls[ch].chip.textContent = ''; checkEls[ch].text.textContent = t('engine.unavailable'); }
    }
  });

  async function loadPixel() {
    try {
      const r = await ctx.vision.convertPixel(PIXEL_RGB, { channel: 'step4-pixel' });   // own channel: a stage 2 frame cannot supersede it
      if (!r) return;
      pixel = { bgr: r.bgr, hsv: r.hsv };
      rule.setPixel(pixel.hsv);
      renderPixel();
      request();
    } catch (err) {
      pixel = null; renderPixel();
      for (const ch of ['h', 's', 'v']) checkEls[ch].text.textContent = t('engine.unavailable');
    }
  }

  // ---- guided controls
  function setRule(values) { rule.setValues(values); updateSummary(); request(); }
  function lockFor(i) {
    const e = EXPERIMENTS[i];
    rule.lock(e.values, e.change);
    moreTag.hidden = i === E4;
  }
  function applyGuidedUi(on) {
    moreTag.hidden = !on || stage.active === E4;
    if (!on) rule.unlock();
  }

  stage = createStage(ctx, {
    n: 4,
    total: 4,
    lead: 'step4.purpose',                      // purpose before mechanism (W5): the line under the heading is the question
    understand: ['step4.understand.1', 'step4.understand.2', 'step4.understand.3', 'step4.understand.4', 'step4.lead'],
    checks: [
      { key: 'step4.check.1', correct: 'a', exp: E1, onAnswer: () => { stage.complete(E1); } },   // E1 completes on its answer, not on arrival
      { key: 'step4.check.2', correct: 'b', exp: E4 },
    ],
    freeChecks: ['step4.check.1', 'step4.check.2'],
    announceChange: [false, true, true, true],
    applyExperiment(i, why) {
      if (why !== 'lock') {
        setRule(EXPERIMENTS[i].values);
        if (i === E4) { if (moreBtn.getAttribute('aria-expanded') !== 'true') { setDisclosure(true); ctx.announce(t('step4.more.opened')); } }
        else setDisclosure(false);
      }
      lockFor(i);
    },
    applyFree() { applyGuidedUi(false); wrapTip.hidden = !(sawSelected && sawNot); },
    freeReset() { setRule(FREE_START); },
    valuesHold(i) {
      const e = EXPERIMENTS[i]; const cur = rule.values();
      return RULE_KEYS.every((key) => e.change.includes(key) || cur[key] === e.values[key]);
    },
    onMode(mode) { if (mode === 'free') wrapTip.hidden = !(sawSelected && sawNot); },
    after: (g) => (g.isDone(E4) ? [{ text: t('step4.end') }] : []),
  });

  stage.labCol.prepend(stickyStrip(stripTile, stripText));
  stage.labSlot.append(h('div', { class: 'rule-flow' },
    pixelPanel, connector('step4.connector.1'), rulePanel, connector('step4.connector.2'), resultPanel));
  updateSummary();
  renderPixel();
  for (const ch of ['h', 's', 'v']) checkEls[ch].text.textContent = '…';

  return {
    n: 4, section: stage.section, heading: stage.heading, stage,
    onEnter() { active = true; stage.start(); if (!pixel) loadPixel(); else request(); },
    onLeave() { active = false; },
    refresh() { if (active) { if (!pixel) loadPixel(); else request(); } },
    setUnlock: stage.setUnlock,
  };
}
