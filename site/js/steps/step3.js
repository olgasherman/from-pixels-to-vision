// Stage 3: build a color with H, S and V. The swatch AND the BGR readout both come from the same hsv-to-color result
// (no JS HSV->RGB, no CSS hsl(): HSL is not HSV). Sliders are never disabled while the engine loads.
// V1's progressive reveal stays (Hue first, then Saturation, then Value), plus a "Show all three sliders" button.
import { t, degrees, percent255 } from './copy.js';
import { h, createLive, rafThrottle, sliderPair, disclosure } from './ui.js';
import { stepShell, card, tryIt, createSwatch, enginePlaceholder, stickyStrip } from './common.js';

const START = { h: 60, s: 255, v: 192 };            // BGR (0, 192, 0), the same green as stage 4 (Iris, hsv-to-color)
const START_RESULT = { rgb: [0, 192, 0], bgr: [0, 192, 0] };   // 🔎 Iris V3 numbers: shown at once, then recomputed by the engine

export function createStep3(ctx) {
  const { section, heading, body } = stepShell(3);
  const hsv = { ...START };
  const moved = { h: false, s: false, v: false };
  const shown = { h: true, s: false, v: false };
  let active = false;
  let done = false;
  let result = START_RESULT;                         // { rgb, bgr }

  const swatch = createSwatch();
  swatch.set(START_RESULT.rgb);
  const miniSwatch = createSwatch({ big: false });
  miniSwatch.set(START_RESULT.rgb);
  const bgrLine = h('p', { class: 'readout-l num', 'aria-busy': 'false' });
  const stripText = h('span', { class: 'num' });
  const liveEl = h('div', { class: 'sr-only' });
  const live = createLive(liveEl);

  const defs = {
    h: { max: 179, key: 'hue', unit: (v) => `= ${degrees(v)}°`, vt: (v) => t('a11y.valuetext.h', { h: v, deg: degrees(v) }) },
    s: { max: 255, key: 'sat', unit: (v) => `= ${percent255(v)} %`, vt: (v) => t('a11y.valuetext.s', { s: v, pct: percent255(v) }) },
    v: { max: 255, key: 'val', unit: (v) => `= ${percent255(v)} %`, vt: (v) => t('a11y.valuetext.v', { v, pct: percent255(v) }) },
  };
  const pairs = {};
  const newTags = {};
  const rows = {};
  for (const ch of ['h', 's', 'v']) {
    const d = defs[ch];
    pairs[ch] = sliderPair({
      id: `s3-${ch}`, label: t(`step3.${d.key}.label`), min: 0, max: d.max, value: hsv[ch],
      valuetext: d.vt, unit: d.unit, track: ch === 'h' ? 'hue' : 'legend',
      onInput: (v) => { hsv[ch] = v; onMoved(ch); },
    });
    if (ch !== 'h') {
      newTags[ch] = h('span', { class: 'tag-new', hidden: true }, t('step3.new'));
      pairs[ch].labelEl.after(newTags[ch]);
    }
    rows[ch] = h('div', { class: 'reveal-row', hidden: ch !== 'h' }, pairs[ch].el);
  }

  // The hint and the button sit next to the first slider, so nobody has to complete a task to see the other two.
  const showAllBtn = h('button', { type: 'button', class: 'btn btn-secondary' }, t('step3.showAll'));
  const hint = h('p', { class: 'hint' }, t('step3.hint.s'));
  const revealBox = h('div', { class: 'reveal-help' }, hint, showAllBtn);
  const resetBtn = h('button', { type: 'button', class: 'btn btn-secondary' }, t('step3.reset'));

  function reveal(ch, { announce = true } = {}) {
    if (shown[ch]) return;
    shown[ch] = true;
    rows[ch].hidden = false;
    newTags[ch].hidden = moved[ch];
    if (announce) ctx.announce(t(`step3.reveal.${ch}`));
  }
  function updateReveal() {
    hint.textContent = t(shown.s ? 'step3.hint.v' : 'step3.hint.s');
    revealBox.hidden = shown.s && shown.v;
  }

  function markMoved(ch) {
    if (moved[ch]) return;
    moved[ch] = true;
    if (newTags[ch]) newTags[ch].hidden = true;
    if (!done && moved.h && moved.s && moved.v) { done = true; ctx.markDone(3); }
  }
  function onMoved(ch) {
    request();
    renderValues();
    markMoved(ch);
    if (ch === 'h') reveal('s');
    else if (ch === 's') reveal('v');
    updateReveal();
  }

  showAllBtn.addEventListener('click', () => {
    const had = { s: shown.s, v: shown.v };
    reveal('s', { announce: false }); reveal('v', { announce: false });
    newTags.s.hidden = true; newTags.v.hidden = true;
    ctx.announce([had.s ? '' : t('step3.reveal.s'), had.v ? '' : t('step3.reveal.v')].filter(Boolean).join(' '));
    updateReveal();
    pairs.s.slider.focus({ preventScroll: true });      // the button is gone: keep keyboard focus in the card
  });

  function setHsv(next) {
    for (const ch of ['h', 's', 'v']) if (next[ch] !== undefined) { hsv[ch] = next[ch]; pairs[ch].set(next[ch]); }
    renderValues();
    request();
  }
  resetBtn.addEventListener('click', () => { setHsv(START); ctx.announce(t('step3.reset.done')); });

  // Legend gradients for the S and V tracks (a legend, not a judged color): HSV to HSL, plain arithmetic.
  // The swatch and BGR readout never use this. They come from the engine's hsv-to-color result.
  function legendColor(hDeg, s01, v01) {
    const l = v01 * (1 - s01 / 2);
    const sl = l === 0 || l === 1 ? 0 : (v01 - l) / Math.min(l, 1 - l);
    return `hsl(${hDeg} ${(sl * 100).toFixed(1)}% ${(l * 100).toFixed(1)}%)`;
  }
  function renderValues() {
    const hDeg = degrees(hsv.h);
    pairs.s.setTrack(legendColor(hDeg, 0, hsv.v / 255), legendColor(hDeg, 1, hsv.v / 255));
    pairs.v.setTrack(legendColor(hDeg, hsv.s / 255, 0), legendColor(hDeg, hsv.s / 255, 1));
    stripText.textContent = `H ${hsv.h} · S ${hsv.s} · V ${hsv.v}`;
  }

  function renderResult() {
    bgrLine.setAttribute('aria-busy', result ? 'false' : 'true');
    if (!result) {
      bgrLine.textContent = enginePlaceholder(ctx);
      return;
    }
    const [b, g, r] = result.bgr;
    swatch.set(result.rgb); miniSwatch.set(result.rgb);
    bgrLine.textContent = t('step3.bgr', { b, g, r });
    live.set(bgrLine.textContent);
  }

  const request = rafThrottle(async () => {
    const wanted = [hsv.h, hsv.s, hsv.v];
    try {
      const r = await ctx.vision.hsvToColor(wanted);
      if (!r) return;
      result = { rgb: r.rgb, bgr: r.bgr };
      renderResult();
    } catch (err) {
      if (err && err.code === 'restarted') return;
      result = null; renderResult();
    }
  });

  const setBtn = h('button', { type: 'button', class: 'btn btn-secondary' }, t('step3.sat50.set'));
  setBtn.addEventListener('click', () => {
    reveal('s', { announce: false }); reveal('v', { announce: false });
    newTags.s.hidden = true; newTags.v.hidden = true;
    updateReveal();
    setHsv({ h: 60, v: 128 });
    ctx.announce(t('step3.sat50.done'));
  });
  const qGray = disclosure(t('step3.q.gray'), h('p', {}, t('step3.a.gray')));
  const qSat = disclosure(t('step3.q.sat50'), h('p', {}, t('step3.a.sat50')), h('div', { class: 'btn-row' }, setBtn));

  body.append(
    stickyStrip(miniSwatch.el, stripText),
    h('div', { class: 'cards cards--2' },
      card(null, rows.h, revealBox, rows.s, rows.v, h('div', { class: 'btn-row card-foot' }, resetBtn)),
      card(null, swatch.el, bgrLine, liveEl)),
    tryIt({ instruction: t('step3.try'), questions: [qGray, qSat] }),
  );
  renderValues();
  renderResult();
  updateReveal();

  return {
    n: 3, section, heading,
    onEnter() { active = true; request(); },
    onLeave() { active = false; },
    refresh() { if (active) request(); },
    isDone: () => done,
  };
}
