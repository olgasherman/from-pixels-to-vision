// Stage 3: H, S and V one at a time. All three sliders are visible from the start. Guided: one (experiment 5: two) is enabled.
// The swatch AND the BGR readout both come from the same hsv-to-color result (no JS HSV->RGB, no CSS hsl(): HSL is not HSV).
import { t, degrees, percent255 } from './copy.js';
import { h, createLive, rafThrottle, sliderPair } from './ui.js';
import { panel, createSwatch, enginePlaceholder, stickyStrip } from './common.js';
import { createStage } from './guide.js';

// The five experiments (ux-flow section 8). `change` names the enabled controls; everything else is fixed at `values`.
const EXPERIMENTS = [
  { values: { h: 60, s: 255, v: 255 }, change: ['h'] },
  { values: { h: 60, s: 255, v: 255 }, change: ['s'] },
  { values: { h: 60, s: 255, v: 255 }, change: ['v'] },
  { values: { h: 60, s: 255, v: 128 }, change: ['s'] },
  { values: { h: 60, s: 0, v: 128 }, change: ['h', 's'] },
];
const FREE_START = { h: 60, s: 255, v: 255 };
const LOW = 10;                 // "toward 0": S or V reaching 10 or less completes the experiment
const E5 = 4;

export function createStep3(ctx) {
  const hsv = { ...FREE_START };
  let active = false;
  let result = null;                                // { rgb, bgr } from the engine
  let stage = null;
  let track = null;                                 // per-experiment progress, reset whenever starting values load

  const swatch = createSwatch();
  swatch.setPending();
  const miniSwatch = createSwatch({ big: false });
  miniSwatch.setPending('');
  const bgrLine = h('p', { class: 'readout num', 'aria-busy': 'true' });
  const stripText = h('span', { class: 'num' });
  const liveEl = h('div', { class: 'sr-only' });
  const live = createLive(liveEl);

  const defs = {
    h: { max: 179, key: 'hue', unit: (v) => `= ${degrees(v)}°`, vt: (v) => t('a11y.valuetext.h', { h: v, deg: degrees(v) }) },
    s: { max: 255, key: 'sat', unit: (v) => `= ${percent255(v)} %`, vt: (v) => t('a11y.valuetext.s', { s: v, pct: percent255(v) }) },
    v: { max: 255, key: 'val', unit: (v) => `= ${percent255(v)} %`, vt: (v) => t('a11y.valuetext.v', { v, pct: percent255(v) }) },
  };
  const pairs = {};
  for (const ch of ['h', 's', 'v']) {
    const d = defs[ch];
    pairs[ch] = sliderPair({
      id: `s3-${ch}`, label: t(`step3.${d.key}.label`), min: 0, max: d.max, value: hsv[ch],
      valuetext: d.vt, unit: d.unit, track: ch === 'h' ? 'hue' : 'legend',
      onInput: (v) => { hsv[ch] = v; request(); renderValues(); onStudentInput(ch); },
    });
  }

  function resetTrack(i) {
    track = { hLo: hsv.h, hHi: hsv.h, anchor: null, aLo: 0, aHi: 0, part1: false };
    if (i === E5) track.anchor = null;
  }

  // The student moved a control. Check the target of the active experiment (guided only).
  function onStudentInput(ch) {
    if (!stage || stage.mode !== 'guided') return;
    const i = stage.active;
    if (ch === 'h') { track.hLo = Math.min(track.hLo, hsv.h); track.hHi = Math.max(track.hHi, hsv.h); }
    if (i === 0 && ch === 'h' && track.hHi - track.hLo >= 120) stage.complete(0);
    else if (i === 1 && ch === 's' && hsv.s <= LOW) stage.complete(1);
    else if (i === 2 && ch === 'v' && hsv.v <= LOW) stage.complete(2);
    else if (i === 3 && ch === 's' && hsv.s <= LOW) stage.complete(3);
    else if (i === E5) {
      // Part 1: H moved by 30 or more while S is 0. Part 2: S raised to 20 or more, then H moved by 30 or more.
      if (hsv.s === 0 && ch === 'h' && !track.part1 && track.hHi - track.hLo >= 30) { track.part1 = true; stage.revealPart(E5, 1); }
      if (ch === 's' && hsv.s >= 20 && track.anchor === null) { track.anchor = hsv.h; track.aLo = hsv.h; track.aHi = hsv.h; }
      if (ch === 'h' && track.anchor !== null) {
        track.aLo = Math.min(track.aLo, hsv.h); track.aHi = Math.max(track.aHi, hsv.h);
        if (track.aHi - track.aLo >= 30) stage.complete(E5);
      }
    }
  }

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
    if (!result) { bgrLine.textContent = enginePlaceholder(ctx); return; }
    const [b, g, r] = result.bgr;
    swatch.set(result.rgb); miniSwatch.set(result.rgb);
    bgrLine.textContent = t('step3.bgr', { b, g, r });
    live.set(bgrLine.textContent);
  }

  // One throttled request, however many sliders were set (Load starting values sets three at once: Felix FLOW-3).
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

  function setValues(v) {
    Object.assign(hsv, v);
    for (const ch of ['h', 's', 'v']) pairs[ch].set(hsv[ch]);
    renderValues();
    request();
  }
  function lockFor(i) {
    const e = EXPERIMENTS[i];
    for (const ch of ['h', 's', 'v']) {
      if (e.change.includes(ch)) pairs[ch].guide('change');
      else pairs[ch].guide('fixed', { value: e.values[ch] });
    }
  }

  stage = createStage(ctx, {
    n: 3,
    total: 5,
    understand: ['step3.understand.h', 'step3.understand.s', 'step3.understand.v', 'step3.understand.s0', 'step3.understand.units'],
    checks: [{ key: 'step3.check.1', correct: 'b', exp: E5 }],
    freeChecks: ['step3.check.1'],
    announceChange: [true, true, true, true, false],
    applyExperiment(i, why) {
      if (why !== 'lock') { setValues(EXPERIMENTS[i].values); resetTrack(i); }
      lockFor(i);
    },
    applyFree() { for (const ch of ['h', 's', 'v']) pairs[ch].guide(null); },
    freeReset() { setValues(FREE_START); },
    valuesHold(i) {
      const e = EXPERIMENTS[i];
      return ['h', 's', 'v'].every((ch) => e.change.includes(ch) || hsv[ch] === e.values[ch]);
    },
    after: (g) => (g.isDone(3) || g.isDone(E5) ? [{ text: t('step3.gray') }] : []),
  });

  stage.labCol.prepend(stickyStrip(miniSwatch.el, stripText));
  stage.labSlot.append(h('div', { class: 'lab-split lab-split--sliders' },
    h('div', { class: 'lab-main' }, panel(null, pairs.h.el, pairs.s.el, pairs.v.el)),
    h('div', { class: 'lab-side' }, panel(t('step1.swatch.label'), swatch.el, bgrLine, liveEl))));
  renderValues(); renderResult();

  return {
    n: 3, section: stage.section, heading: stage.heading, stage,
    onEnter() { active = true; stage.start(); request(); },
    onLeave() { active = false; },
    refresh() { if (active) request(); },
    setUnlock: stage.setUnlock,
  };
}
