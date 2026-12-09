// Step 2: the same color in two encodings. HSV comes from the worker (RGBA -> RGB -> HSV), never from JS.
import { t, degrees, percent255 } from './copy.js';
import { h, icon, createLive, rafThrottle } from './ui.js';
import { stepShell, panel, createSwatch, bgrSliders, enginePlaceholder, sameRgb } from './common.js';

const PINK_RGB = [255, 128, 128];     // B 128, G 128, R 255
const RED_RGB = [255, 0, 0];          // B 0, G 0, R 255

export function createStep2(ctx) {
  const { section, heading, body } = stepShell(2);
  const color = ctx.color;
  let hsv = null;                      // last HSV from the engine, for the current color
  let baseline = null;                 // { rgb, hsv|null }: what "changed" is measured against
  let commits = 0;                     // committed color changes while step 2 is open
  let done = false;
  let active = false;

  const swatch = createSwatch();
  const liveEl = h('div', { class: 'sr-only' });
  const live = createLive(liveEl);
  const answer = h('p', { class: 'insight', hidden: true }, t('step2.answer'));

  const sliders = bgrSliders('s2', color, {
    onInput() { requestHsv(); },
    onCommit() {
      if (!active) return;
      commits += 1;
      if (!done && commits >= 2) { done = true; ctx.markDone(2); }
    },
  });

  const rows = {};
  for (const key of ['h', 's', 'v']) {
    const value = h('span', { class: 'hsv-value num' });
    const tag = h('span', { class: 'tag tag--changed', hidden: true }, icon('delta'), t('step2.changed'));
    rows[key] = { value, tag, el: h('div', { class: 'hsv-row' }, h('span', { class: 'letter-chip', 'aria-hidden': 'true' }, key.toUpperCase()), h('span', { class: 'hsv-value-wrap' }, h('span', { class: 'sr-only' }, t(`step2.${key}`) + ': '), value), h('span', { class: 'tag-slot' }, tag)) };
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
    rows.h.value.textContent = t('step2.h.value', { h: hh, deg: degrees(hh) });
    rows.s.value.textContent = t('step2.s.value', { s, pct: percent255(s) });
    rows.v.value.textContent = t('step2.v.value', { v, pct: percent255(v) });
    ['h', 's', 'v'].forEach((k, i) => { rows[k].tag.hidden = !(baseline && baseline.hsv && baseline.hsv[i] !== hsv[i]); });
    live.set(`${rows.h.value.textContent}. ${rows.s.value.textContent}. ${rows.v.value.textContent}.`);
  }

  function renderColor() {
    const rgb = color.get();
    swatch.set(rgb);
    answer.hidden = !sameRgb(rgb, PINK_RGB);
  }

  const requestHsv = rafThrottle(async () => {
    const rgb = [...color.get()];
    try {
      const r = await ctx.vision.convertPixel(rgb);
      if (!r) return;                                       // superseded: draw nothing
      if (!sameRgb(rgb, color.get())) return;
      hsv = r.hsv;
      // Baseline: the arrival color, until the color is exactly red; then red.
      if (baseline && !baseline.hsv && sameRgb(rgb, baseline.rgb)) baseline.hsv = r.hsv;
      if (sameRgb(rgb, RED_RGB)) baseline = { rgb: [...RED_RGB], hsv: r.hsv };
      renderHsv();
    } catch (err) {
      if (err && err.code === 'restarted') return;
      hsv = null; renderHsv();
    }
  });

  color.subscribe((_, source) => { if (source !== 's2') sliders.sync(); renderColor(); if (active) requestHsv(); });

  body.append(
    h('div', { class: 'step-grid step-grid--2' },
      h('div', { class: 'col-swatch' }, panel(t('step1.swatch.label'), swatch.el)),
      h('div', { class: 'col-panels' },
        h('div', { class: 'two-panels' },
          panel(t('step2.bgr.title'), sliders.el),
          panel(t('step2.hsv.title'), hsvPanelBody, liveEl),
        ),
        h('p', { class: 'note' }, t('step2.why')),
        h('p', { class: 'note' }, t('step2.hueUnits')),
        h('p', { class: 'prompt' }, t('step2.prompt')),
        answer,
      ),
    ),
  );
  renderColor();
  renderHsv();

  return {
    n: 2, section, heading,
    onEnter() {
      active = true;
      sliders.sync(); renderColor();
      if (!baseline) baseline = { rgb: [...color.get()], hsv: null };   // the arrival color
      requestHsv();
    },
    onLeave() { active = false; },
    refresh() { if (active) requestHsv(); },
    isDone: () => done,
  };
}
