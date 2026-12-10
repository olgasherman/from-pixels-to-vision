// The rule control shared by steps 4 and 5: min and max for H, S and V (visual-system 7.4).
// Returns three range groups. The caller decides where each group goes (step 4 folds S and V into a disclosure).
import { t, hasCopy, degrees, percent255 } from './copy.js';
import { h, icon, sliderPair } from './ui.js';

export const RULE_KEYS = ['hmin', 'hmax', 'smin', 'smax', 'vmin', 'vmax'];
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
 * @param {boolean} [opts.marker]   stage 4: draw the fixed pixel's value on each strip (visual-system 16.19)
 */
export function createRule({ id, titles, initial, onInput, onCommit, marker = false }) {
  const state = { lower: [...initial.lower], upper: [...initial.upper] };
  const groups = {};
  const idx = { h: 0, s: 1, v: 2 };

  for (const ch of ['h', 's', 'v']) {
    const def = CHANNELS[ch];
    const i = idx[ch];
    const titleId = `${id}-${ch}-title`;
    const rangeText = h('span', { class: 'num range-text' });
    const titleEl = h('span', { id: titleId, class: 'range-title' }, titles[ch], ' ', rangeText);
    const dimA = h('span', { class: 'range-dim' });
    const dimB = h('span', { class: 'range-dim' });
    const tickA = h('span', { class: 'range-tick' });
    const tickB = h('span', { class: 'range-tick' });
    // Pixel marker (stage 4 only): a triangle and a line at the pixel's own value, drawn above the dim layer. Shape and word, not color.
    const markerLabel = h('span', { class: 'range-marker__label num' });
    const markerEl = h('span', { class: 'range-marker', hidden: true }, markerLabel, h('span', { class: 'range-marker__tri' }), h('span', { class: 'range-marker__line' }));
    const stripEl = h('div', { class: `range-strip range-strip--${def.strip}${marker ? ' range-strip--marked' : ''}`, 'aria-hidden': 'true' }, dimA, dimB, tickA, tickB, marker ? markerEl : null);
    const setPixel = (value) => {
      if (!marker) return;
      markerEl.hidden = value === null || value === undefined;
      if (markerEl.hidden) return;
      const ratio = value / def.max;
      markerEl.style.left = `${ratio * 100}%`;
      markerEl.dataset.align = ratio < 0.12 ? 'start' : ratio > 0.88 ? 'end' : 'center';
      markerLabel.textContent = hasCopy('step4.range.pixel') ? t('step4.range.pixel', { value }) : `Pixel ${value}`;
    };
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
      tickA.style.left = pos(lo); tickB.style.left = pos(hi);
      const wrap = ch === 'h' && lo > hi;
      const empty = ch !== 'h' && lo > hi;
      dimB.hidden = false;
      if (wrap) {                                    // two bright segments: 0..max and min..179
        dimA.style.left = pos(hi); dimA.style.width = `${((lo - hi) / def.max) * 100}%`; dimB.hidden = true;
      } else if (empty) {                            // nothing is selected
        dimA.style.left = '0'; dimA.style.width = '100%'; dimB.hidden = true;
      } else {
        dimA.style.left = '0'; dimA.style.width = pos(lo);
        dimB.style.left = pos(hi); dimB.style.width = `${((def.max - hi) / def.max) * 100}%`;
      }
      note.hidden = !(wrap || empty);
      note.textContent = '';
      if (wrap) note.append(icon('info'), ' ', t('rule.wrapOn', { min: lo, max: hi }));
      if (empty) note.append(icon('warn'), ' ', t('rule.minAboveMax'));
    }

    // .range-group is the size container; its inner grid puts Min and Max side by side from 36rem (visual-system 7.4).
    const el = h('div', { class: 'range-group', role: 'group', 'aria-labelledby': titleId },
      h('div', { class: 'range-inner' }, h('div', { class: 'range-head' }, titleEl), stripEl, min.el, max.el, note));
    groups[ch] = { el, min, max, update, setPixel };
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
    /** Stage 4: show the fixed pixel's [h, s, v] on the three strips. */
    setPixel(hsv) { ['h', 's', 'v'].forEach((ch, i) => groups[ch].setPixel(hsv ? hsv[i] : null)); },
    /** The six numbers by name: { hmin, hmax, smin, smax, vmin, vmax }. */
    values: () => ({ hmin: state.lower[0], hmax: state.upper[0], smin: state.lower[1], smax: state.upper[1], vmin: state.lower[2], vmax: state.upper[2] }),
    /** Set from a { hmin, ... } object (no events). */
    setValues(v) { this.set([v.hmin, v.smin, v.vmin], [v.hmax, v.smax, v.vmax]); },
    /** The slider pair for a name like 'hmin'. */
    pair: (key) => groups[key[0]][key.slice(1)],
    /** Guided decoration: the keys in `change` are enabled and tagged, every other control is fixed at its value in `start`. */
    lock(start, change) {
      for (const key of RULE_KEYS) {
        const p = groups[key[0]][key.slice(1)];
        if (change.includes(key)) p.guide('change'); else p.guide('fixed', { value: start[key] });
      }
    },
    unlock() { for (const key of RULE_KEYS) groups[key[0]][key.slice(1)].guide(null); },
  };
}
