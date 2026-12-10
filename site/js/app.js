// App shell: creates the vision client once, owns the introduction, step navigation, the stepper, the unlock hint, the engine status
// and the footer. The main thread never calls cv.*; everything OpenCV goes through vision/client.js.
// Nothing about progress is stored: unlocks, answers and the mode live in memory, a reload starts at the introduction.
import { createVisionClient } from './vision/client.js';
import { t } from './steps/copy.js';
import { h, icon, lessonIcon, clear, createToast, strip } from './steps/ui.js';
import { createIntro } from './steps/intro.js';
import { createStep1 } from './steps/step1.js';
import { createStep2 } from './steps/step2.js';
import { createStep3 } from './steps/step3.js';
import { createStep4 } from './steps/step4.js';
import { createStep5 } from './steps/step5.js';

const root = document.documentElement;
const $ = (id) => document.getElementById(id);
const TOTAL = 5;

// ---------------------------------------------------------------- engine (OpenCV starts loading now, during the introduction)
const vision = createVisionClient();
vision.ready.catch(() => {});

const engine = {
  status: 'loading',                      // loading | ready | error  (mirrored in <html data-engine>)
  waited: false,                          // a placeholder was shown while loading
  retrying: false,
  failures: 0,
  noteWaiting() { if (this.status === 'loading') this.waited = true; },
};
root.dataset.engine = 'loading';

// ---------------------------------------------------------------- announcements, toast
// One polite live region. Messages are spoken one after another (at least 1 s apart), so a discovery and an unlock are both heard.
const liveEl = $('live');
const queue = [];
let speaking = false;
function pump() {
  if (speaking || !queue.length) return;
  speaking = true;
  const message = queue.shift();
  liveEl.textContent = '';
  setTimeout(() => { liveEl.textContent = message; }, 30);               // clear first so a repeated message is read again
  setTimeout(() => { speaking = false; pump(); }, 1000);
}
function announce(message) {
  if (queue[queue.length - 1] === message) return;
  queue.push(message);
  if (queue.length > 4) queue.shift();
  pump();
}
const toast = createToast($('toast'));

// Stage 3 asks its one question inside experiment 5, so its unlock text names only the experiments (Wren W6).
const unlockHowKey = (stage) => (stage === 3 ? 'unlock.how.exp' : 'unlock.how');
// A stage tells the shell when its mode changes: the footer line differs in Free exploration on the last stage (Wren W8).
const ctx = { vision, engine, announce, toast, markDone, modeChanged: (n) => { if (n === current) renderFooter(); } };

// ---------------------------------------------------------------- state
const factories = [createStep1, createStep2, createStep3, createStep4, createStep5];
const steps = new Array(TOTAL + 1).fill(null);
const unlocked = new Set([1]);
const done = new Set();
let current = 0;                          // 0 = the introduction

function ensure(n) {
  if (!steps[n]) {
    steps[n] = factories[n - 1](ctx);
    steps[n].setUnlock(done.has(n), n + 1);
    $('steps').append(steps[n].section);
  }
  return steps[n];
}

/** A stage's unlock condition was met (answer any question or finish one experiment). Nothing moves; the hint and Next change. */
function markDone(n) {
  if (done.has(n) || n >= TOTAL) return;
  done.add(n);
  unlocked.add(n + 1);
  steps[n]?.setUnlock(true, n + 1);
  renderStepper();
  if (n === current) renderFooter();
  announce(t('a11y.stepUnlocked', { n: n + 1, title: t(`step.title.${n + 1}`) }));
}

// ---------------------------------------------------------------- stepper (done, current, available, locked)
function stepState(n) {
  if (!unlocked.has(n)) return 'locked';
  if (n === current) return done.has(n) ? 'currentDone' : 'current';
  if (done.has(n)) return 'done';
  return 'available';
}
const firstLocked = () => { for (let n = 2; n <= TOTAL; n++) if (!unlocked.has(n)) return n; return null; };

function renderStepper() {
  const list = $('stepper');
  clear(list);
  for (let n = 1; n <= TOTAL; n++) {
    const state = stepState(n);
    const title = t(`stepper.${n}`);                 // the SHORT visible label, so the accessible name contains it (label in name)
    const markerContent = state === 'locked' ? icon('lock') : state === 'done' ? icon('check') : String(n);
    const label = h('span', { class: 'step-label' }, t(`stepper.${n}`), state === 'currentDone' ? icon('check') : null);
    const btn = h('button', {
      type: 'button',
      class: `step-btn step-btn--${state}`,
      'aria-label': t(state === 'locked' ? 'stepper.locked.aria' : `stepper.${state}.aria`, { n, title, prev: n - 1 }),
      'aria-current': n === current ? 'step' : false,
      'aria-disabled': state === 'locked' ? 'true' : false,
      dataset: { step: n, state },
    }, h('span', { class: 'step-marker', 'aria-hidden': 'true' }, markerContent), label);
    btn.addEventListener('click', () => {
      if (state === 'locked') { announce(t(unlockHowKey((firstLocked() || n) - 1), { n: firstLocked() || n })); return; }
      goTo(n);
    });
    list.append(h('li', { class: 'step-item' }, btn));
  }
  clear($('stepper-narrow'));
  if (current) $('stepper-narrow').append(h('span', { class: 'stepper-narrow-text' }, t('stepper.narrow', { n: current, title: t(`stepper.${current}`) })));
}

// ---------------------------------------------------------------- footer: unlock hint, Back, Next (Next is always visible)
function renderFooter() {
  const footer = $('step-footer');
  clear(footer);
  if (!current) return;
  const isDone = done.has(current);
  const last = current === TOTAL;
  const hint = h('div', { class: 'unlock-hint', id: 'unlock-hint', 'data-state': isDone ? 'unlocked' : 'locked' },
    last ? icon('info') : isDone ? lessonIcon('lb-unlock') : icon('lock'),
    h('span', {}, last ? t(steps[current]?.stage?.mode === 'free' ? 'unlock.last.free' : 'unlock.last') : t(isDone ? 'unlock.met' : unlockHowKey(current), { n: current + 1 })));
  const row = h('div', { class: 'footer-row' });
  if (current > 1) {
    const back = h('button', { type: 'button', class: 'btn btn-secondary', id: 'back-btn' }, t('step.back'));
    back.addEventListener('click', () => goTo(current - 1));
    row.append(back);
  }
  if (!last) {
    const nextTitle = t(`step.title.${current + 1}`);
    const next = h('button', {
      type: 'button', class: 'btn btn-primary', id: 'next-btn',
      'aria-disabled': isDone ? false : 'true',
      'aria-label': isDone ? false : t('step.next.locked.aria', { title: nextTitle }),
    }, isDone ? null : icon('lock'), t('step.next', { title: nextTitle }));
    next.addEventListener('click', () => {
      if (!done.has(current)) { announce(t(unlockHowKey(current), { n: current + 1 })); return; }   // locked: say why, move nothing
      goTo(current + 1);
    });
    row.append(next);
  }
  footer.append(hint, row);
}

// ---------------------------------------------------------------- navigation
let introView = null;
function showIntro({ focus = false } = {}) {
  if (!introView) {
    introView = createIntro({ onStart: () => goTo(1) });
    $('intro-slot').append(introView.el);
  }
  const previous = steps[current];
  if (previous && previous.onLeave) previous.onLeave();
  current = 0;
  introView.el.hidden = false;
  $('lab-view').hidden = true;
  $('stepbar').hidden = true;
  root.classList.add('no-stepbar');
  root.classList.remove('has-result-strip', 'has-wide-strip');
  renderEngine();
  document.title = t('app.title');
  if (focus) { introView.title.focus(); introView.title.scrollIntoView({ block: 'start' }); announce(t('intro.link')); }
}

function goTo(n, { focus = true } = {}) {
  if (!unlocked.has(n)) return;
  const previous = steps[current];
  if (previous && previous.onLeave) previous.onLeave();
  current = n;
  const step = ensure(n);
  if (introView) introView.el.hidden = true;
  $('lab-view').hidden = false;
  $('stepbar').hidden = false;
  root.classList.remove('no-stepbar');
  for (let i = 1; i <= TOTAL; i++) if (steps[i]) steps[i].section.hidden = i !== n;
  root.classList.toggle('has-result-strip', n >= 3);
  root.classList.toggle('has-wide-strip', n === 4 || n === 5);   // steps 4 and 5 keep the live result strip pinned on wide screens (the rule is edited far from the result)
  renderStepper();
  renderFooter();
  renderEngine();
  if (step.onEnter) step.onEnter();
  if (focus) {
    step.heading.focus();
    window.scrollTo({ top: 0 });
    announce(t('a11y.stepOpened', { n, title: t(`step.title.${n}`) }));
  }
}

// ---------------------------------------------------------------- engine status strip and Retry
let readyTimer = null;
function renderEngine() {
  const slot = $('engine-slot');
  if (!current) { clear(slot); return; }
  if (engine.status === 'error' || engine.retrying) {
    const retryHadFocus = document.activeElement && document.activeElement.id === 'engine-retry';
    clear(slot);
    const retry = h('button', { type: 'button', class: 'btn btn-secondary', id: 'engine-retry' }, t('engine.error.retry'));
    retry.addEventListener('click', onRetry);
    const bodyText = engine.failures >= 3 ? `${t('engine.error.body')} ${t('engine.error.persist')}` : t('engine.error.body');
    const el = strip('fail', '', retry);
    const parts = [h('strong', { class: 'strip-title' }, t('engine.error.title')), h('span', { class: 'strip-body' }, bodyText)];
    if (engine.retrying) parts.push(h('span', { class: 'strip-body' }, t('engine.loading')));   // never append(null): it prints "null"
    el.querySelector('.strip-text').append(...parts);
    el.setAttribute('aria-busy', String(engine.retrying));
    slot.append(el);
    if (retryHadFocus) retry.focus();               // the strip is rebuilt: keep focus on Retry until the result arrives
    return;
  }
  if (engine.status === 'loading') {
    if (current >= 2) { clear(slot); slot.append(strip('info', t('engine.loading'))); } else clear(slot);
    return;
  }
  // ready: show the success strip only if the student saw the loading strip, then remove it after 3 s
  clearTimeout(readyTimer);
  if (engine.waited && slot.firstChild) {
    clear(slot); slot.append(strip('success', t('engine.ready')));
    readyTimer = setTimeout(() => clear(slot), 3000);
  } else clear(slot);
}

async function onRetry() {
  if (engine.retrying) return;
  engine.retrying = true;
  renderEngine();
  $('engine-retry')?.focus();
  try { await vision.restart(); } catch { /* the status listener shows the failure */ }
}

function setEngine(next) {
  const was = engine.status;
  const wasRetrying = engine.retrying;
  engine.status = next;
  root.dataset.engine = next;
  if (next === 'error') { engine.failures += 1; engine.retrying = false; }
  if (next === 'ready') {
    engine.retrying = false;
    if (engine.waited || wasRetrying) announce(t('engine.ready'));
  }
  renderEngine();
  if (next === 'ready' && (was !== 'ready')) {
    for (const s of steps) if (s && s.refresh) s.refresh();
    if (wasRetrying && steps[current]) steps[current].heading.focus();
  }
}

vision.onStatus((status) => {
  if (status === 'ready') setEngine('ready');
  else if (status === 'failed' || status === 'terminated') setEngine('error');
  else if (engine.status !== 'loading') setEngine('loading');   // 'recovering' after a crash or a retry
});

// A crashed worker recovers by itself. Log the details; the status listener handles the UI.
vision.onError((err) => console.warn('[vision]', err.code, err.message));

// ---------------------------------------------------------------- start on the introduction (no focus steal on page load)
$('intro-link').textContent = t('intro.link');
$('intro-link').addEventListener('click', () => showIntro({ focus: true }));
$('brand').addEventListener('click', (event) => {                 // the header mark and title lead back to the introduction
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
  event.preventDefault();
  showIntro({ focus: true });
});
showIntro();
