// Stage 5: run the rule on every pixel of a picture. Guided: the built-in Fruit table, one limit at a time. Free exploration:
// upload or pick a sample, the full rule, then Save / Restore / Delete / Reset app data. Always: the original, the mask and the
// isolated colors with the selected count and percent.
// All cv.* work happens in the worker (vision client). IndexedDB is used only through storage/experiments.js, and only from
// Save, Restore, Delete, the list and the confirmed Reset app data. Reset this experiment never touches storage.
import { t, formatInt, formatPct1 } from './copy.js';
import { h, icon, strip, clear, createLive, rafThrottle, confirmDialog } from './ui.js';
import { stickyStrip } from './common.js';
import { createRule } from './rule.js';
import { createStage } from './guide.js';
import { prepareImage, validateFile, paintCanvas, paintMask, paintIsolated, MAX_FILE_MB, PipelineError } from '../image/pipeline.js';
import { saveExperiment, listExperiments, getExperiment, deleteExperiment, resetAppData, openExperimentsDb, MAX_NAME_LENGTH } from '../storage/experiments.js';

// Starting ranges for the generated samples, measured on the images (tools/generate-samples.mjs --report).
const FULL_RULE = { lower: [0, 0, 0], upper: [179, 255, 255] };
const SAMPLES = [
  { key: 'sample.1', file: 'fruit-table.png', rule: { lower: [45, 100, 40], upper: [75, 255, 255] }, fruit: true },
  { key: 'sample.2', file: 'autumn-garden.png', rule: { lower: [10, 150, 150], upper: [20, 255, 255] } },
];
const BUSY_DELAY_MS = 150;

// Guided numbers (ux-flow section 10, D12). Iris ran them on the real engine on the unscaled Fruit table (1200 x 800 = 960,000 px):
// start 107,449 px (11.2 %), H 10-20 485,869 (50.6 %), min S 60 65,671 (6.8 %), min V 150 63,816 (6.6 %).
// The copy takes its numbers from this table. The page shows what the worker returns, so a retune changes only this table.
export const PRESETS = {
  hmin: 45, hmax: 75, h2min: 10, h2max: 20, smin: 60, vmin: 150,
  pct: [11.2, 50.6, 6.8, 6.6],
  counts: [107449, 485869, 65671, 63816],
};
const START_VALUES = { hmin: PRESETS.hmin, hmax: PRESETS.hmax, smin: 0, smax: 255, vmin: 0, vmax: 255 };
// E1 changes the hue range, E2 only min saturation, E3 only min value. Everything else is fixed at START_VALUES.
const EXPERIMENTS = [
  { values: START_VALUES, change: ['hmin', 'hmax'] },
  { values: START_VALUES, change: ['smin'] },
  { values: START_VALUES, change: ['vmin'] },
];
const COPY_VARS = { hmin: PRESETS.hmin, hmax: PRESETS.hmax, h2min: PRESETS.h2min, h2max: PRESETS.h2max, smin: PRESETS.smin, vmin: PRESETS.vmin, pct0: formatPct1(PRESETS.pct[0]) };
const ruleOf = (v) => ({ lower: [v.hmin, v.smin, v.vmin], upper: [v.hmax, v.smax, v.vmax] });
const sameRule = (a, b) => a.lower.every((x, i) => x === b.lower[i]) && a.upper.every((x, i) => x === b.upper[i]);

export function createStep5(ctx) {
  const state = {
    file: null,            // the ORIGINAL File/Blob, kept for Save
    imageName: '',
    image: null,           // { width, height, originalWidth, originalHeight }
    source: null,          // 'fruit' | 'sample' | 'upload' | 'restore': which picture the worker holds
    startRule: FULL_RULE,  // what "Reset these controls" returns to (never read from storage)
    resizedText: '',
    result: null,          // last painted result { coverage, selected, total, rule }
    baselineSelected: null,// experiment 1: the selected count at its starting values
    loadToken: 0,          // the newest load STARTED
    sentToken: 0,          // the newest load whose setImage was SENT: the worker holds that picture (FIFO), so it is the one to commit
    items: [],
    listState: 'idle',     // idle | loading | ready | error | unavailable
    justSavedId: null,
    saving: false,
    storageStarted: false,
    failures: 0,
    versionChanged: false, // another tab upgraded the database: keep the reload notice visible
  };
  let stage = null;
  let fruit = null;        // { file, prepared } fetched and prepared once (Felix FLOW-1), so re-entering Guided does not decode again

  // ---------------------------------------------------------------- source panel (Free exploration only)
  const fileInput = h('input', { type: 'file', accept: 'image/jpeg,image/png', hidden: true, id: 's5-file', 'aria-hidden': 'true', tabindex: '-1' });
  const uploadBtn = h('button', { type: 'button', class: 'btn btn-secondary' }, icon('upload'), t('step5.upload'));
  const sampleBtns = SAMPLES.map((s) => h('button', { type: 'button', class: 'btn btn-secondary', dataset: { sample: s.file } }, icon('image'), t(`step5.${s.key}`)));
  const sourceTitle = h('h3', { class: 'panel-title' }, t('step5.source.title'));
  const pictureName = h('p', { class: 'picture-name', hidden: true });
  const readingStatus = h('div', { class: 'status-line', role: 'status' });
  const sourceError = h('div', { class: 'error-slot' });
  const emptyMsg = h('p', { class: 'empty-msg' }, t('step5.empty'));
  const sourcePanel = h('div', { class: 'content-panel panel panel--source' },
    sourceTitle, pictureName,
    h('div', { class: 'btn-row' }, uploadBtn, ...sampleBtns, fileInput),
    h('p', { class: 'note source-note' }, t('step5.samplesNote')),
    h('p', { class: 'note source-note' }, t('step5.privacy')),
    readingStatus, sourceError);
  // Guided mode has no source panel, so its loading and error messages live here.
  const guidedStatus = h('div', { class: 'status-line', role: 'status' });
  const guidedError = h('div', { class: 'error-slot' });
  const guidedName = h('p', { class: 'guided-sample' }, icon('image'), t('step5.guided.sample'));

  // ---------------------------------------------------------------- rule
  const rule = createRule({
    id: 's5',
    titles: { h: t('step5.rule.hue'), s: t('step5.rule.sat'), v: t('step5.rule.val') },
    initial: FULL_RULE,
    onInput: () => { requestThreshold(); },
  });
  const wrapTip = h('p', { class: 'tip' }, t('tip.wrap'));
  const promptEl = h('p', { class: 'prompt' });
  const rulePanel = h('div', { class: 'content-panel panel panel--rule' },
    h('h3', { class: 'panel-title' }, t('step5.rule.title')),
    h('div', { class: 'rule-groups' }, rule.groups.h.el, rule.groups.s.el, rule.groups.v.el),
    wrapTip, promptEl);
  const resizedNote = h('p', { class: 'note', hidden: true });
  const compareNote = h('p', { class: 'note compare-note', hidden: true }, t('step5.compare'));

  // ---------------------------------------------------------------- picture panels
  function picturePanel(titleKey, captionKey, { checker = false } = {}) {
    const canvas = h('canvas', { class: 'media-canvas', role: 'img', width: 4, height: 3 });
    const title = h('h3', { class: 'panel-title', tabindex: '-1' }, t(titleKey));
    const chip = h('span', { class: 'tag tag--updating chip-updating' }, icon('info'), t('status.processing'));
    const frame = h('div', { class: `canvas-frame${checker ? ' checkerboard' : ''}` }, canvas);
    const el = h('div', { class: 'content-panel panel panel--picture', 'aria-busy': 'false' },
      h('div', { class: 'panel-head' }, title, chip), frame, h('p', { class: 'caption' }, t(captionKey)));
    return { el, canvas, title };
  }
  const original = picturePanel('step5.panel.original', 'step5.caption.original');
  const maskPanel = picturePanel('step5.panel.mask', 'step5.caption.mask');
  const isolated = picturePanel('step5.panel.isolated', 'step5.caption.isolated', { checker: true });
  const pictureRow = h('div', { class: 'picture-row' }, original.el, maskPanel.el, isolated.el);
  const panelsBusy = [original.el, maskPanel.el, isolated.el];

  // ---------------------------------------------------------------- meter
  const countEl = h('p', { class: 'readout-m num meter-count' });
  const pctNum = h('span', { class: 'readout-xl num' });          // only the number is big (V-B1)
  const pctLabel = h('span', { class: 'meter-label' });
  const pctEl = h('p', { class: 'meter-headline' }, pctNum, pctLabel);
  const barFill = h('div', { class: 'meter-fill' });
  const meterMsg = h('p', { class: 'note', hidden: true });
  const liveEl = h('div', { class: 'sr-only' });
  const live = createLive(liveEl);
  const meter = h('div', { class: 'content-panel panel panel--meter', 'aria-busy': 'false' },
    h('div', { class: 'meter-row' },
      h('div', { class: 'meter-pct' }, pctEl, h('span', { class: 'tag tag--updating chip-updating' }, icon('info'), t('status.processing'))),
      h('div', { class: 'meter-bar', 'aria-hidden': 'true' }, barFill), countEl),
    h('p', { class: 'note meter-explain' }, t('step5.coverage.explain')),
    meterMsg, liveEl);
  const stripPct = h('span', { class: 'num strip-pct' });
  const stripBar = h('span', { class: 'meter-bar meter-bar--mini' }, h('span', { class: 'meter-fill' }));
  const processError = h('div', { class: 'error-slot' });

  // ---------------------------------------------------------------- save group (Free exploration only)
  const nameInput = h('input', { type: 'text', id: 's5-name', class: 'text-field', maxlength: MAX_NAME_LENGTH, placeholder: t('save.name.placeholder'), autocomplete: 'off' });
  const saveBtn = h('button', { type: 'submit', class: 'btn btn-primary' }, t('save.button'));
  const saveStatus = h('div', { class: 'status-line', role: 'status' });
  const saveError = h('div', { class: 'error-slot' });
  const saveForm = h('form', { class: 'save-form', novalidate: true },
    h('label', { for: nameInput.id, class: 'field-label' }, t('save.name.label')), nameInput, saveBtn);
  const unavailableNote = h('p', { class: 'note', hidden: true }, t('storage.unavailable'));
  const saveGroup = h('div', { class: 'content-panel panel panel--save' },
    h('h3', { class: 'panel-title' }, t('save.title')), saveForm,
    h('p', { class: 'note' }, t('save.where')), saveStatus, saveError, unavailableNote);

  // ---------------------------------------------------------------- saved list (always available, both modes)
  const listTitle = h('h3', { class: 'panel-title', tabindex: '-1', id: 's5-saved' }, t('list.title'));
  const listBanner = h('div', { class: 'error-slot' });
  const listBody = h('div', { class: 'list-body' });
  const resetBtn = h('button', { type: 'button', class: 'btn btn-danger-quiet', hidden: true, 'aria-label': t('list.reset.aria'), 'aria-describedby': 's5-reset-hint' }, icon('trash'), t('list.reset'));
  const resetHint = h('p', { class: 'note reset-hint', id: 's5-reset-hint', hidden: true }, t('list.reset.hint'));
  const listPanel = h('div', { class: 'content-panel panel panel--saved' }, listTitle, listBanner, listBody, h('div', { class: 'list-foot' }, resetBtn, resetHint));

  // Order (Wren, signed off): rule card, compact meter, three picture panels, Save, Saved experiments.
  const work = h('div', { class: 'work-area', hidden: true }, rulePanel, meter, processError, pictureRow, compareNote, resizedNote, saveGroup);
  const sticky = stickyStrip(stripPct, stripBar);
  sticky.hidden = true;                                              // no empty strip or bar before a picture exists (V-B9)

  // ================================================================ busy chip ("Updating…" after 150 ms, never dims)
  let pending = 0;
  let busyTimer = null;
  const setBusy = (on) => {
    for (const el of [...panelsBusy, meter]) {
      el.classList.toggle('is-busy', on);
      el.setAttribute('aria-busy', String(on));
    }
  };
  const beginBusy = () => { pending += 1; if (pending === 1) busyTimer = setTimeout(() => setBusy(true), BUSY_DELAY_MS); };
  const endBusy = () => { pending = Math.max(0, pending - 1); if (pending === 0) { clearTimeout(busyTimer); setBusy(false); } };

  // ================================================================ painting
  function renderResult(res, snapshot) {
    const { width, height, mask, isolated: iso, coverage, selected, total } = res;
    paintMask(maskPanel.canvas, mask, width, height);
    paintIsolated(isolated.canvas, iso, width, height);
    const pct = formatPct1(coverage);
    const n = formatInt(selected); const tot = formatInt(total);
    maskPanel.canvas.setAttribute('aria-label', t('step5.alt.mask', { pct }));
    isolated.canvas.setAttribute('aria-label', t('step5.alt.isolated', { pct }));
    countEl.textContent = t('step5.stats.count', { n, total: tot });
    const full = t('step5.stats.pct', { pct });                     // "6.8 % of the picture"
    const split = full.match(/^(.*?%)\s*(.*)$/);
    pctNum.textContent = split ? split[1] : full;
    pctLabel.textContent = split ? split[2] : '';
    barFill.style.width = `${Math.max(0, Math.min(100, coverage))}%`;
    stripPct.textContent = t('step5.stats.pct', { pct });
    stripBar.firstChild.style.width = barFill.style.width;
    live.set(t('step5.stats.aria', { n, total: tot, pct }));
    meterMsg.hidden = !(selected === 0 || selected === total);
    if (!meterMsg.hidden) meterMsg.textContent = t(selected === 0 ? 'step5.zero' : 'step5.all');
    state.result = { coverage, selected, total, rule: snapshot };
    progress(res, snapshot);
  }

  // Guided targets, checked on the result the student sees. A restore, an upload or a stale frame never counts.
  function progress(res, snapshot) {
    if (!stage || stage.mode !== 'guided' || state.source !== 'fruit') return;
    if (!sameRule(snapshot, rule.get())) return;
    const i = stage.active;
    const atStart = sameRule(snapshot, ruleOf(START_VALUES));
    if (i === 0) {
      if (atStart) state.baselineSelected = res.selected;
      else if (state.baselineSelected !== null && res.selected !== state.baselineSelected) stage.complete(0);
    } else if (i === 1 && snapshot.lower[1] >= PRESETS.smin) stage.complete(1);
    else if (i === 2 && snapshot.lower[2] >= PRESETS.vmin) stage.complete(2);
  }

  function showProcessError(retry) {
    state.failures += 1;
    clear(processError);
    const again = h('button', { type: 'button', class: 'btn btn-secondary' }, t('process.error.retry'));
    again.addEventListener('click', () => { clear(processError); retry(); });
    const text = state.failures >= 2 ? `${t('process.error')} ${t('process.error.persist')}` : t('process.error');
    processError.append(strip('fail', text, again));
  }

  // ================================================================ threshold (rAF throttle + latest wins)
  async function runThreshold() {
    if (!state.image) return;
    const snapshot = rule.get();
    const imageAtRequest = state.image;
    beginBusy();
    try {
      const res = await ctx.vision.threshold(snapshot.lower, snapshot.upper);
      if (!res || state.image !== imageAtRequest) return;           // superseded: draw nothing
      clear(processError); state.failures = 0;
      renderResult(res, snapshot);
    } catch (err) {
      // The refresh() on 'ready' redraws after an automatic recovery, so stay quiet while the engine restarts.
      if (err && (err.code === 'restarted' || err.code === 'no-image')) return;
      if (ctx.vision.status === 'recovering') return;
      console.error('[step5] threshold failed', err);
      showProcessError(runThreshold);
    } finally { endBusy(); }
  }
  const requestThreshold = rafThrottle(runThreshold);

  // ================================================================ layout per mode
  function renderLayout() {
    const guided = !stage || stage.mode === 'guided';
    sourcePanel.hidden = guided;
    saveGroup.hidden = guided;
    wrapTip.hidden = guided;
    guidedName.hidden = !guided;
    guidedStatus.hidden = !guided;
    guidedError.hidden = !guided;
    resizedNote.hidden = guided || !state.resizedText;
    promptEl.hidden = guided || !promptEl.textContent;
    emptyMsg.hidden = guided || !!state.image;
    compareNote.hidden = !(guided && stage && (stage.active === 1 || stage.active === 2) && !!state.image);
  }
  function showWork(on) {
    work.hidden = !on;
    sticky.hidden = !on;
    sourceTitle.textContent = t(on ? 'step5.source.another' : 'step5.source.title');
    sourcePanel.classList.toggle('is-compact', on);
    pictureName.hidden = !on || !state.imageName;
    pictureName.textContent = state.imageName;
    pictureName.title = state.imageName;
    renderLayout();
  }
  function setReading(text) { readingStatus.textContent = text; guidedStatus.textContent = text; }
  function uploadError(code) {
    clear(sourceError); clear(guidedError);
    const text = code === 'type' ? t('upload.error.type') : code === 'size' ? t('upload.error.size', { mb: MAX_FILE_MB }) : t('upload.error.read');
    sourceError.append(strip('fail', text));
    guidedError.append(strip('fail', text));
  }

  // ================================================================ load a picture (Fruit table, upload, sample or restore)
  /** Returns true (loaded), false (failed, error shown) or null (a newer choice replaced this one: say nothing). */
  async function loadPicture(file, { name, imageName, rule: startRule, resetRule, prompt, silent = false, source = 'upload', prepare }) {
    const token = ++state.loadToken;
    clear(sourceError); clear(guidedError); clear(processError);
    setReading(t('step5.reading'));
    const fail = (code) => { if (!silent) uploadError(code); };
    try {
      validateFile(file);
      const prepared = prepare ? await prepare() : await prepareImage(file);
      if (token !== state.loadToken) return null;                    // a newer choice started: do not send this one
      state.sentToken = token;                                       // from here the worker's picture is this one
      await ctx.vision.setImage(prepared.imageData);                 // transfers the buffer; prepared.canvas keeps the pixels
      if (state.sentToken !== token) return null;                    // a later picture was sent after this one: it commits
      // Commit: the Original, the state and the worker all hold the same picture from here on.
      paintCanvas(original.canvas, prepared.canvas);
      original.canvas.setAttribute('aria-label', `${t('step5.alt.original', { w: prepared.width, h: prepared.height })}${imageName ? `, ${imageName}` : ''}`);
      state.file = file;
      state.imageName = imageName || '';
      state.image = { width: prepared.width, height: prepared.height, originalWidth: prepared.originalWidth, originalHeight: prepared.originalHeight };
      state.source = source;
      state.startRule = resetRule || FULL_RULE;
      state.result = null; state.failures = 0; state.baselineSelected = null;
      state.resizedText = prepared.resized ? t('step5.resized', { w: prepared.width, h: prepared.height }) : '';
      resizedNote.textContent = state.resizedText;
      rule.set(startRule.lower, startRule.upper);
      promptEl.textContent = prompt ? t(prompt) : '';
      nameInput.value = name || '';
      clear(saveError); clear(saveStatus);
      showWork(true);
      setReading('');
      await runThreshold();
      return true;
    } catch (err) {
      if (token !== state.loadToken && state.sentToken !== token) return null;
      setReading('');
      if (err instanceof PipelineError) { fail(err.code); return false; }
      console.error('[step5] could not load the picture', err);
      if (err && ['unavailable', 'init-error', 'terminated', 'bad-request', 'internal', 'opencv', 'crashed', 'fatal', 'restarted'].includes(err.code)) {
        if (!silent) { sourceError.append(strip('fail', t('process.error'))); guidedError.append(strip('fail', t('process.error'))); }
      } else fail('read');
      return false;
    }
  }

  /** The Fruit table is fetched and prepared once. Later loads send a fresh copy of the same pixels (the transfer empties the old one). */
  async function loadFruit({ rule: startRule, resetRule, prompt, silent = false }) {
    const sample = SAMPLES[0];
    try {
      if (!fruit) {
        const response = await fetch(new URL(`../../samples/${sample.file}`, import.meta.url));
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const blob = await response.blob();
        fruit = { file: new File([blob], sample.file, { type: 'image/png' }), prepared: null };
      }
    } catch (err) {
      console.error('[step5] sample failed', err);
      setReading('');
      uploadError('read');
      return false;
    }
    const prepare = async () => {
      if (!fruit.prepared) {
        const p = await prepareImage(fruit.file);
        fruit.prepared = { canvas: p.canvas, width: p.width, height: p.height, originalWidth: p.originalWidth, originalHeight: p.originalHeight, resized: p.resized };
        return p;
      }
      const c = fruit.prepared.canvas;
      return { ...fruit.prepared, imageData: c.getContext('2d').getImageData(0, 0, c.width, c.height) };
    };
    return loadPicture(fruit.file, { name: '', imageName: sample.file, rule: startRule, resetRule, prompt, silent, source: 'fruit', prepare });
  }

  async function useSample(sample) {
    clear(sourceError);
    setReading(t('step5.reading'));
    if (sample.fruit) return loadFruit({ rule: sample.rule, resetRule: sample.rule, prompt: 'step5.prompt.sample' });
    try {
      const response = await fetch(new URL(`../../samples/${sample.file}`, import.meta.url));
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const blob = await response.blob();
      const file = new File([blob], sample.file, { type: 'image/png' });
      return await loadPicture(file, { name: '', imageName: sample.file, rule: sample.rule, resetRule: sample.rule, prompt: 'step5.prompt.sample', source: 'sample' });
    } catch (err) {
      console.error('[step5] sample failed', err);
      setReading('');
      uploadError('read');
      return false;
    }
  }

  uploadBtn.addEventListener('click', () => fileInput.click());
  fileInput.addEventListener('change', async () => {
    const file = fileInput.files && fileInput.files[0];
    fileInput.value = '';                                             // choosing the same file again still fires change
    if (!file) return;
    await loadPicture(file, { name: '', imageName: file.name, rule: FULL_RULE, resetRule: FULL_RULE, prompt: 'step5.prompt.upload', source: 'upload' });
  });
  sampleBtns.forEach((btn, i) => btn.addEventListener('click', () => useSample(SAMPLES[i])));

  // ================================================================ guided: experiments on the Fruit table
  /** Put the rule at an experiment's starting values (the picture is already the Fruit table). */
  function setGuidedRule(i) {
    rule.setValues(EXPERIMENTS[i].values);
    state.baselineSelected = null;
    if (state.image) requestThreshold();
  }
  function lockFor(i) { rule.lock(EXPERIMENTS[i].values, EXPERIMENTS[i].change); }

  function showExperiment(i, why) {
    if (why !== 'lock') {
      if (state.source !== 'fruit') {
        // The worker holds another picture (or none yet): load the Fruit table with this experiment's starting rule.
        loadFruit({ rule: ruleOf(EXPERIMENTS[i].values), resetRule: SAMPLES[0].rule, prompt: null });
      } else setGuidedRule(i);
    }
    lockFor(i);
    renderLayout();
  }

  /** Back to Guided: the numbers are valid only on the Fruit table, so reload it (Nora F2). Say so when something changed. */
  function enterGuided() {
    const i = stage.active;
    const differs = state.source !== 'fruit' || !sameRule(rule.get(), ruleOf(EXPERIMENTS[i].values));
    showExperiment(i, 'mode');
    stage.showReturnNote(differs ? t('step5.guided.return') : '');
    return true;                                                      // handled: no generic reload
  }

  stage = createStage(ctx, {
    n: 5,
    total: 3,
    vars: COPY_VARS,
    noUnlock: true,
    understand: ['step5.out.original', 'step5.out.mask', 'step5.out.isolated', 'step5.coverage.explain'],
    checks: [
      { key: 'step5.check.1', correct: 'a', exp: 0, after: true },     // coverage meaning: asked after the student has seen the number
      { key: 'step5.check.2', correct: 'a', exp: 1 },
      { key: 'step5.check.3', correct: 'a', exp: 2 },
    ],
    freeChecks: [],
    announceChange: [true, true, true],
    applyExperiment(i, why) { showExperiment(i, why); },
    applyFree() { rule.unlock(); renderLayout(); },
    freeReset() { rule.set(state.startRule.lower, state.startRule.upper); if (state.image) requestThreshold(); },
    onMode(mode) { if (mode === 'guided') return enterGuided(); renderLayout(); return false; },
    valuesHold(i) {
      const cur = rule.values();
      return Object.keys(cur).every((key) => EXPERIMENTS[i].change.includes(key) || cur[key] === EXPERIMENTS[i].values[key]);
    },
    after: (g) => (g.doneCount() === EXPERIMENTS.length
      ? [{ text: t('step5.conclusion'), button: { label: t('step5.explore'), onClick: () => stage.setMode('free') } }] : []),
  });

  // The Saved experiments link (stage header): the list is always available, even in guided mode.
  const savedLink = h('a', { href: '#s5-saved', class: 'saved-link' }, t('step5.saved.link'));
  savedLink.addEventListener('click', (e) => { e.preventDefault(); listTitle.focus(); listTitle.scrollIntoView({ block: 'start' }); });
  stage.headExtras.append(savedLink);

  stage.labCol.prepend(sticky);
  stage.labSlot.append(guidedName, guidedStatus, guidedError, sourcePanel, emptyMsg, work, listPanel);
  renderLayout();

  // ================================================================ saved experiments
  const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' });

  function storageMessage(err) {
    switch (err && err.code) {
      case 'quota': return t('storage.quota');
      case 'unavailable': return t('storage.unavailable');
      case 'version': return t('storage.version');
      default: return t('storage.saveError');
    }
  }
  function showBanner(kind) {
    clear(listBanner);
    if (kind === 'blocked') {
      const retry = h('button', { type: 'button', class: 'btn btn-secondary' }, t('storage.blocked.retry'));
      retry.addEventListener('click', () => { clear(listBanner); refreshList(); });
      listBanner.append(strip('warn', t('storage.blocked'), retry));
    } else if (kind === 'resetBlocked') {
      listBanner.append(strip('warn', t('storage.resetBlocked')));          // role=status, no button: the reset finishes by itself
    } else if (kind === 'version') {
      const reload = h('button', { type: 'button', class: 'btn btn-secondary' }, t('storage.version.reload'));
      reload.addEventListener('click', () => location.reload());
      listBanner.append(strip('warn', t('storage.version'), reload));
    }
  }

  function renderList() {
    clear(listBody);
    const showReset = state.listState === 'ready' && state.items.length > 0;
    resetBtn.hidden = !showReset;
    resetHint.hidden = !showReset;
    saveGroup.classList.toggle('is-unavailable', state.listState === 'unavailable');
    saveForm.hidden = state.listState === 'unavailable';
    unavailableNote.hidden = state.listState !== 'unavailable';
    if (state.listState === 'unavailable') { listBody.append(h('p', { class: 'note' }, t('storage.unavailable'))); return; }
    if (state.listState === 'error') {
      const retry = h('button', { type: 'button', class: 'btn btn-secondary' }, t('list.error.retry'));
      retry.addEventListener('click', () => refreshList());
      listBody.append(strip('fail', t('list.error'), retry));
      return;
    }
    if (state.listState !== 'ready') return;
    if (state.items.length === 0) { listBody.append(h('p', { class: 'note' }, t('list.empty'))); return; }
    const ul = h('ul', { class: 'saved-list' });
    for (const item of state.items) {
      const { lower, upper } = item.thresholds;
      const wraps = lower[0] > upper[0];
      const restore = h('button', { type: 'button', class: 'btn btn-secondary', 'aria-label': t('list.restore.aria', { name: item.name }), dataset: { action: 'restore', id: item.id } }, t('list.restore'));
      const del = h('button', { type: 'button', class: 'btn btn-danger-quiet', 'aria-label': t('list.delete.aria', { name: item.name }), dataset: { action: 'delete', id: item.id } }, icon('trash'), t('list.delete'));
      restore.addEventListener('click', () => doRestore(item));
      del.addEventListener('click', () => doDelete(item, del));
      ul.append(h('li', { class: 'saved-item', dataset: { id: item.id } },
        h('div', { class: 'saved-main' },
          h('p', { class: 'saved-name' }, item.name, item.id === state.justSavedId ? h('span', { class: 'tag-new tag-saved' }, icon('check'), t('save.justSaved')) : null),
          h('p', { class: 'saved-meta' }, t('list.item.meta', { date: dateFormat.format(new Date(item.createdAt)), pct: formatPct1(item.coverage) })),
          h('p', { class: 'saved-meta num' }, t('list.item.count', { n: formatInt(item.selected), total: formatInt(item.total) })),
          h('p', { class: 'saved-meta num' }, t('list.item.thresholds', { hmin: lower[0], hmax: upper[0], smin: lower[1], smax: upper[1], vmin: lower[2], vmax: upper[2] }), wraps ? ` ${t('list.item.wrap')}` : '')),
        h('div', { class: 'saved-actions' }, restore, del)));
    }
    listBody.append(ul);
  }

  async function refreshList() {
    state.listState = 'loading';
    try {
      state.items = await listExperiments();
      state.listState = 'ready';
      if (!state.versionChanged) clear(listBanner);       // the "changed in another tab" notice stays until the page is reloaded (Quinn D2)
    } catch (err) {
      console.error('[step5] list failed', err);
      state.listState = err && err.code === 'unavailable' ? 'unavailable' : 'error';
    }
    renderList();
  }

  function startStorage() {
    if (state.storageStarted) return;
    state.storageStarted = true;
    openExperimentsDb({ onBlocked: () => showBanner('blocked'), onVersionChange: () => { state.versionChanged = true; refreshList().then(() => showBanner('version')); } }).catch(() => {});
    refreshList();
  }

  // ---- Save (only on an explicit click, only in Free exploration)
  saveForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (state.saving || !state.file || !state.result) return;
    state.saving = true;
    clear(saveError);
    saveStatus.textContent = t('save.saving');
    const name = nameInput.value.trim() || t('save.name.fallback');
    const { coverage, selected, total, rule: used } = state.result;
    try {
      const id = await saveExperiment({
        name, image: state.file, imageName: state.imageName,
        width: state.image.originalWidth, height: state.image.originalHeight,
        thresholds: { lower: used.lower, upper: used.upper }, coverage, selected, total,
      });
      state.justSavedId = id;
      saveStatus.textContent = '';
      const message = t('save.done', { name });
      ctx.toast(message); ctx.announce(message);
      await refreshList();
    } catch (err) {
      console.error('[step5] save failed', err);
      saveStatus.textContent = '';
      if (err && err.code === 'unavailable') { state.listState = 'unavailable'; renderList(); }
      saveError.append(strip('fail', storageMessage(err)));
    } finally { state.saving = false; }
  });

  // ---- Restore: switch to Free exploration first (no separate announcement), then recompute from the saved image + thresholds.
  // A restore never counts toward an experiment or an unlock: progress() only counts the Fruit table in guided mode.
  async function doRestore(item) {
    clear(saveError); clear(listBanner);
    try {
      const record = await getExperiment(item.id);
      if (!record) throw new Error('missing record');
      stage.setMode('free', { announce: false });
      const ok = await loadPicture(record.image, { name: record.name, imageName: record.imageName, rule: record.thresholds, resetRule: FULL_RULE, prompt: null, silent: true, source: 'restore' });
      if (ok === null) return;                                       // a newer choice replaced this restore: nothing failed
      if (!ok) throw new Error('could not load the saved picture');
      const message = t('restore.done', { name: record.name });
      ctx.toast(message); ctx.announce(message);
      original.title.focus();
    } catch (err) {
      console.error('[step5] restore failed', err);
      clear(sourceError); clear(listBanner);                        // one error, not two
      listBanner.append(strip('fail', t('restore.error')));
    }
  }

  // ---- Delete one (confirmation names what is lost)
  async function doDelete(item, opener) {
    const confirmed = await confirmDialog({
      title: t('dialog.delete.title', { name: item.name }), body: t('dialog.delete.body'),
      cancel: t('dialog.delete.cancel'), confirm: t('dialog.delete.confirm'),
      opener, fallbackFocus: () => listTitle,
    });
    if (!confirmed) return;
    const index = state.items.findIndex((x) => x.id === item.id);
    try {
      await deleteExperiment(item.id);
      state.items = state.items.filter((x) => x.id !== item.id);
      if (state.justSavedId === item.id) state.justSavedId = null;
      renderList();
      const message = t('delete.done', { name: item.name });
      ctx.toast(message); ctx.announce(message);
      const next = state.items[Math.min(index, state.items.length - 1)];
      const target = next ? listBody.querySelector(`[data-id="${next.id}"] button`) : listTitle;
      (target || listTitle).focus();
    } catch (err) {
      console.error('[step5] delete failed', err);
      clear(listBanner); listBanner.append(strip('fail', t('delete.error')));
    }
  }

  // ---- Reset app data (the only caller of resetAppData; never touches the picture on screen)
  resetBtn.addEventListener('click', async () => {
    const n = state.items.length;
    const confirmed = await confirmDialog({
      title: t('dialog.reset.title'), body: n === 1 ? t('dialog.reset.body.one') : t('dialog.reset.body.many', { n }),
      cancel: t('dialog.reset.cancel'), confirm: t('dialog.reset.confirm'),
      opener: resetBtn, fallbackFocus: () => listTitle,
    });
    if (!confirmed) return;
    try {
      await resetAppData({ onBlocked: () => showBanner('resetBlocked') });
      state.items = []; state.justSavedId = null; state.listState = 'ready';   // do not re-open the database here
      clear(listBanner);
      renderList();
      ctx.toast(t('reset.done')); ctx.announce(t('reset.done'));
      listTitle.focus();
    } catch (err) {
      console.error('[step5] reset failed', err);
      clear(listBanner); listBanner.append(strip('fail', t('reset.error')));
    }
  });

  renderList();

  return {
    n: 5, section: stage.section, heading: stage.heading, stage,
    onEnter() { startStorage(); stage.start(); },
    refresh() { if (state.image) { clear(processError); requestThreshold(); } },   // also redraws after an automatic recovery
    setUnlock: stage.setUnlock,
  };
}
