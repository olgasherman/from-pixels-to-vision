// Step 3: H, S and V one at a time. The swatch AND the BGR readout both come from the same hsv-to-color result
// (no JS HSV->RGB, no CSS hsl(): HSL is not HSV). Sliders are never disabled while the engine loads.
import { t, degrees, percent255 } from './copy.js';
import { h, createLive, rafThrottle, sliderPair } from './ui.js';
import { stepShell, panel, createSwatch, enginePlaceholder, stickyStrip } from './common.js';

export function createStep3(ctx) {
  const { section, heading, body } = stepShell(3);
  const hsv = { h: 15, s: 255, v: 255 };           // always starts orange, so the aha is predictable
  const moved = { h: false, s: false, v: false };
  let active = false;
  let done = false;
  let result = null;                                // { rgb, bgr } from the engine

  const swatch = createSwatch();
  swatch.setPending();
  const miniSwatch = createSwatch({ big: false });
  miniSwatch.setPending('');
  const bgrLine = h('p', { class: 'readout num', 'aria-busy': 'true' });
  const valueLines = {
    h: h('p', { class: 'readout-sub num' }),
    s: h('p', { class: 'readout-sub num', hidden: true }),
    v: h('p', { class: 'readout-sub num', hidden: true }),
  };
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
      valuetext: d.vt, unit: d.unit,
      onInput: (v) => { hsv[ch] = v; onMoved(ch); },
    });
    if (ch !== 'h') {
      newTags[ch] = h('span', { class: 'tag-new' }, t('step3.new'));
      pairs[ch].labelEl.after(newTags[ch]);
    }
    rows[ch] = h('div', { class: 'reveal-row', hidden: ch !== 'h' }, pairs[ch].el);
  }
  const hints = {
    h: h('p', { class: 'hint' }, t('step3.hint.s')),
    s: h('p', { class: 'hint', hidden: true }, t('step3.hint.v')),
  };
  const tips = {
    h: h('p', { class: 'tip' }, t('step3.hue.tip')),
    s: h('p', { class: 'tip', hidden: true }, t('step3.sat.tip')),
    v: h('p', { class: 'tip', hidden: true }, t('step3.val.tip')),
  };
  const gray = h('p', { class: 'insight', hidden: true }, t('step3.gray'));
  const doneNote = h('p', { class: 'insight', hidden: true }, t('step3.done'));

  function onMoved(ch) {
    request();
    renderValues();
    if (moved[ch]) return;
    moved[ch] = true;
    if (newTags[ch]) newTags[ch].hidden = true;
    if (ch === 'h') {
      hints.h.hidden = true;
      rows.s.hidden = false; hints.s.hidden = false; tips.s.hidden = false;
      valueLines.s.hidden = false;
      ctx.announce(t('step3.reveal.s'));
    } else if (ch === 's') {
      hints.s.hidden = true;
      rows.v.hidden = false; tips.v.hidden = false; valueLines.v.hidden = false;
      ctx.announce(t('step3.reveal.v'));
    } else {
      gray.hidden = false; doneNote.hidden = false;
    }
    if (!done && moved.h && moved.s && moved.v) { done = true; ctx.markDone(3); }
  }

  function renderValues() {
    valueLines.h.textContent = t('step3.hue.value', { h: hsv.h, deg: degrees(hsv.h) });
    valueLines.s.textContent = t('step3.sat.value', { s: hsv.s, pct: percent255(hsv.s) });
    valueLines.v.textContent = t('step3.val.value', { v: hsv.v, pct: percent255(hsv.v) });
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
    stripText.textContent = bgrLine.textContent;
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

  body.append(stickyStrip(miniSwatch.el, stripText), h('div', { class: 'step-grid' },
    h('div', { class: 'col-controls' },
      panel(null,
        rows.h, hints.h, tips.h,
        rows.s, hints.s, tips.s,
        rows.v, tips.v,
      ),
      gray, doneNote,
    ),
    h('div', { class: 'col-result' },
      panel(t('step1.swatch.label'), swatch.el, bgrLine, valueLines.h, valueLines.s, valueLines.v, liveEl),
    ),
  ));
  renderValues();
  renderResult();

  return {
    n: 3, section, heading,
    onEnter() { active = true; request(); },
    onLeave() { active = false; },
    refresh() { if (active) request(); },
    isDone: () => done,
  };
}
