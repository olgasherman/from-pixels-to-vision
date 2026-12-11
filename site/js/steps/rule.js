// The rule control shared by stages 4 and 5: min and max for H, S and V (visual-system 7.4, V3.8).
// Returns three range groups plus their parts. The caller decides where each part goes (S and V sit in a disclosure).
// The range indicator is a flat display bar: no thumb, aria-hidden, no pointer events (visual-system V3.8).
import { t, degrees, percent255 } from './copy.js';
import { h, icon, sliderPair } from './ui.js';

const CHANNELS = {
  h: { max: 179, name: () => t('step4.rule.hue'), strip: 'hue', unit: (v) => `= ${degrees(v)}°` },
  s: { max: 255, name: () => t('step4.rule.sat'), strip: 'sat', unit: (v) => `= ${percent255(v)} %` },
  v: { max: 255, name: () => t('step4.rule.val'), strip: 'val', unit: (v) => `= ${percent255(v)} %` },
};

function valuetext(channel, bound, v) {
  const letter = channel.toUpperCase();
  const key = `a11y.valuetext.${bound}${letter}`;
  if (channel === 'h') return t(key, { h: v, deg: degrees(v) });
  return t(key, { [channel]: v, pct: percent255(v) });
}

/**
 * @param {object} opts
 * @param {string} opts.id          id prefix, unique per use
 * @param {{h:string,s:string,v:string}} opts.titles  group titles (copy keys already resolved)
 * @param {{lower:number[], upper:number[]}} opts.initial
 * @param {(rule:{lower:number[],upper:number[]}, source:string) => void} [opts.onInput]
 * @param {(rule) => void} [opts.onCommit]
 */
export function createRule({ id, titles, initial, onInput, onCommit }) {
  const state = { lower: [...initial.lower], upper: [...initial.upper] };
  const groups = {};
  const idx = { h: 0, s: 1, v: 2 };

  for (const ch of ['h', 's', 'v']) {
    const def = CHANNELS[ch];
    const i = idx[ch];
    const titleId = `${id}-${ch}-title`;
    const rangeText = h('span', { class: 'num range-text' });
    const titleEl = h('span', { id: titleId, class: 'range-title' }, titles[ch], ...(/\d–\d/.test(titles[ch]) ? [] : [' ', rangeText]));   // F9: no second range when the title already shows 0–255
    const dimA = h('span', { class: 'range-dim' });
    const dimB = h('span', { class: 'range-dim' });
    const frameA = h('span', { class: 'range-frame' });
    const frameB = h('span', { class: 'range-frame' });
    const stripEl = h('div', { class: `range-strip range-strip--${def.strip}`, 'aria-hidden': 'true' }, dimA, dimB, frameA, frameB);
    const caption = h('p', { class: 'range-caption' });
    const note = h('p', { class: 'rule-note', hidden: true });

    const make = (bound) => sliderPair({
      id: `${id}-${ch}-${bound}`,
      label: t(`step4.rule.${bound}`, { channel: def.name().toLowerCase() }),   // "Min hue" (Wren m5)
      min: 0, max: def.max,
      value: bound === 'min' ? state.lower[i] : state.upper[i],
      valuetext: (v) => valuetext(ch, bound, v),
      unit: def.unit,
      track: ch === 'h' ? 'hue' : 'plain',
      onInput: (v) => {
        if (bound === 'min') state.lower[i] = v; else state.upper[i] = v;
        update(ch);
        onInput?.(get(), ch);
      },
      onCommit: () => onCommit?.(get()),
    });
    const min = make('min');
    const max = make('max');

    function update() {
      const lo = state.lower[i]; const hi = state.upper[i];
      const pos = (v) => `${(v / def.max) * 100}%`;
      rangeText.textContent = `${lo}–${hi}`;
      const wrap = ch === 'h' && lo > hi;
      const empty = ch !== 'h' && lo > hi;
      const span = (el, from, to) => { el.hidden = false; el.style.left = pos(from); el.style.width = `${((to - from) / def.max) * 100}%`; };
      dimB.hidden = false; frameA.hidden = false; frameB.hidden = true;
      if (wrap) {                                    // two accepted segments: 0..max and min..179, one dimmed gap between them
        dimA.style.left = pos(hi); dimA.style.width = `${((lo - hi) / def.max) * 100}%`; dimB.hidden = true;
        span(frameA, 0, hi); span(frameB, lo, def.max);
      } else if (empty) {                            // nothing is selected
        dimA.style.left = '0'; dimA.style.width = '100%'; dimB.hidden = true; frameA.hidden = true;
      } else {
        dimA.style.left = '0'; dimA.style.width = pos(lo);
        dimB.style.left = pos(hi); dimB.style.width = `${((def.max - hi) / def.max) * 100}%`;
        span(frameA, lo, hi);
      }
      caption.hidden = ch !== 'h' || wrap;           // the wrap note says it better: no "170–10" caption
      caption.textContent = t('step4.rule.accepts', { min: lo, max: hi });
      note.hidden = !(wrap || empty);
      note.textContent = '';
      if (wrap) note.append(icon('info'), ' ', t('rule.wrapOn', { min: lo, max: hi }));
      if (empty) note.append(icon('warn'), ' ', t('rule.minAboveMax'));
    }

    // .range-group is the size container; its inner grid puts Min and Max side by side from 36rem (visual-system 7.4).
    const el = h('div', { class: 'range-group', role: 'group', 'aria-labelledby': titleId },
      h('div', { class: 'range-inner' }, h('div', { class: 'range-head' }, titleEl), stripEl, min.el, max.el, note));
    groups[ch] = { el, min, max, update, parts: { head: titleEl, strip: stripEl, caption, note, min: min.el, max: max.el } };
    update();
  }

  function get() { return { lower: [...state.lower], upper: [...state.upper] }; }
  return {
    groups,
    get,
    /** Set the whole rule from code (no events). */
    set(lower, upper) {
      state.lower = [...lower]; state.upper = [...upper];
      for (const ch of ['h', 's', 'v']) {
        groups[ch].min.set(state.lower[idx[ch]]); groups[ch].max.set(state.upper[idx[ch]]); groups[ch].update();
      }
    },
    wrapActive: () => state.lower[0] > state.upper[0],
  };
}
