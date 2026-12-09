// App shell: creates the vision client once, owns step navigation, the stepper, the engine status and the footer.
// The main thread never calls cv.*; everything OpenCV goes through vision/client.js.
import { createVisionClient } from './vision/client.js';
import { t } from './steps/copy.js';
import { h, icon, clear, createStore, createToast, strip } from './steps/ui.js';
import { createStep1 } from './steps/step1.js';
import { createStep2 } from './steps/step2.js';
import { createStep3 } from './steps/step3.js';
import { createStep4 } from './steps/step4.js';
import { createStep5 } from './steps/step5.js';

const root = document.documentElement;
const $ = (id) => document.getElementById(id);
const TOTAL = 5;

// ---------------------------------------------------------------- engine (OpenCV starts loading now, during step 1)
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

// ---------------------------------------------------------------- announcements, toast, shared state
const liveEl = $('live');
function announce(message) {
  liveEl.textContent = '';
  setTimeout(() => { liveEl.textContent = message; }, 30);   // clear first so a repeated message is read again
}
const toast = createToast($('toast'));
const color = createStore([255, 128, 0]);                    // one shared color for steps 1 and 2 (RGB)

const ctx = { vision, engine, announce, toast, color, markDone };

// ---------------------------------------------------------------- steps (built lazily, one visible at a time)
const factories = [createStep1, createStep2, createStep3, createStep4, createStep5];
const steps = new Array(TOTAL + 1).fill(null);
const unlocked = new Set([1]);
const visited = new Set();
const done = new Set();
let current = 0;

function ensure(n) {
  if (!steps[n]) {
    steps[n] = factories[n - 1](ctx);
    $('steps').append(steps[n].section);
  }
  return steps[n];
}

function markDone(n) {
  if (done.has(n)) return;
  done.add(n);
  if (n < TOTAL) unlocked.add(n + 1);
  renderStepper();
  if (n === current) { renderFooter(); announce(t('a11y.nextReady')); }
}

// ---------------------------------------------------------------- stepper (done, current, available, locked)
function stepState(n) {
  if (!unlocked.has(n)) return 'locked';
  if (n === current) return done.has(n) ? 'currentDone' : 'current';
  if (done.has(n)) return 'done';
  return 'available';
}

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
      if (state === 'locked') { announce(t('stepper.locked.aria', { n, title, prev: n - 1 })); return; }
      goTo(n);
    });
    list.append(h('li', { class: 'step-item' }, btn));
  }
  $('stepper-narrow').textContent = current ? t('stepper.narrow', { n: current, title: t(`step.title.${current}`) }) : '';
}

// ---------------------------------------------------------------- footer: step-done strip, Back, Next
function renderFooter() {
  const strip$ = $('step-done');
  const footer = $('step-footer');
  clear(strip$); clear(footer);
  const isDone = done.has(current);
  if (isDone && current < TOTAL) {
    strip$.append(h('div', { class: 'step-done-strip' }, icon('check'),
      h('div', {}, h('p', { class: 'step-done-label' }, t('step.done.label')), h('p', { class: 'step-done-text' }, t(`step${current}.done`)))));
  }
  if (current > 1) {
    const back = h('button', { type: 'button', class: 'btn btn-secondary', id: 'back-btn' }, t('step.back'));
    back.addEventListener('click', () => goTo(current - 1));
    footer.append(back);
  }
  if (isDone && current < TOTAL) {
    const next = h('button', { type: 'button', class: 'btn btn-primary', id: 'next-btn' }, t('step.next', { title: t(`step.title.${current + 1}`) }));
    next.addEventListener('click', () => goTo(current + 1));
    footer.append(next);
  }
}

// ---------------------------------------------------------------- navigation
function goTo(n, { focus = true } = {}) {
  if (!unlocked.has(n)) return;
  const previous = steps[current];
  if (previous && previous.onLeave) previous.onLeave();
  current = n;
  visited.add(n);
  const step = ensure(n);
  for (let i = 1; i <= TOTAL; i++) if (steps[i]) steps[i].section.hidden = i !== n;
  root.classList.toggle('has-result-strip', n >= 3);
  root.classList.toggle('has-wide-strip', n === 5);          // step 5 also shows the live result strip on wide screens (decisions.md: meter fold)
  renderStepper();
  renderFooter();
  renderEngine();
  if (step.onEnter) step.onEnter();
  if (focus) {
    step.heading.focus();
    announce(t('a11y.stepOpened', { n, title: t(`step.title.${n}`) }));
  }
}

// ---------------------------------------------------------------- engine status strip and Retry
let readyTimer = null;
function renderEngine() {
  const slot = $('engine-slot');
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

// ---------------------------------------------------------------- start at step 1 (no focus steal on page load)
goTo(1, { focus: false });
