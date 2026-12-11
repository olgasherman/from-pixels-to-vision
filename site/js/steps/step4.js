// Stage 4: creating a mask. One fixed pixel, a rule you change, a result of 255 (white) or 0 (black).
// Three cards stay visible together: the pixel, the rule, the mask. The pixel's HSV and the pass/fail checks come from
// the worker (convert-pixel, threshold-pixel). Nothing here calls cv.*.
import { t } from './copy.js';
import { h, icon, clear, createLive, rafThrottle, disclosure } from './ui.js';
import { stepShell, tryIt, createSwatch, enginePlaceholder, stickyStrip } from './common.js';
import { createRule } from './rule.js';

const PIXEL_RGB = [0, 192, 0];                      // BGR (0, 192, 0) = HSV (60, 255, 192). 🔎 Iris V3 numbers, round trip exact
const PIXEL_HSV = [60, 255, 192];                   // shown at once; the engine's own convert-pixel answer is what the rule is checked against
const DEFAULT_RULE = { lower: [45, 0, 0], upper: [75, 255, 255] };   // H 45–75, S and V unrestricted

export function createStep4(ctx) {
  const { section, heading, body } = stepShell(4);
  let pixel = null;                                  // { bgr, hsv } from the engine
  let active = false;
  let done = false;
  let lastPass = null;
  let lastReason = '';

  // ---- card 1: the fixed pixel ----
  const swatch = createSwatch();
  swatch.set(PIXEL_RGB);                             // the pixel never changes
  // W-05: a sentence in the body font; each "Name = value" is one unbreakable piece so it can only wrap between pieces
  const pixelLine = h('p', { class: 'pixel-line' });
  t('step4.pixel.hsv', { h: PIXEL_HSV[0], s: PIXEL_HSV[1], v: PIXEL_HSV[2] }).split(/(?<=,) /)
    .forEach((part, i) => pixelLine.append(i ? ' ' : '', h('span', { class: 'nowrap' }, part)));
  const pixelCard = h('div', { class: 'card panel panel--data' },
    h('h2', { class: 'panel-title' }, h('span', { class: 'badge', 'aria-hidden': 'true' }, '1'), t('step4.panel.pixel')),
    swatch.el,
    pixelLine,
    h('p', { class: 'note' }, t('step4.pixel.note')));

  // ---- card 2: your green rule ----
  const rule = createRule({
    id: 's4',
    titles: { h: t('step4.rule.hue'), s: t('step5.rule.sat'), v: t('step5.rule.val') },
    initial: DEFAULT_RULE,
    onInput: () => { updateSummary(); request(); if (!done) { done = true; ctx.markDone(4); } },
  });
  const hp = rule.groups.h.parts;
  const sliderNote = h('p', { class: 'rule-limits' });          // "Saturation and Value: unrestricted" or the restriction
  const limits = disclosure(t('step4.rule.more'), rule.groups.s.el, rule.groups.v.el);
  limits.el.classList.add('q--limits');
  const resetBtn = h('button', { type: 'button', class: 'btn btn-secondary btn-sm', id: 's4-reset' }, t('rule.reset'));
  function updateSummary() {
    const { lower, upper } = rule.get();
    const free = lower[1] === 0 && upper[1] === 255 && lower[2] === 0 && upper[2] === 255;
    sliderNote.textContent = free ? t('step4.rule.unrestricted') : t('step4.rule.summary', { smin: lower[1], smax: upper[1], vmin: lower[2], vmax: upper[2] });
  }
  const ruleCard = h('div', { class: 'card panel panel--rule' },
    h('div', { class: 'panel-head' },
      h('h2', { class: 'panel-title' }, h('span', { class: 'badge', 'aria-hidden': 'true' }, '2'), t('step4.panel.rule')), resetBtn),
    h('div', { class: 'rule-sliders' }, hp.min, hp.max),
    h('div', { class: 'range-block' }, hp.strip, hp.caption, hp.note),
    sliderNote, limits.el);

  // ---- card 3: the mask ----
  const resultNum = h('span', { class: 'mask-num num' }, '…');          // W-02: the 255 or 0 is drawn inside the rectangle
  const maskRect = h('div', { class: 'mask-rect is-pending', role: 'img', 'aria-label': t('step4.panel.result') }, resultNum);
  const resultWords = h('span', { class: 'mask-words' });
  const resultLine = h('p', { class: 'mask-result' }, resultWords);
  const legendEl = h('p', { class: 'mask-caption' }, t('step4.mask.caption'));
  const reasonEl = h('p', { class: 'mask-reason' });
  const checkEls = {};
  const checkList = h('ul', { class: 'checks', hidden: true });
  for (const ch of ['h', 's', 'v']) {
    checkEls[ch] = { chip: h('span', { class: 'chip' }), text: h('span', { class: 'check-text' }) };
    checkList.append(h('li', { class: 'check', 'data-channel': ch }, checkEls[ch].chip, checkEls[ch].text));
  }
  const liveEl = h('div', { class: 'sr-only' });
  const live = createLive(liveEl, 600);
  const maskCard = h('div', { class: 'card panel panel--result', 'aria-busy': 'true' },
    h('h2', { class: 'panel-title' }, h('span', { class: 'badge', 'aria-hidden': 'true' }, '3'), t('step4.panel.result')),
    maskRect, resultLine, legendEl, reasonEl, checkList, liveEl);
  limits.el.addEventListener('toggle', () => { checkList.hidden = !limits.el.open; });   // per-channel lines only while S / V limits are open

  const stripTile = h('span', { class: 'mini-tile' });
  const stripText = h('span', { class: 'num' });

  // ---- TRY IT ----
  const qWrap = disclosure(t('rule.q.wrap'), h('p', {}, t('rule.a.wrap')));
  const tryBox = tryIt({ instruction: t('step4.try'), lines: [t('step4.mask.explain')], questions: [qWrap] });

  body.append(
    stickyStrip(stripTile, stripText),
    h('div', { class: 'cards cards--3' }, pixelCard, ruleCard, maskCard),
    tryBox,
  );

  // ---- rendering ----
  function checkSentence(ch, value, lo, hi, ok) {
    const wrap = ch === 'h' && lo > hi;
    if (ch !== 'h' && lo > hi) return t('step4.check.empty', { channel: t({ s: 'step4.rule.sat', v: 'step4.rule.val' }[ch]), min: lo, max: hi });   // I3-05
    if (wrap) return t(ok ? 'step4.check.passWrap' : 'step4.check.failWrap', { value, min: lo, max: hi });
    const channel = t({ h: 'step4.rule.hue', s: 'step4.rule.sat', v: 'step4.rule.val' }[ch]);
    return t(ok ? 'step4.check.pass' : 'step4.check.fail', { channel, value, min: lo, max: hi });
  }

  /** Put a sentence in the element, keeping each range like "0–30" on one line (a break inside it reads badly). */
  function setNoBreak(el, text) {
    clear(el);
    text.split(/(\d+–\d+)/).forEach((part, i) => el.append(i % 2 ? h('span', { class: 'nowrap' }, part) : part));
  }

  function reasonText(res, snapshot) {
    const hue = pixel.hsv[0];
    const lo = snapshot.lower[0]; const hi = snapshot.upper[0];
    const wrap = lo > hi;
    if (res.maskValue === 255) return t(wrap ? 'step4.mask.inWrap' : 'step4.mask.in', { h: hue, min: lo, max: hi });
    if (res.checks.h) {                                 // hue passes, so a Saturation or Value limit made the mask black
      const ch = !res.checks.s ? 's' : 'v';
      const i = ch === 's' ? 1 : 2;
      const vars = { h: hue, min: lo, max: hi, channel: t(ch === 's' ? 'step4.rule.sat' : 'step4.rule.val').toLowerCase(), value: pixel.hsv[i], lo: snapshot.lower[i], hi: snapshot.upper[i] };
      if (vars.lo > vars.hi) return t('step4.mask.emptyFail', vars);       // I3-05: min above max, so no value can pass
      return t(wrap ? 'step4.mask.otherFailWrap' : 'step4.mask.otherFail', vars);   // I3-01: "or more, or ... or less" when the hue wraps
    }
    return t(wrap ? 'step4.mask.outWrap' : 'step4.mask.out', { h: hue, min: lo, max: hi });
  }

  function renderResult(res, snapshot) {
    maskCard.setAttribute('aria-busy', 'false');
    ['h', 's', 'v'].forEach((ch, i) => {
      const ok = res.checks[ch];
      const el = checkEls[ch];
      el.chip.className = `chip chip--${ok ? 'pass' : 'fail'}`;
      el.chip.textContent = '';
      el.chip.append(icon(ok ? 'check' : 'x'), t(ok ? 'a11y.pass' : 'a11y.fail'));
      setNoBreak(el.text, checkSentence(ch, pixel.hsv[i], snapshot.lower[i], snapshot.upper[i], ok));
    });
    const pass = res.maskValue === 255;
    const [num, words] = t(pass ? 'step4.mask.yes' : 'step4.mask.no').split(' · ');
    maskRect.className = `mask-rect mask-rect--${pass ? '255' : '0'}`;
    maskRect.setAttribute('aria-label', `${t('step4.panel.result')}: ${num}`);
    resultNum.textContent = num;
    clear(resultWords).append(icon(pass ? 'check' : 'x'), words);
    resultLine.classList.toggle('is-yes', pass); resultLine.classList.toggle('is-no', !pass);
    const reason = reasonText(res, snapshot);
    setNoBreak(reasonEl, reason);
    stripTile.className = `mini-tile mini-tile--${pass ? '255' : '0'}`;
    clear(stripText).append(icon(pass ? 'check' : 'x'), t(pass ? 'step4.mask.yes' : 'step4.mask.no'));
    // Announce only when the result flips (or its cause changes between channels), not on every slider tick.
    const cause = res.checks.h ? (res.checks.s ? (res.checks.v ? 'ok' : 'v') : 's') : 'h';
    if (pass !== lastPass || cause !== lastReason) {
      live.set(`${t(pass ? 'step4.mask.aria.yes' : 'step4.mask.aria.no', { h: pixel.hsv[0] })} ${reason}`);
    }
    lastPass = pass; lastReason = cause;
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
      maskCard.setAttribute('aria-busy', 'false');
      maskRect.className = 'mask-rect is-pending';
      resultNum.textContent = ''; clear(resultWords).append(t('engine.unavailable'));
      for (const ch of ['h', 's', 'v']) { checkEls[ch].chip.textContent = ''; checkEls[ch].text.textContent = t('engine.unavailable'); }
    }
  });

  async function loadPixel() {
    try {
      const r = await ctx.vision.convertPixel(PIXEL_RGB, { channel: 'step4-pixel' });   // own channel: a stage 2 frame cannot supersede it
      if (!r) return;
      pixel = { bgr: r.bgr, hsv: r.hsv };
      request();
    } catch (err) {
      pixel = null;
      resultNum.textContent = ''; clear(resultWords).append(t('engine.unavailable'));
    }
  }

  resetBtn.addEventListener('click', () => {
    rule.set(DEFAULT_RULE.lower, DEFAULT_RULE.upper);
    updateSummary();
    request();
    ctx.announce(t('rule.reset.done'));
  });

  updateSummary();
  for (const ch of ['h', 's', 'v']) checkEls[ch].text.textContent = '…';
  stripText.textContent = '…';

  return {
    n: 4, section, heading,
    onEnter() {
      active = true;
      if (!pixel) { enginePlaceholder(ctx); loadPixel(); } else request();
    },
    onLeave() { active = false; },
    refresh() { if (active) { if (!pixel) loadPixel(); else request(); } },
    isDone: () => done,
    get lastPass() { return lastPass; },
  };
}
