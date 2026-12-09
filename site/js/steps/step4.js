// Step 4: one fixed pixel, a changing rule, a result of 255 or 0. Three distinct panels: data, rule, result.
// The pixel's HSV and the pass/fail checks come from the worker (convert-pixel, threshold-pixel).
import { t, degrees, percent255 } from './copy.js';
import { h, icon, clear, createLive, rafThrottle } from './ui.js';
import { stepShell, createSwatch, enginePlaceholder, stickyStrip } from './common.js';
import { createRule } from './rule.js';

const PIXEL_RGB = [255, 128, 0];                    // orange: BGR 0,128,255 = HSV 15,255,255
const DEFAULT_RULE = { lower: [0, 0, 0], upper: [30, 255, 255] };   // H 0-30 (Iris M3): fail zone is max H 0-14, no wrap

export function createStep4(ctx) {
  const { section, heading, body } = stepShell(4);
  let pixel = null;                                  // { bgr, hsv } from the engine
  let active = false;
  let sawSelected = true;                            // the arrival state (default rule) is 255 and counts as the first 255
  let sawNot = false;
  let selectedAgain = false;
  let done = false;
  let lastPass = null;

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
    titles: { h: t('step4.rule.hue'), s: t('step4.rule.sat'), v: t('step4.rule.val') },
    initial: DEFAULT_RULE,
    onInput: () => { updateSummary(); request(); },
  });
  const moreBody = h('div', { class: 'more-body', id: 's4-more', hidden: true }, rule.groups.s.el, rule.groups.v.el);
  const summary = h('span', { class: 'more-summary num' });
  const moreBtn = h('button', { type: 'button', class: 'disclosure', 'aria-expanded': 'false', 'aria-controls': 's4-more' },
    h('span', { class: 'disclosure-main' }, h('span', { class: 'disclosure-label' }, t('step4.rule.more')), summary), icon('chevron'));
  moreBtn.addEventListener('click', () => {
    const open = moreBtn.getAttribute('aria-expanded') !== 'true';
    moreBtn.setAttribute('aria-expanded', String(open));
    moreBody.hidden = !open;
    summary.hidden = open;
  });
  function updateSummary() {
    const { lower, upper } = rule.get();
    summary.textContent = t('step4.rule.summary', { smin: lower[1], smax: upper[1], vmin: lower[2], vmax: upper[2] });
  }
  const rulePanel = h('div', { class: 'content-panel panel panel--rule' },
    h('h3', { class: 'panel-title' }, h('span', { class: 'badge', 'aria-hidden': 'true' }, '2'), t('step4.panel.rule')),
    h('p', { class: 'you-change' }, t('step4.panel.rule.note')),
    rule.groups.h.el, moreBtn, moreBody);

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
    checkList, h('div', { class: 'tiles' }, tile255, tile0), sentence, why, liveEl);

  const stripTile = h('span', { class: 'mini-tile' });
  const stripText = h('span', { class: 'num' });

  // ---- prompts ----
  const prompt = h('p', { class: 'prompt' }, t('step4.prompt.start'));
  const tipFirst = h('p', { class: 'tip' }, t('step4.tip.first'));
  const wrapTip = h('p', { class: 'tip', hidden: true }, t('tip.wrap'));

  function connector(captionKey) {
    return h('div', { class: 'connector', 'aria-hidden': 'true' }, icon('arrow'), h('span', {}, t(captionKey)));
  }

  body.append(
    stickyStrip(stripTile, stripText),
    h('div', { class: 'step-grid step-grid--4' },
      pixelPanel, connector('step4.connector.1'), rulePanel, connector('step4.connector.2'), resultPanel),
    prompt, tipFirst, wrapTip,
  );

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
    progress(pass);
  }

  function progress(pass) {
    if (pass) { sawSelected = true; if (sawNot) selectedAgain = true; } else { sawNot = true; selectedAgain = false; }
    lastPass = pass;
    const both = sawSelected && sawNot;
    if (both && !done) { done = true; ctx.markDone(4); }
    // prompts in order: start -> back -> done
    tipFirst.hidden = sawNot;
    if (!sawNot) prompt.textContent = t('step4.prompt.start');
    else if (!selectedAgain) prompt.textContent = t('step4.prompt.back');
    prompt.hidden = sawNot && selectedAgain;
    wrapTip.hidden = !both;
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
      const r = await ctx.vision.convertPixel(PIXEL_RGB, { channel: 'step4-pixel' });   // own channel: a step 2 frame cannot supersede it
      if (!r) return;
      pixel = { bgr: r.bgr, hsv: r.hsv };
      renderPixel();
      request();
    } catch (err) {
      pixel = null; renderPixel();
      for (const ch of ['h', 's', 'v']) checkEls[ch].text.textContent = t('engine.unavailable');
    }
  }

  updateSummary();
  renderPixel();
  for (const ch of ['h', 's', 'v']) checkEls[ch].text.textContent = '…';

  return {
    n: 4, section, heading,
    onEnter() { active = true; if (!pixel) loadPixel(); else request(); },
    onLeave() { active = false; },
    refresh() { if (active) { if (!pixel) loadPixel(); else request(); } },
    isDone: () => done,
    get lastPass() { return lastPass; },
  };
}
