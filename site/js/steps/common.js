// Pieces shared by several stages: stage shell, cards, swatch, BGR slider rows, TRY IT box, engine-value helpers.
import { t } from './copy.js';
import { h, sliderPair } from './ui.js';

/** <section> with the stage heading (the page's only h1 while visible; the focus target), one lead sentence and a body. */
export function stepShell(n) {
  const heading = h('h1', { id: `step${n}-heading`, class: 'step-heading', tabindex: '-1' }, t(`step${n}.heading`));
  const lead = h('p', { class: 'lead' }, t(`step${n}.lead`));
  const body = h('div', { class: 'step-body' });
  const section = h('section', { id: `step-${n}`, class: 'step', 'aria-labelledby': heading.id, hidden: true }, heading, lead, body);
  return { section, heading, lead, body };
}

/** Opaque white card (V3). Nothing overlays a swatch or image. */
export function card(title, ...children) {
  return h('div', { class: 'card panel' }, title ? h('h2', { class: 'panel-title' }, title) : null, ...children);
}

/** The TRY IT box: label, one numeric instruction, optional second line, then optional questions (visual-system V3.4, V3.5). */
export function tryIt({ instruction, lines = [], questions = [] }) {
  return h('div', { class: 'try-it' },
    h('p', { class: 'try-it-label' }, t('try.label')),
    h('p', { class: 'try-it-text' }, instruction),
    ...lines.map((line) => h('p', { class: 'try-it-line' }, line)),
    questions.length ? h('div', { class: 'q-row' }, ...questions.map((q) => q.el)) : null);
}

/** The color swatch: exact color, nothing over it. `pending` shows a neutral surface until the engine answers. */
export function createSwatch({ big = true, size = '' } = {}) {
  const el = h('div', { class: big ? `swatch swatch--big${size ? ` swatch--${size}` : ''}` : 'mini-swatch', role: 'img' });
  return {
    el,
    setPending(label = '…') { el.classList.add('is-pending'); el.style.background = ''; el.textContent = label; el.setAttribute('aria-label', label); },
    /** Paint an exact [r, g, b] (RGBA to CSS, no conversion). */
    set(rgb) {
      const [r, g, b] = rgb;
      el.classList.remove('is-pending');
      el.textContent = '';
      el.style.background = `rgb(${r} ${g} ${b})`;
      el.setAttribute('aria-label', t('a11y.swatch', { b, g, r }));
    },
  };
}

/** Three channel rows in the order Blue, Green, Red (the order is the lesson). `color` is a store of [r, g, b]. */
export function bgrSliders(prefix, color, { onInput, onCommit }) {
  const index = { b: 2, g: 1, r: 0 };
  const rows = {};
  for (const ch of ['b', 'g', 'r']) {
    rows[ch] = sliderPair({
      id: `${prefix}-${ch}`,
      label: t(`step1.channel.${ch}`),
      min: 0, max: 255,
      value: color.get()[index[ch]],
      valuetext: (v) => t(`a11y.valuetext.${ch}`, { v }),
      track: `chan chan-${ch}`,
      rangeLabel: t('step1.range'),                    // W-10: visual only; aria-valuetext is unchanged
      onInput: (v) => {
        const next = [...color.get()];
        next[index[ch]] = v;
        color.set(next, prefix);
        onInput?.(next);
      },
      onCommit: (v) => onCommit?.(v),
    });
  }
  const el = h('div', { class: 'channel-rows' }, rows.b.el, rows.g.el, rows.r.el);
  return {
    el,
    sync() { const [r, g, b] = color.get(); rows.b.set(b); rows.g.set(g); rows.r.set(r); },
  };
}

/** What to show in place of an engine value: "…" while loading, "Unavailable" after a failure. */
export function enginePlaceholder(ctx) {
  if (ctx.engine.status === 'error') return t('engine.unavailable');
  ctx.engine.noteWaiting();
  return '…';
}

export const sameRgb = (a, b) => a[0] === b[0] && a[1] === b[1] && a[2] === b[2];

/** Compact, sticky live result for narrow screens (all stages). Hidden on wide screens by CSS. aria-hidden: the live region speaks. */
export function stickyStrip(...children) {
  return h('div', { class: 'sticky-strip', 'aria-hidden': 'true' }, ...children);
}
