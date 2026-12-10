// Shared UI helpers for the lab: tiny DOM builder, icons, store, slider + number field pair,
// throttled live regions, toast and confirmation dialog. No framework. No cv.* here.
import { t } from './copy.js';

// ---------- DOM builder ----------
/** h('div', { class: 'x', onclick: fn, 'aria-label': 'y', dataset: { a: 1 } }, child, [child, child]) */
export function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs || {})) {
    if (value === false || value === null || value === undefined) continue;
    if (key === 'class') el.className = value;
    else if (key === 'dataset') Object.assign(el.dataset, value);
    else if (key === 'text') el.textContent = value;
    else if (key.startsWith('on') && typeof value === 'function') el.addEventListener(key.slice(2), value);
    else if (value === true) el.setAttribute(key, '');
    else el.setAttribute(key, String(value));
  }
  append(el, children);
  return el;
}
function append(el, children) {
  for (const child of children.flat(Infinity)) {
    if (child === null || child === undefined || child === false) continue;
    el.append(child instanceof Node ? child : document.createTextNode(String(child)));
  }
}
/** Set the text of `el`, keeping every match of `keep` (a number with its unit, like "= 100 %") on one line. textContent stays identical. */
export function setTextKeep(el, text, keep) {
  clear(el);
  const re = new RegExp(`(${keep.source})`, keep.flags.replace('g', ''));
  text.split(re).forEach((part, i) => { if (part) el.append(i % 2 ? h('span', { class: 'nowrap' }, part) : part); });
  return el;
}
export const clear = (el) => { while (el.firstChild) el.removeChild(el.firstChild); return el; };

// ---------- icons (own simple geometry, 24 x 24, stroke currentColor) ----------
const ICONS = {
  check: '<circle cx="12" cy="12" r="9"/><path d="M8 12.5l2.7 2.7L16 9.5"/>',
  x: '<circle cx="12" cy="12" r="9"/><path d="M9 9l6 6M15 9l-6 6"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5"/><circle cx="12" cy="8" r="0.6" fill="currentColor"/>',
  warn: '<path d="M12 4l9 16H3z"/><path d="M12 10v4"/><circle cx="12" cy="17" r="0.6" fill="currentColor"/>',
  lock: '<rect x="6" y="11" width="12" height="9" rx="2"/><path d="M9 11V8a3 3 0 016 0v3"/>',
  ext: '<path d="M14 5h5v5"/><path d="M19 5l-8 8"/><path d="M17 14v4a1 1 0 01-1 1H6a1 1 0 01-1-1V8a1 1 0 011-1h4"/>',
  trash: '<path d="M5 7h14"/><path d="M9 7V5h6v2"/><path d="M7 7l1 12h8l1-12"/>',
  upload: '<path d="M12 16V5"/><path d="M8 9l4-4 4 4"/><path d="M5 19h14"/>',
  image: '<rect x="4" y="5" width="16" height="14" rx="2"/><circle cx="9" cy="10" r="1.5"/><path d="M5 17l5-4 3 3 3-2 3 3"/>',
  arrow: '<path d="M5 12h14"/><path d="M13 6l6 6-6 6"/>',
  chevron: '<path d="M6 9l6 6 6-6"/>',
  delta: '<path d="M12 5l8 14H4z"/>',
};
/** Decorative icon (aria-hidden). The words next to it carry the meaning. */
export function icon(name) {
  const span = document.createElement('span');
  span.className = 'icon';
  span.setAttribute('aria-hidden', 'true');
  span.innerHTML = `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICONS[name] || ''}</svg>`;
  return span;
}

/** Lesson icon from the local sprite (img/lesson-icons.svg). Decorative: the word beside it names the block. */
export function lessonIcon(name) {
  const span = document.createElement('span');
  span.className = 'icon icon--lesson';
  span.setAttribute('aria-hidden', 'true');
  span.innerHTML = `<svg viewBox="0 0 24 24" width="20" height="20" focusable="false"><use href="img/lesson-icons.svg#${name}"></use></svg>`;
  return span;
}

// ---------- reduced motion ----------
export const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- tiny store ----------
export function createStore(initial) {
  let value = initial;
  const listeners = new Set();
  return {
    get: () => value,
    set(next, source) { value = next; for (const fn of [...listeners]) fn(value, source); },
    subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },
  };
}

// ---------- rAF throttle with latest-wins ----------
/** Calls `fn(lastArgs)` at most once per animation frame, with the most recent arguments. */
export function rafThrottle(fn) {
  let pending = null;
  let scheduled = false;
  return (...args) => {
    pending = args;
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(() => { scheduled = false; const a = pending; pending = null; if (a) fn(...a); });
  };
}

// ---------- live regions ----------
/**
 * A polite live region that announces at most once per `minInterval` ms and always ends on the latest text.
 * The visible numbers are updated separately and instantly, so the screen stays responsive.
 */
export function createLive(el, minInterval = 1000) {
  el.setAttribute('aria-live', 'polite');
  let last = 0;
  let timer = null;
  let latest = '';
  const write = () => { last = Date.now(); timer = null; el.textContent = latest; };
  return {
    set(text) {
      latest = text;
      if (text === el.textContent && !timer) return;
      const wait = minInterval - (Date.now() - last);
      if (wait <= 0 && !timer) write();
      else if (!timer) timer = setTimeout(write, wait);
    },
  };
}

// ---------- slider + number field pair ----------
let uid = 0;
/**
 * One labelled slider with an exact-value number field (HIG Sliders, visual-system 7.3).
 * Both controls edit one value. `onInput(v)` fires on every change by the user (slider or field),
 * `onCommit(v)` when the user finishes a change (slider release, key press, field blur or Enter).
 */
export function sliderPair({ id, label, min, max, value, valuetext, unit, track = 'plain', onInput, onCommit, exactLabel }) {
  const key = `${id}-${++uid}`;
  const slider = h('input', { id: `${key}-range`, type: 'range', min, max, step: 1, value, class: `slider slider--${track}` });
  const number = h('input', {
    id: `${key}-num`, type: 'number', inputmode: 'numeric', min, max, step: 1, value, class: 'num field-number',
    'aria-label': exactLabel || t('step1.channel.exact', { channel: label }),
  });
  const message = h('p', { class: 'field-msg', id: `${key}-msg`, hidden: true });
  const unitEl = h('span', { class: 'field-unit num', 'aria-hidden': 'true' });
  const labelEl = h('label', { for: slider.id, class: 'field-label' }, label);
  // DOM order is label, slider, number field, ends (the slider comes first for keyboard users). CSS grid areas
  // keep the number field on the label row (visual-system 7.3).
  const root = h('div', { class: 'field-row' },
    h('span', { class: 'field-title' }, labelEl),
    slider,
    h('div', { class: 'field-input' }, unitEl, number),
    h('div', { class: 'field-ends num', 'aria-hidden': 'true' }, h('span', {}, String(min)), h('span', {}, String(max))),
    message,
  );
  let current = value;

  const clampInt = (n) => Math.max(min, Math.min(max, Math.round(n)));
  function render(v) {
    current = v;
    slider.value = String(v);
    // Leave what the student is typing alone while it already means the same number.
    if (number.value.trim() === '' || Number(number.value) !== v) number.value = String(v);
    slider.setAttribute('aria-valuetext', valuetext(v));
    unitEl.textContent = unit ? unit(v) : '';
  }
  function showMessage(show) {
    message.hidden = !show;
    number.classList.toggle('is-invalid', show);
    if (show) {
      clear(message).append(icon('x'), ' ', t('field.invalid', { min, max }));
      number.setAttribute('aria-describedby', message.id);
    } else {
      number.removeAttribute('aria-describedby');
    }
  }

  slider.addEventListener('input', () => { showMessage(false); number.value = slider.value; render(Number(slider.value)); onInput?.(current, 'slider'); });
  slider.addEventListener('change', () => onCommit?.(current, 'slider'));
  number.addEventListener('input', () => {
    const raw = number.value.trim();
    const n = Number(raw);
    if (raw !== '' && Number.isInteger(n) && n >= min && n <= max) { showMessage(false); render(n); onInput?.(current, 'field'); }
    else showMessage(true);
  });
  number.addEventListener('change', () => {
    const raw = number.value.trim();
    const n = Number(raw);
    if (raw === '' || !Number.isFinite(n)) { number.value = String(current); showMessage(true); return; }
    const clamped = clampInt(n);
    const changed = clamped !== current;
    number.value = String(clamped);
    showMessage(clamped !== n || !Number.isInteger(n));
    render(clamped);
    if (changed) onInput?.(current, 'field');
    onCommit?.(current, 'field');
  });

  render(value);
  return {
    el: root, slider, number, labelEl,
    get: () => current,
    /** Set the value from code (no events). */
    set(v) { const c = clampInt(v); if (c !== current || slider.value !== String(c)) { number.value = String(c); render(c); } },
    setTrack(from, to) { if (from) slider.style.setProperty('--track-from', from); if (to) slider.style.setProperty('--track-to', to); },
    setDisabled(on) { slider.disabled = on; number.disabled = on; },
    /**
     * Guided decoration for one control row (visual-system 16.5, ux-flow 5.2).
     * state: 'fixed' (disabled, dashed "Fixed: value" chip, describedby text), 'locked' (disabled, dashed "Set by the examples" chip, stage 2), 'change' (inverse "Change this" chip) or null.
     */
    guide(state, { channel = label, value = '' } = {}) {
      root.classList.toggle('is-fixed', state === 'fixed');
      root.classList.toggle('is-change', state === 'change');
      root.querySelectorAll('.guide-tag').forEach((n) => n.remove());
      root.querySelectorAll('.guide-desc').forEach((n) => n.remove());
      slider.removeAttribute('aria-describedby');
      const lock = state === 'fixed' || state === 'locked';
      slider.disabled = lock; number.disabled = lock;
      if (!state) return;
      if (lock) {
        // 'fixed': dashed padlock tag "Fixed: 255". 'locked' (stage 2): the same dashed shape with a different word, "Set by the examples",
        // because these values move when an example is pressed (visual-system 16.5, S-05). Never a locked control with no word.
        const tag = h('span', { class: 'guide-tag vchip vchip--fixed' }, icon('lock'), state === 'fixed' ? t('guide.fixed.tag', { value }) : t('step2.locked.tag'));
        const desc = h('span', { class: 'guide-desc sr-only', id: `${key}-fixed` }, state === 'fixed' ? t('guide.fixed.aria', { channel, value }) : t('step2.locked.aria', { channel }));
        labelEl.after(tag, desc);
        slider.setAttribute('aria-describedby', desc.id);
      } else {
        const tag = h('span', { class: 'guide-tag vchip vchip--change' }, lessonIcon('lb-change'), t('guide.change.tag'));
        labelEl.after(tag);
      }
    },
  };
}

// ---------- status strips ----------
/** Inline strip: icon + text. kind: info | success | fail | warn. role alert only for failures. */
export function strip(kind, text, ...extra) {
  const iconName = { info: 'info', success: 'check', fail: 'x', warn: 'warn' }[kind];
  return h('div', { class: `strip strip--${kind}`, role: kind === 'fail' ? 'alert' : 'status' }, icon(iconName), h('span', { class: 'strip-text' }, text), ...extra);
}

// ---------- toast (the only floating status; glass; success messages only) ----------
export function createToast(el) {
  let timer = null;
  let hovering = false;
  const hide = () => {
    el.classList.add('is-leaving');
    const done = () => { if (el.classList.contains('is-leaving')) { el.hidden = true; delete document.documentElement.dataset.toast; } };
    if (prefersReducedMotion()) done(); else setTimeout(done, 260);
  };
  const arm = () => { clearTimeout(timer); if (!hovering) timer = setTimeout(hide, 4000); };
  el.addEventListener('mouseenter', () => { hovering = true; clearTimeout(timer); });
  el.addEventListener('mouseleave', () => { hovering = false; arm(); });
  el.addEventListener('focusin', () => { hovering = true; clearTimeout(timer); });
  el.addEventListener('focusout', () => { hovering = false; arm(); });
  return function show(message) {
    clearTimeout(timer);
    const close = h('button', { type: 'button', class: 'toast-close', 'aria-label': t('toast.close') }, t('toast.close'));
    close.addEventListener('click', () => { clearTimeout(timer); el.hidden = true; delete document.documentElement.dataset.toast; });
    clear(el).append(icon('check'), h('span', { class: 'toast-text' }, message), close);
    el.hidden = false;
    document.documentElement.dataset.toast = 'open';
    el.classList.remove('is-leaving');
    arm();
  };
}

// ---------- confirmation dialog (native <dialog>, alertdialog) ----------
/**
 * Resolves true (confirm) or false (cancel, Escape, click outside).
 * Initial focus is on Cancel (the least destructive action). Neither button is a default or submit button.
 * Cancel is leading, the destructive confirm is trailing. Focus returns to `opener` (or `fallbackFocus()`).
 */
export function confirmDialog({ title, body, cancel, confirm, opener, fallbackFocus }) {
  return new Promise((resolve) => {
    const titleEl = h('h2', { class: 'dialog-title', id: `dlg-title-${++uid}`, tabindex: '-1' }, title);
    const bodyEl = h('p', { class: 'dialog-body', id: `dlg-body-${uid}` }, body);
    const cancelBtn = h('button', { type: 'button', class: 'btn btn-secondary', autofocus: true }, cancel);
    const confirmBtn = h('button', { type: 'button', class: 'btn btn-danger' }, icon('trash'), confirm);
    const dialog = h('dialog', { class: 'sheet', role: 'alertdialog', 'aria-labelledby': titleEl.id, 'aria-describedby': bodyEl.id },
      h('div', { class: 'sheet-head' }, icon('warn'), titleEl), bodyEl,
      h('div', { class: 'sheet-actions' }, cancelBtn, confirmBtn));
    let result = false;
    cancelBtn.addEventListener('click', () => { result = false; dialog.close(); });
    confirmBtn.addEventListener('click', () => { result = true; dialog.close(); });
    dialog.addEventListener('cancel', () => { result = false; });          // Escape = Cancel
    dialog.addEventListener('click', (e) => {                                // click outside = Cancel
      if (e.target !== dialog) return;
      const r = dialog.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) { result = false; dialog.close(); }
    });
    dialog.addEventListener('close', () => {
      dialog.remove();
      const target = opener && opener.isConnected ? opener : fallbackFocus?.();
      target?.focus?.();
      resolve(result);
    });
    document.body.append(dialog);
    dialog.showModal();
    cancelBtn.focus();
  });
}
