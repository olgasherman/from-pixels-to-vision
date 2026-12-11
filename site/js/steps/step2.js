// Stage 2: the same color in two encodings. HSV comes from the worker (RGBA -> RGB -> HSV), never from JS.
// The BGR sliders stay interactive; HSV is read-only, with full names. Two presets: pure red and pink.
import { t } from './copy.js';
import { h, createLive, rafThrottle, disclosure } from './ui.js';
import { stepShell, card, tryIt, createSwatch, bgrSliders, enginePlaceholder, sameRgb, stickyStrip } from './common.js';

const PRESETS = [
  { key: 'red', name: 'preset.red', rgb: [255, 0, 0] },       // BGR (0, 0, 255)
  { key: 'pink', name: 'preset.pink', rgb: [255, 128, 128] },  // BGR (128, 128, 255)
];

export function createStep2(ctx) {
  const { section, heading, body } = stepShell(2);
  const color = ctx.color;
  let hsv = null;                      // last HSV from the engine, for the current color
  let done = false;
  let active = false;

  const swatch = createSwatch({ size: 's2' });
  const miniSwatch = createSwatch({ big: false });
  const stripText = h('span', { class: 'num' });
  const liveEl = h('div', { class: 'sr-only' });
  const live = createLive(liveEl);

  function touched() { if (active && !done) { done = true; ctx.markDone(2); } }

  const sliders = bgrSliders('s2', color, {
    onInput() { requestHsv(); touched(); },
  });

  const presetBtns = PRESETS.map((p) => {
    const btn = h('button', { type: 'button', class: 'btn btn-secondary', 'aria-label': t(`step2.${p.name}.aria`), dataset: { preset: p.key } }, t(`step2.${p.name}`));
    btn.addEventListener('click', () => {
      color.set([...p.rgb], 'preset');                       // the subscriber below syncs the sliders and asks for the HSV
      ctx.announce(t('a11y.preset', { name: t(`step2.${p.name}`) }));
      touched();
    });
    return btn;
  });

  // Three read-only rows: letter, big number, full name and meaning. Plain text, never field-styled.
  const rows = {};
  for (const key of ['h', 's', 'v']) {
    const value = h('span', { class: 'hsv-value num' });
    rows[key] = {
      value,
      el: h('div', { class: 'hsv-row' },
        h('span', { class: 'hsv-letter', 'aria-hidden': 'true' }, key.toUpperCase()),
        value,
        h('span', { class: 'hsv-name' }, h('strong', {}, t(`step2.${key}`)), ' ', h('span', { class: 'hsv-range num' }, `(${t(`step2.${key}.range`)})`), `: ${t(`step2.${key}.desc`)}`)),   // I3-04: H is 0–179, S and V 0–255
    };
  }
  const hsvRows = h('div', { class: 'hsv-rows', 'aria-busy': 'true' }, rows.h.el, rows.s.el, rows.v.el);

  function renderHsv() {
    hsvRows.setAttribute('aria-busy', hsv ? 'false' : 'true');
    if (!hsv) {
      const text = enginePlaceholder(ctx);
      for (const k of ['h', 's', 'v']) rows[k].value.textContent = text;
      stripText.textContent = text;
      return;
    }
    const [hh, s, v] = hsv;
    rows.h.value.textContent = String(hh); rows.s.value.textContent = String(s); rows.v.value.textContent = String(v);
    stripText.textContent = `H ${hh} · S ${s} · V ${v}`;
    live.set(t('a11y.hsv', { h: hh, s, v }));
  }

  function renderColor() {
    swatch.set(color.get()); miniSwatch.set(color.get());
  }

  const requestHsv = rafThrottle(async () => {
    const rgb = [...color.get()];
    try {
      const r = await ctx.vision.convertPixel(rgb);
      if (!r) return;                                       // superseded: draw nothing
      if (!sameRgb(rgb, color.get())) return;
      hsv = r.hsv;
      renderHsv();
    } catch (err) {
      if (err && err.code === 'restarted') return;
      hsv = null; renderHsv();
    }
  });

  color.subscribe((_, source) => { if (source !== 's2') sliders.sync(); renderColor(); if (active) requestHsv(); });

  const qDiscovery = disclosure(t('step2.q.discovery'), h('p', {}, t('step2.a.discovery')));
  const qHue = disclosure(t('step2.q.hue'), h('p', {}, t('step2.a.hue')));

  body.append(
    stickyStrip(miniSwatch.el, stripText),
    h('div', { class: 'cards cards--2' },
      card(null, sliders.el, h('div', { class: 'btn-row preset-row' }, ...presetBtns)),
      card(null, swatch.el, hsvRows, liveEl)),
    tryIt({ instruction: t('step2.try'), questions: [qDiscovery, qHue] }),
  );
  renderColor();
  renderHsv();

  return {
    n: 2, section, heading,
    onEnter() {
      active = true;
      sliders.sync(); renderColor();
      requestHsv();
    },
    onLeave() { active = false; },
    refresh() { if (active) requestHsv(); },
    isDone: () => done,
  };
}
