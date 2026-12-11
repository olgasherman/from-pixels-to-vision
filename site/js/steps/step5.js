// Stage 5: run the rule on every pixel of a picture. The Fruit table loads on first entry. Pick a sample or upload one,
// set the rule, see the original, the mask and the isolated colors side by side with the selected count and percent,
// then Save / Restore / Delete / Reset. All cv.* work happens in the worker (vision client).
// IndexedDB is used only through storage/experiments.js.
import { t, formatInt, formatPct1 } from './copy.js';
import { h, icon, strip, clear, createLive, rafThrottle, confirmDialog, disclosure } from './ui.js';
import { stepShell, stickyStrip } from './common.js';
import { createRule } from './rule.js';
import { prepareImage, validateFile, paintCanvas, paintMask, paintIsolated, MAX_FILE_MB, PipelineError } from '../image/pipeline.js';
import { saveExperiment, listExperiments, getExperiment, deleteExperiment, resetAppData, openExperimentsDb, MAX_NAME_LENGTH } from '../storage/experiments.js';

// One rule for every picture: it continues stage 4 (H 45–75, S and V unrestricted). Switching pictures keeps it (decisions D7).
const DEFAULT_RULE = { lower: [45, 0, 0], upper: [75, 255, 255] };
const SAMPLES = [
  { key: 'sample.1', file: 'fruit-table.png' },
  { key: 'sample.2', file: 'autumn-garden.png' },
];
const EXPERIMENT_PICTURE = 'fruit-table.png';          // the optional experiments are written for this picture only
const BUSY_DELAY_MS = 150;

export function createStep5(ctx) {
  const { section, heading, body } = stepShell(5);
  const state = {
    file: null,            // the ORIGINAL File/Blob, kept for Save
    imageName: '',
    source: null,          // which button made the picture: a sample file name, 'upload' or 'restore'
    image: null,           // { width, height, originalWidth, originalHeight }
    result: null,          // last painted result { coverage, selected, total, rule }
    pickId: 0,             // D-1: counts every choice (sample, upload, restore); an older one must not land after a newer one
    loadToken: 0,          // the newest load STARTED
    sentToken: 0,          // the newest load whose setImage was SENT: the worker holds that picture (FIFO), so it is the one to commit
    changedRule: false,
    items: [],
    listState: 'idle',     // idle | loading | ready | error | unavailable
    justSavedId: null,
    saving: false,
    storageStarted: false,
    failures: 0,
    autoLoaded: false,     // the Fruit table is loaded once, on first entry
    done: false,
  };

  // ---------------------------------------------------------------- source row: Fruit table | Autumn garden | Upload photo
  const fileInput = h('input', { type: 'file', accept: 'image/jpeg,image/png', hidden: true, id: 's5-file', 'aria-hidden': 'true', tabindex: '-1' });
  const uploadBtn = h('button', { type: 'button', class: 'btn btn-secondary', 'aria-pressed': 'false', dataset: { source: 'upload' } }, icon('upload'), t('step5.upload'));
  const sampleBtns = SAMPLES.map((s) => h('button', { type: 'button', class: 'btn btn-secondary', 'aria-pressed': 'false', dataset: { sample: s.file, source: s.file } }, icon('image'), t(`step5.${s.key}`)));
  const pictureName = h('p', { class: 'picture-name', hidden: true });
  const readingStatus = h('div', { class: 'status-line', role: 'status' });
  const sourceError = h('div', { class: 'error-slot' });
  const emptyMsg = h('p', { class: 'empty-msg', hidden: true }, t('step5.empty'));
  const sourceRow = h('div', { class: 'source-row' },
    h('div', { class: 'btn-row' }, ...sampleBtns, uploadBtn, fileInput),
    pictureName,
    h('p', { class: 'note source-note' }, t('step5.privacy')));
  const allSourceBtns = [...sampleBtns, uploadBtn];
  function markSource() {
    for (const b of allSourceBtns) b.setAttribute('aria-pressed', String(b.dataset.source === state.source));
    for (const el of experimentEls) el.hidden = state.source !== EXPERIMENT_PICTURE;
  }

  // ---------------------------------------------------------------- rule
  const rule = createRule({
    id: 's5',
    titles: { h: t('step5.rule.hue'), s: t('step5.rule.sat'), v: t('step5.rule.val') },
    initial: DEFAULT_RULE,
    onInput: () => { state.changedRule = true; requestThreshold(); if (!state.done) { state.done = true; ctx.markDone(5); } },
  });
  const hp = rule.groups.h.parts;
  const limits = disclosure(t('step4.rule.more'), rule.groups.s.el, rule.groups.v.el);
  limits.el.classList.add('q--limits');
  const resetBtn5 = h('button', { type: 'button', class: 'btn btn-secondary btn-sm', id: 's5-reset' }, t('rule.reset'));
  resetBtn5.addEventListener('click', () => {
    rule.set(DEFAULT_RULE.lower, DEFAULT_RULE.upper);
    requestThreshold();
    ctx.announce(t('rule.reset.done'));
  });
  const resizedNote = h('p', { class: 'note', hidden: true });

  // ---------------------------------------------------------------- picture panels
  function picturePanel(titleKey, captionKey, { checker = false } = {}) {
    const canvas = h('canvas', { class: 'media-canvas', role: 'img', width: 4, height: 3 });
    const title = h('h2', { class: 'panel-title', tabindex: '-1' }, t(titleKey));
    const chip = h('span', { class: 'tag tag--updating chip-updating' }, icon('info'), t('status.processing'));
    const frame = h('div', { class: `canvas-frame${checker ? ' checkerboard' : ''}` }, canvas);
    const el = h('div', { class: 'card panel panel--picture', 'aria-busy': 'false' },
      h('div', { class: 'panel-head' }, title, chip), h('div', { class: 'frame-slot' }, frame), h('p', { class: 'caption' }, t(captionKey)));
    return { el, canvas, title };
  }
  const original = picturePanel('step5.panel.original', 'step5.caption.original');
  const maskPanel = picturePanel('step5.panel.mask', 'step5.caption.mask');
  const isolated = picturePanel('step5.panel.isolated', 'step5.caption.isolated', { checker: true });
  const pictureRow = h('div', { class: 'picture-row' }, original.el, maskPanel.el, isolated.el);
  const panelsBusy = [original.el, maskPanel.el, isolated.el];

  // ---------------------------------------------------------------- results cell: percent, count, Save
  const countEl = h('p', { class: 'readout-m num meter-count' });
  const pctNum = h('span', { class: 'readout-xl num' });          // only the number is big
  const pctLabel = h('span', { class: 'meter-label' });
  const pctEl = h('p', { class: 'meter-headline' }, pctNum, pctLabel);
  const meterMsg = h('p', { class: 'note', hidden: true });
  const liveEl = h('div', { class: 'sr-only' });
  const live = createLive(liveEl, 400);
  const nameInput = h('input', { type: 'text', id: 's5-name', class: 'text-field', maxlength: MAX_NAME_LENGTH, placeholder: t('save.name.placeholder'), 'aria-label': t('save.name.label'), autocomplete: 'off' });
  const saveBtn = h('button', { type: 'submit', class: 'btn btn-primary' }, t('save.button'));
  const saveStatus = h('div', { class: 'status-line', role: 'status' });
  const saveError = h('div', { class: 'error-slot' });
  const saveForm = h('form', { class: 'save-form', novalidate: true },
    h('label', { for: nameInput.id, class: 'sr-only' }, t('save.name.label')), nameInput, saveBtn);
  const unavailableNote = h('p', { class: 'note', hidden: true }, t('storage.unavailable'));
  const meter = h('div', { class: 'results panel--meter', 'aria-busy': 'false' },
    h('span', { class: 'tag tag--updating chip-updating' }, icon('info'), t('status.processing')),
    pctEl, countEl, h('p', { class: 'note' }, t('step5.stats.note')), meterMsg, saveForm, saveStatus, saveError, unavailableNote, liveEl);
  const stripPct = h('span', { class: 'num strip-pct' });
  const stripBar = h('span', { class: 'meter-bar meter-bar--mini' }, h('span', { class: 'meter-fill' }));
  const processError = h('div', { class: 'error-slot' });

  const rulePanel = h('div', { class: 'card panel panel--rule rule5' },
    h('div', { class: 'rule5-min' }, hp.min),
    h('div', { class: 'rule5-max' }, hp.max),
    h('div', { class: 'rule5-strip' }, hp.strip, hp.note),
    h('div', { class: 'rule5-extra' }, resetBtn5, limits.el),
    meter);

  // ---------------------------------------------------------------- optional experiments (Fruit table only) and the wrap question
  function experiment(n, patch) {
    const btn = h('button', { type: 'button', class: 'btn btn-secondary', dataset: { experiment: n } }, t(`exp.${n}.set`));
    btn.addEventListener('click', () => {
      const next = rule.get();
      patch(next);
      rule.set(next.lower, next.upper);
      state.changedRule = true;
      requestThreshold();
      ctx.announce(t('exp.set.done', { rule: t('list.item.thresholds', { hmin: next.lower[0], hmax: next.upper[0], smin: next.lower[1], smax: next.upper[1], vmin: next.lower[2], vmax: next.upper[2] }) }));
    });
    // W-04: each experiment is an ordinary top-level disclosure in the same row as the wrap question; its summary is the question.
    return disclosure(t(`exp.${n}.q`), h('p', {}, t(`exp.${n}.a`)), h('div', { class: 'btn-row' }, btn));
  }
  // exp.3 ("same rule on another picture") is dropped: it only points at the picture buttons above.
  const experimentEls = [
    experiment(1, (r) => { r.lower = [45, 60, 0]; r.upper = [75, 255, 255]; }).el,    // "Default rule with Min Saturation 60": the whole rule, so there is no order to follow
    experiment(2, (r) => { r.lower = [45, 0, 150]; r.upper = [75, 255, 255]; }).el,   // "Default rule with Min Value 150"
  ];
  for (const el of experimentEls) el.hidden = true;
  const wrapQ = disclosure(t('rule.q.wrap'), h('p', {}, t('rule.a.wrap')));
  const optionalRow = h('div', { class: 'q-row' }, ...experimentEls, wrapQ.el);

  // ---------------------------------------------------------------- saved experiments (a disclosure, closed by default)
  const listTitle = h('h2', { class: 'panel-title', tabindex: '-1' }, t('list.title'));
  const listSummary = h('summary', {}, t('list.title'));
  const listBanner = h('div', { class: 'error-slot' });
  const listBody = h('div', { class: 'list-body' });
  const resetBtn = h('button', { type: 'button', class: 'btn btn-danger-quiet', hidden: true }, icon('trash'), t('list.reset'));
  const listPanel = h('details', { class: 'card panel panel--saved saved-disclosure' },
    listSummary,
    h('div', { class: 'saved-inner' }, listTitle, h('p', { class: 'note' }, t('save.where')), listBanner, listBody, h('div', { class: 'list-foot' }, resetBtn)));

  const work = h('div', { class: 'work-area', hidden: true }, processError, pictureRow, resizedNote, rulePanel, optionalRow);
  const sticky = stickyStrip(stripPct, stripBar);
  sticky.hidden = true;                                              // no empty strip or bar before a picture exists
  body.append(sticky, sourceRow, readingStatus, sourceError, emptyMsg, work, listPanel);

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
    const full = t('step5.stats.pct', { pct });                     // "11.2 % selected"
    const split = full.match(/^(.*?)\s*%\s*(.*)$/);
    clear(pctNum).append(split ? split[1] : full, ...(split ? [h('span', { class: 'pct-sign' }, '%')] : []));   // F1: number in mono, % in the body font, no space between
    pctLabel.textContent = split ? split[2] : '';
    clear(stripPct).append(split ? split[1] : full, ...(split ? [h('span', { class: 'pct-sign' }, '%'), ` ${split[2]}`] : []));
    stripBar.firstChild.style.width = `${Math.max(0, Math.min(100, coverage))}%`;
    live.set(t('step5.stats.aria', { n, total: tot, pct }));
    meterMsg.hidden = !(selected === 0 || selected === total);
    if (!meterMsg.hidden) meterMsg.textContent = t(selected === 0 ? 'step5.zero' : 'step5.all');
    state.result = { coverage, selected, total, rule: snapshot };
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

  // ================================================================ load a picture (upload, sample or restore)
  function showWork(on) {
    work.hidden = !on;
    sticky.hidden = !on;
    emptyMsg.hidden = on;
    pictureName.hidden = !on || !state.imageName || state.source !== 'upload' && state.source !== 'restore';
    pictureName.textContent = state.imageName;
    pictureName.title = state.imageName;
  }
  function uploadError(code) {
    clear(sourceError);
    const text = code === 'type' ? t('upload.error.type') : code === 'size' ? t('upload.error.size', { mb: MAX_FILE_MB }) : t('upload.error.read');
    sourceError.append(strip('fail', text));
  }

  /** Returns true (loaded), false (failed, error shown) or null (a newer choice replaced this one: say nothing).
   *  `rule` is passed only when restoring a saved experiment. Choosing another picture keeps the current rule. */
  async function loadPicture(file, { name, imageName, rule: startRule = null, source, silent = false }) {
    const token = ++state.loadToken;
    clear(sourceError); clear(processError);
    readingStatus.textContent = t('step5.reading');
    if (!state.image) emptyMsg.hidden = true;
    const fail = (code) => { if (!silent) uploadError(code); };
    try {
      validateFile(file);
      const prepared = await prepareImage(file);
      if (token !== state.loadToken) return null;                    // a newer choice started: do not send this one
      state.sentToken = token;                                       // from here the worker's picture is this one
      await ctx.vision.setImage(prepared.imageData);                 // transfers the buffer; prepared.canvas keeps the pixels
      if (state.sentToken !== token) return null;                    // a later picture was sent after this one: it commits
      // Commit: the Original, the state and the worker all hold the same picture from here on.
      paintCanvas(original.canvas, prepared.canvas);
      original.canvas.setAttribute('aria-label', `${t('step5.alt.original', { w: prepared.width, h: prepared.height })}${imageName ? `, ${imageName}` : ''}`);
      state.file = file;
      state.imageName = imageName || '';
      state.source = source;
      state.image = { width: prepared.width, height: prepared.height, originalWidth: prepared.originalWidth, originalHeight: prepared.originalHeight };
      state.result = null; state.failures = 0;
      resizedNote.hidden = !prepared.resized;
      if (prepared.resized) resizedNote.textContent = t('step5.resized', { w: prepared.width, h: prepared.height });
      if (startRule) rule.set(startRule.lower, startRule.upper);
      nameInput.value = name || '';
      clear(saveError); clear(saveStatus);
      readingStatus.textContent = '';
      showWork(true);
      markSource();
      await runThreshold();
      return true;
    } catch (err) {
      if (token !== state.loadToken && state.sentToken !== token) return null;
      readingStatus.textContent = '';
      if (!state.image) emptyMsg.hidden = false;
      if (err instanceof PipelineError) { fail(err.code); return false; }
      console.error('[step5] could not load the picture', err);
      if (err && ['unavailable', 'init-error', 'terminated', 'bad-request', 'internal', 'opencv', 'crashed', 'fatal', 'restarted'].includes(err.code)) {
        if (!silent) sourceError.append(strip('fail', t('process.error')));
      } else fail('read');
      return false;
    }
  }

  async function useSample(sample) {
    const pick = ++state.pickId;
    clear(sourceError);
    readingStatus.textContent = t('step5.reading');
    if (!state.image) emptyMsg.hidden = true;
    try {
      const response = await fetch(new URL(`../../samples/${sample.file}`, import.meta.url));
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const blob = await response.blob();
      if (pick !== state.pickId) return null;                          // D-1: a restore or newer choice began while fetching
      const file = new File([blob], sample.file, { type: 'image/png' });
      return await loadPicture(file, { name: '', imageName: sample.file, source: sample.file });
    } catch (err) {
      console.error('[step5] sample failed', err);
      readingStatus.textContent = '';
      if (!state.image) emptyMsg.hidden = false;
      uploadError('read');
      return false;
    }
  }

  uploadBtn.addEventListener('click', () => fileInput.click());
  fileInput.addEventListener('change', async () => {
    const file = fileInput.files && fileInput.files[0];
    fileInput.value = '';                                             // choosing the same file again still fires change
    if (!file) return;
    state.pickId += 1;
    await loadPicture(file, { name: '', imageName: file.name, source: 'upload' });
  });
  sampleBtns.forEach((btn, i) => btn.addEventListener('click', () => useSample(SAMPLES[i])));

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
    resetBtn.hidden = !(state.listState === 'ready' && state.items.length > 0);
    listSummary.textContent = state.listState === 'ready' ? t('list.summary', { n: state.items.length }) : t('list.title');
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
      clear(listBanner);
    } catch (err) {
      console.error('[step5] list failed', err);
      state.listState = err && err.code === 'unavailable' ? 'unavailable' : 'error';
    }
    renderList();
  }

  function startStorage() {
    if (state.storageStarted) return;
    state.storageStarted = true;
    openExperimentsDb({ onBlocked: () => showBanner('blocked'), onVersionChange: () => { showBanner('version'); refreshList(); } }).catch(() => {});
    refreshList();
  }

  // ---- Save (only on an explicit click)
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

  // ---- Restore: recompute from the saved image + thresholds
  async function doRestore(item) {
    const pick = ++state.pickId;
    clear(saveError); clear(listBanner);
    try {
      const record = await getExperiment(item.id);
      if (!record) throw new Error('missing record');
      if (pick !== state.pickId) return;                              // a newer choice began while reading
      const ok = await loadPicture(record.image, { name: record.name, imageName: record.imageName, rule: record.thresholds, source: 'restore', silent: true });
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

  // ---- Reset app data (never touches the picture on screen)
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
    n: 5, section, heading,
    onEnter() { startStorage(); this.autoLoad(); },
    refresh() { if (state.image) { clear(processError); requestThreshold(); } },   // also redraws after an automatic recovery
    isDone: () => state.done,
    /** First entry: show a working example at once, unless a picture (or a restored experiment) is already on its way. */
    autoLoad() {
      if (state.autoLoaded || state.image || state.loadToken > 0) return;
      state.autoLoaded = true;
      useSample(SAMPLES[0]);
    },
  };
}
