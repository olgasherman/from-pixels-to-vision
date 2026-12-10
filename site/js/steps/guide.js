// The shared learning pattern (ux-flow section 5, visual-system section 16): Goal, Understand, Try it yourself (experiment list with
// start / fixed / change chips and numbered steps), Check your understanding (prediction choices with feedback and retry),
// Discovery, the Guided / Free switch, the experiment bar (Reset this experiment) and the unlock line.
// Every string comes from copy.js. Nothing here stores anything: mode, answers and progress live in memory only.
// A step module builds its lab, passes the hooks in `cfg`, and reports student results through the returned api.
import { t, hasCopy } from './copy.js';
import { h, icon, lessonIcon, clear } from './ui.js';

let uid = 0;

/**
 * @param {object} ctx  app context ({ announce, markDone })
 * @param {object} cfg
 * @param {number} cfg.n                 stage number 1-5
 * @param {number} cfg.total             number of experiments (keys step{n}.e{i}.*)
 * @param {string} [cfg.lead]            copy key for the line under the heading (default step{n}.lead; stage 4 uses its purpose line)
 * @param {boolean} [cfg.fixedHint]      show the "Fixed controls stay put" hint and its link in the experiment bar (default true)
 * @param {string[]} cfg.understand      copy keys, one paragraph each. Only the first is shown until More, at every width
 * @param {Array<{key:string, correct:string, exp:number|null, after?:boolean, vars?:object, onAnswer?:(letter,correct)=>void}>} [cfg.checks]
 *        exp = the experiment the question belongs to. It sits INSIDE that experiment's detail, before the numbered steps (predict first),
 *        or after them when `after` is true. exp null = a stage-level question above the experiment list.
 * @param {string[]} [cfg.freeChecks]    check keys that stay visible in Free exploration
 * @param {object} [cfg.vars]            placeholders for experiment strings (stage 5)
 * @param {boolean[]} [cfg.announceChange]  per experiment: false when the "change" text is not a control name
 * @param {(i:number, why:string)=>void} cfg.applyExperiment  put the lab at experiment i's starting values and lock the fixed controls
 * @param {()=>void} cfg.applyFree       enable every control (no tags)
 * @param {()=>void} cfg.freeReset       Free exploration: back to the stage defaults
 * @param {(i:number)=>boolean} [cfg.valuesHold]  true when the fixed controls still hold experiment i's starting values
 * @param {(mode:string)=>boolean|void} [cfg.onMode]  return true to take over entering Guided (stage 5)
 * @param {(api)=>Array<{text:string,button?:{label:string,onClick:()=>void}}>} [cfg.after]  extra notes under the Discovery block
 * @param {boolean} [cfg.noUnlock]       stage 5: nothing to unlock
 */
export function createStage(ctx, cfg) {
  const { n, total } = cfg;
  const id = `g${n}`;
  const vars = cfg.vars || {};
  const state = {
    mode: 'guided',
    active: 0,
    expanded: true,
    done: Array.from({ length: total }, () => false),
    revealed: Array.from({ length: total }, () => 0),
    picked: {},
    answeredAny: false,
    unlockedAny: false,
    started: false,
  };
  const k = (i, part) => `step${n}.e${i + 1}.${part}`;
  const tv = (key, extra) => t(key, { ...vars, ...(extra || {}) });
  const parts = (i) => (hasCopy(k(i, 'discovery.1')) ? [k(i, 'discovery.1'), k(i, 'discovery.2')] : [k(i, 'discovery')]);

  // ------------------------------------------------------------------ section skeleton
  const heading = h('h2', { id: `step${n}-heading`, class: 'step-heading', tabindex: '-1' }, t(`step${n}.heading`));
  const lead = h('p', { class: 'lead' }, t(cfg.lead || `step${n}.lead`));
  const headExtras = h('div', { class: 'stage-links' });
  const guideInner = h('div', { class: 'guide-inner' });
  const unlockLine = h('p', { class: 'unlock-line' });      // pinned at the top of the guide column (it stays in view while the column scrolls)
  const guideCol = h('div', { class: 'guide-col', id: `${id}-guide` }, unlockLine, guideInner);
  const labSlot = h('div', { class: 'lab' });
  const barTitle = h('p', { class: 'exp-bar__title' });
  const barState = h('span', { class: 'tag exp-bar__state' });
  const resetBtn = h('button', { type: 'button', class: 'btn-quiet exp-bar__reset' });
  const resetHint = h('p', { class: 'exp-bar__hint' }, t('guide.exp.reset.hint'));
  const fixedLink = h('button', { type: 'button', class: 'btn-link fixed-hint__link' }, t('guide.fixed.hint.link'));
  const fixedHint = h('p', { class: 'exp-bar__hint fixed-hint' }, t('guide.fixed.hint'), ' ', fixedLink);
  const resetStatus = h('p', { class: 'exp-bar__status', role: 'status' });
  const bar = h('div', { class: 'exp-bar' },
    h('div', { class: 'exp-bar__row' }, h('div', { class: 'exp-bar__id' }, barTitle, barState), resetBtn), resetHint, cfg.fixedHint === false ? null : fixedHint, resetStatus);
  const labCol = h('div', { class: 'lab-col' }, bar, labSlot);
  const section = h('section', { id: `step-${n}`, class: 'step', 'aria-labelledby': heading.id, hidden: true },
    heading, lead, headExtras, h('div', { class: 'stage' }, guideCol, labCol));

  // ------------------------------------------------------------------ mode switch
  const modeLegend = h('span', { class: 'mode-label', id: `${id}-mode-label` }, t('guide.mode.label'));
  const modeHelp = h('p', { class: 'mode-help' });
  const radios = {};
  const segments = ['guided', 'free'].map((mode) => {
    const input = h('input', { type: 'radio', name: `${id}-mode`, id: `${id}-mode-${mode}`, value: mode, class: 'mode-radio' });
    radios[mode] = input;
    input.addEventListener('change', () => { if (input.checked) setMode(mode); });
    return h('label', { class: 'mode-seg', for: input.id }, input, icon('check'), h('span', {}, t(`guide.mode.${mode}`)));
  });
  const modeBox = h('div', { class: 'mode-box' }, modeLegend,
    h('div', { class: 'mode-switch', role: 'radiogroup', 'aria-labelledby': modeLegend.id }, ...segments), modeHelp);

  // ------------------------------------------------------------------ guide notes
  const returnNote = h('div', { class: 'guide-note', role: 'status', hidden: true });

  // ------------------------------------------------------------------ Goal and Understand
  const goalBlock = h('div', { class: 'lb lb--objective', id: `${id}-goal` },
    h('p', { class: 'lb__label' }, lessonIcon('lb-objective'), t('guide.goal.label')),
    h('div', { class: 'lb__body' },
      h('p', { class: 'goal-text' }, t(`step${n}.goal`))));

  const moreBtn = h('button', { type: 'button', class: 'btn-link understand-more', 'aria-expanded': 'false', 'aria-controls': `${id}-understand-body` }, t('guide.understand.more'));
  const understandBody = h('div', { class: 'lb__body', id: `${id}-understand-body` },
    ...cfg.understand.map((key, i) => h('p', { class: i === 0 ? '' : 'u-more' }, t(key))));
  const understandBlock = h('div', { class: 'lb lb--understand' },
    h('p', { class: 'lb__label' }, lessonIcon('lb-understand'), t('guide.understand.label')), understandBody,
    cfg.understand.length > 1 ? moreBtn : null);
  moreBtn.addEventListener('click', () => {
    const open = moreBtn.getAttribute('aria-expanded') !== 'true';
    moreBtn.setAttribute('aria-expanded', String(open));
    understandBlock.classList.toggle('is-expanded', open);
  });

  // ------------------------------------------------------------------ Try it yourself: experiment list
  const items = [];
  const list = h('ol', { class: 'exp-list', 'aria-label': t('a11y.exp.list') });
  for (let i = 0; i < total; i++) {
    const num = h('span', { class: 'exp-num', 'aria-hidden': 'true' }, String(i + 1));
    const titleEl = h('span', { class: 'exp-title' }, tv(k(i, 'title')));
    const stateEl = h('span', { class: 'exp-state' });
    const head = h('button', { type: 'button', class: 'exp-head', 'aria-expanded': 'false', 'aria-controls': `${id}-exp-${i}` }, num, titleEl, stateEl);
    const loadBtn = h('button', { type: 'button', class: 'btn btn-secondary exp-load' }, icon('arrow'), t('guide.exp.load'));
    const stepCount = (() => { let c = 0; while (hasCopy(k(i, `step.${c + 1}`))) c++; return c; })();
    const stepsEl = h('ol', { class: 'exp-steps' }, ...Array.from({ length: stepCount }, (_, s) => h('li', {}, tv(k(i, `step.${s + 1}`)))));
    const chipRow = (labelKey, iconEl, chipClass, text) => h('div', { class: 'chip-row' },
      h('dt', { class: 'chip-label' }, iconEl, t(labelKey)),
      // A value like "H 60" is a chip. A sentence (W14) is plain text under its label.
      text.length > 30 || /[.!?]/.test(text) ? h('dd', { class: 'chip-text' }, text)
        : h('dd', { class: `vchip vchip--wrap ${chipClass}` }, chipClass.includes('fixed') ? icon('lock') : null, text));
    // Predict first (ux-flow 5.1): the experiment's question sits between "Load starting values" and the numbered steps, so it is
    // read before any control is touched. A question marked `after` (stage 5 coverage) sits after the steps instead.
    const checkBefore = h('div', { class: 'slot exp-check' });
    const checkAfter = h('div', { class: 'slot exp-check' });
    const detail = h('div', { class: 'exp-detail', id: `${id}-exp-${i}` },
      h('dl', { class: 'chips' },
        chipRow('guide.exp.start', lessonIcon('lb-start'), '', tv(k(i, 'start'))),
        chipRow('guide.exp.fixed', null, 'vchip--fixed', tv(k(i, 'fixed'))),
        chipRow('guide.exp.change', lessonIcon('lb-change'), 'vchip--change', tv(k(i, 'change')))),
      loadBtn, checkBefore, stepsEl,
      hasCopy(k(i, 'hint')) ? h('p', { class: 'exp-hint' }, tv(k(i, 'hint'))) : null,
      h('p', { class: 'exp-watch' }, h('strong', {}, `${t('guide.exp.watch')}: `), tv(k(i, 'watch'))),
      checkAfter);
    const li = h('li', { class: 'exp-item', dataset: { exp: i + 1 } }, head, detail);
    head.addEventListener('click', () => {
      if (i === state.active) { state.expanded = !state.expanded; renderList(); } else loadExperiment(i, { why: 'open' });
    });
    loadBtn.addEventListener('click', () => loadExperiment(i, { why: 'load' }));
    list.append(li);
    items.push({ li, head, num, stateEl, detail, loadBtn, checkBefore, checkAfter });
  }
  const tryBlock = h('div', { class: 'lb lb--try' }, h('p', { class: 'lb__label' }, lessonIcon('lb-try'), t('guide.try.label')), list);

  function stateWord(i) {
    if (state.done[i]) return t('guide.exp.state.done');
    return i === state.active ? t('guide.exp.state.active') : t('guide.exp.state.todo');
  }
  function renderList() {
    items.forEach((it, i) => {
      const active = i === state.active;
      const open = active && state.expanded;
      const word = stateWord(i);
      it.li.dataset.state = state.done[i] ? 'done' : active ? 'active' : 'todo';
      it.li.classList.toggle('is-active', active);
      it.head.setAttribute('aria-expanded', String(open));
      it.head.setAttribute('aria-label', t('a11y.exp.toggle', { n: i + 1, title: tv(k(i, 'title')), state: word }));
      if (active) it.head.setAttribute('aria-current', 'step'); else it.head.removeAttribute('aria-current');
      it.detail.hidden = !open;
      clear(it.num); if (state.done[i]) it.num.append(icon('check')); else it.num.append(String(i + 1));
      it.stateEl.textContent = word;
    });
    const i = state.active;
    barTitle.textContent = `${total === 1 ? t('guide.exp.count.one') : t('guide.exp.count', { n: i + 1, total })}: ${tv(k(i, 'title'))}`;
    barState.textContent = stateWord(i);
    barState.classList.toggle('is-done', state.done[i]);
  }

  // ------------------------------------------------------------------ Check your understanding
  const checkDefs = (cfg.checks || []);
  const checkEls = {};
  function buildCheck(c) {
    const qId = `${id}-q-${++uid}`;
    const fbId = `${id}-fb-${uid}`;
    const letters = ['a', 'b', 'c'].filter((l) => hasCopy(`${c.key}.${l}`));
    const q = h('p', { class: 'check-q', id: qId }, t(`${c.key}.q`, { ...vars, ...(c.vars || {}) }));
    const fb = h('div', { class: 'check-fb', id: fbId, role: 'status', 'aria-live': 'polite', 'aria-atomic': 'true' });
    const buttons = {};
    const group = h('div', { class: 'choices', role: 'group', 'aria-labelledby': qId }, ...letters.map((l) => {
      const tagSlot = h('span', { class: 'choice-tag' });
      const btn = h('button', { type: 'button', class: 'choice', 'aria-pressed': 'false', 'aria-describedby': fbId, dataset: { letter: l } },
        h('span', { class: 'choice-text' }, t(`${c.key}.${l}`, { ...vars, ...(c.vars || {}) })), tagSlot);
      btn.addEventListener('click', () => pick(c, l));
      buttons[l] = { btn, tagSlot };
      return btn;
    }));
    const el = h('div', { class: 'lb lb--check', dataset: { check: c.key } },
      h('p', { class: 'lb__label' }, lessonIcon('lb-check'), t('guide.check.label')), q, group, fb);
    checkEls[c.key] = { el, fb, buttons, def: c };
    return el;
  }
  function renderCheck(key) {
    const rec = checkEls[key];
    const picked = state.picked[key];
    for (const [l, b] of Object.entries(rec.buttons)) {
      const mine = picked === l;
      b.btn.setAttribute('aria-pressed', String(mine));
      b.btn.classList.toggle('is-picked', mine);
      b.btn.classList.toggle('is-correct', mine && l === rec.def.correct);
      clear(b.tagSlot);
      if (mine) {
        const ok = l === rec.def.correct;
        b.tagSlot.append(h('span', { class: 'choice-yours' }, t('guide.check.yours')), ' ',
          h('span', { class: `choice-verdict ${ok ? 'is-ok' : 'is-retry'}` }, icon(ok ? 'check' : 'info'), (ok ? t('guide.check.correct') : t('guide.check.notquite')).replace(/\.$/, '')));
      }
    }
    clear(rec.fb);
    rec.fb.className = 'check-fb';
    if (!picked) return;
    const ok = picked === rec.def.correct;
    const text = t(`${key}.fb.${picked}`, { ...vars, ...(rec.def.vars || {}) });
    const lead = ok ? t('guide.check.correct') : t('guide.check.notquite');
    const rest = text.startsWith(lead) ? text.slice(lead.length).trim() : text;
    rec.fb.classList.add('has-answer', ok ? 'is-correct' : 'is-retry');
    rec.fb.append(
      ok ? icon('check') : lessonIcon('lb-retry'),
      h('div', { class: 'check-fb__text' },
        h('p', {}, h('strong', {}, lead), ' ', rest),
        ok ? null : h('p', { class: 'check-retry' }, t('guide.check.retry'))));
  }
  function pick(c, letter) {
    state.picked[c.key] = letter;
    renderCheck(c.key);
    const ok = letter === c.correct;
    c.onAnswer?.(letter, ok);
    if (!state.answeredAny) { state.answeredAny = true; unlock(); }
  }
  checkDefs.forEach(buildCheck);
  const stageChecksSlot = h('div', { class: 'slot' });
  const hasExpCheck = (i) => checkDefs.some((c) => c.exp === i);
  const freeChecksSlot = h('div', { class: 'slot' });
  function placeChecks() {
    for (const c of checkDefs) {
      const el = checkEls[c.key].el;
      if (state.mode === 'free') {
        if ((cfg.freeChecks || []).includes(c.key)) freeChecksSlot.append(el); else el.remove();
      } else if (c.exp === null || c.exp === undefined) stageChecksSlot.append(el);
      else if (c.exp === state.active) items[c.exp][c.after ? 'checkAfter' : 'checkBefore'].append(el);
      else el.remove();
    }
  }

  // ------------------------------------------------------------------ Discovery
  const discoveryBody = h('div', { class: 'discovery-body' });
  const discoveryBlock = h('div', { class: 'lb lb--discovery', id: `${id}-discovery` },
    h('p', { class: 'lb__label' }, lessonIcon('lb-discovery'), t('guide.discovery.label')), discoveryBody);
  function renderDiscovery() {
    const i = state.active;
    const ps = parts(i);
    const shown = state.revealed[i];
    clear(discoveryBody);
    discoveryBlock.classList.toggle('is-pending', shown === 0);
    for (let p = 0; p < shown; p++) discoveryBody.append(h('p', { class: 'discovery-text' }, tv(ps[p])));
    if (shown < ps.length) {
      const showBtn = h('button', { type: 'button', class: 'btn-link discovery-show' }, t('guide.discovery.show'));
      showBtn.addEventListener('click', () => reveal(i, ps.length));
      discoveryBody.append(h('p', { class: 'discovery-pending' }, t('guide.discovery.pending')), showBtn);
    }
  }
  function reveal(i, count) {
    const ps = parts(i);
    count = Math.min(count, ps.length);
    if (state.revealed[i] >= count) return;
    const first = state.revealed[i];
    state.revealed[i] = count;
    if (i === state.active) {
      renderDiscovery();
      ctx.announce(t('guide.discovery.revealed', { text: ps.slice(first, count).map((key) => tv(key)).join(' ') }));
    }
  }

  // ------------------------------------------------------------------ closing notes (step 4 ending, step 5 conclusion, step 3 tip)
  const afterSlot = h('div', { class: 'after-slot' });
  function renderAfter() {
    clear(afterSlot);
    if (state.mode !== 'guided' || !cfg.after) return;
    for (const item of cfg.after(api)) {
      afterSlot.append(h('div', { class: 'stage-note' }, h('p', {}, item.text),
        item.button ? (() => { const b = h('button', { type: 'button', class: 'btn btn-secondary' }, item.button.label); b.addEventListener('click', item.button.onClick); return b; })() : null));
    }
  }

  // ------------------------------------------------------------------ free banner
  const freeBlock = h('div', { class: 'free-block' },
    h('p', { class: 'free-banner' }, icon('info'), t('guide.free.banner')), freeChecksSlot);
  const guidedBlocks = h('div', { class: 'guided-blocks' }, goalBlock, understandBlock, stageChecksSlot, tryBlock, discoveryBlock, afterSlot);
  guideInner.append(modeBox, returnNote, guidedBlocks, freeBlock);

  // ------------------------------------------------------------------ announcements
  function expVars(i) {
    const values = tv(k(i, 'start'));
    const change = cfg.announceChange && cfg.announceChange[i] === false ? '' : t('guide.exp.changeOnly', { name: tv(k(i, 'change')) });
    return { n: i + 1, values, change };
  }
  function loadedText(i) { return t('guide.exp.loaded', expVars(i)).replace(/\s+$/, ''); }

  // ------------------------------------------------------------------ actions
  function loadExperiment(i, { why = 'load', announce = true } = {}) {
    state.active = i;
    state.expanded = true;
    returnNote.hidden = true;
    cfg.applyExperiment(i, why);
    renderList(); renderDiscovery(); placeChecks(); renderAfter(); renderBar();
    if (why === 'open') scrollToActive();        // opening an experiment brings it to the top of the column. Loading its values does not move the view
    if (announce) ctx.announce(loadedText(i));
  }
  function renderBar() {
    const guided = state.mode === 'guided';
    barTitle.hidden = !guided; barState.hidden = !guided; resetHint.hidden = !guided; fixedHint.hidden = !guided;
    clear(resetBtn).append(lessonIcon('lb-reset'), guided ? t('guide.exp.reset') : t('guide.free.reset'));
    resetBtn.setAttribute('aria-describedby', guided ? `${id}-reset-hint` : '');
    if (!guided) resetBtn.removeAttribute('aria-describedby');
  }
  resetHint.id = `${id}-reset-hint`;
  fixedLink.addEventListener('click', () => { setMode('free'); radios.free.focus(); });   // the button disappears with Guided: keep focus in the switch
  let statusTimer = null;
  resetBtn.addEventListener('click', () => {
    let message;
    if (state.mode === 'guided') {
      cfg.applyExperiment(state.active, 'reset');
      message = t('guide.exp.reset.done');
      ctx.announce(`${message} ${tv(k(state.active, 'start'))}.`);
    } else {
      cfg.freeReset();
      message = t('guide.free.reset.done');
      ctx.announce(message);
    }
    resetStatus.textContent = message;
    clearTimeout(statusTimer);
    statusTimer = setTimeout(() => { resetStatus.textContent = ''; }, 4000);
  });

  function setMode(mode, { announce = true } = {}) {
    if (state.mode === mode && radios[mode].checked) return;
    const was = state.mode;
    state.mode = mode;
    radios[mode].checked = true;
    guidedBlocks.hidden = mode !== 'guided';
    freeBlock.hidden = mode !== 'free';
    section.classList.toggle('is-free', mode === 'free');
    modeHelp.textContent = t(`guide.mode.${mode}.help`);
    returnNote.hidden = true;
    clear(resetStatus);
    if (mode === 'free') cfg.applyFree();
    else if (!(cfg.onMode && cfg.onMode('guided', { was }))) {
      if (cfg.valuesHold && !cfg.valuesHold(state.active)) cfg.applyExperiment(state.active, 'mode');
      else cfg.applyExperiment(state.active, 'lock');                    // only re-applies the locks, the values already hold
    }
    if (mode === 'free') cfg.onMode?.('free', { was });
    renderList(); renderDiscovery(); placeChecks(); renderAfter(); renderBar();
    renderUnlock();
    ctx.modeChanged?.(n);
    if (announce) ctx.announce(t(`guide.mode.announce.${mode}`));
  }

  // ------------------------------------------------------------------ unlock
  let nextState = { met: false, n: n + 1 };
  function renderUnlock() {
    clear(unlockLine);
    unlockLine.dataset.state = nextState.met ? 'unlocked' : 'locked';
    if (cfg.noUnlock) { unlockLine.append(icon('info'), h('span', {}, t(state.mode === 'free' ? 'unlock.last.free' : 'unlock.last'))); return; }
    // Stage 3 has one question (experiment 5), so its unlock line names only the experiments (W6).
    unlockLine.append(nextState.met ? lessonIcon('lb-unlock') : icon('lock'),
      h('span', {}, t(nextState.met ? 'unlock.met' : (n === 3 ? 'unlock.how.exp' : 'unlock.how'), { n: nextState.n })));
  }
  function unlock() { if (!cfg.noUnlock && !state.unlockedAny) { state.unlockedAny = true; ctx.markDone(n); } }

  // ------------------------------------------------------------------ the guide column scrolls on wide screens
  /** Scroll the active experiment to the top of the guide column (under the pinned unlock line). Never moves focus. */
  function scrollToActive() {
    if (state.mode !== 'guided' || section.hidden || getComputedStyle(guideCol).overflowY === 'visible') return;
    const item = items[state.active].li;
    const top = item.getBoundingClientRect().top - guideCol.getBoundingClientRect().top + guideCol.scrollTop - unlockLine.offsetHeight - 4;
    guideCol.scrollTo({ top: Math.max(0, top), behavior: 'auto' });
    updateMore();
  }
  /** `data-more` drives the bottom fade: set while there is more content below the visible part (visual-system 16.3). */
  function updateMore() {
    const more = getComputedStyle(guideCol).overflowY !== 'visible' && guideCol.scrollTop + guideCol.clientHeight < guideCol.scrollHeight - 4;
    guideCol.dataset.more = String(more);
  }
  // ------------------------------------------------------------------ watch for overflow: a scrolling guide must be keyboard reachable
  function watchScroll() {
    guideCol.addEventListener('scroll', updateMore, { passive: true });
    window.addEventListener('resize', updateMore);
    if (typeof ResizeObserver === 'undefined') return;
    const check = () => {
      updateMore();
      const scrolls = guideCol.scrollHeight > guideCol.clientHeight + 1 && getComputedStyle(guideCol).overflowY !== 'visible';
      if (scrolls) { guideCol.setAttribute('role', 'region'); guideCol.setAttribute('aria-label', t('guide.region.label')); guideCol.tabIndex = 0; }
      else { guideCol.removeAttribute('role'); guideCol.removeAttribute('aria-label'); guideCol.removeAttribute('tabindex'); }
    };
    const ro = new ResizeObserver(check);
    ro.observe(guideInner); ro.observe(guideCol);
  }

  const api = {
    section, heading, labSlot, labCol, headExtras, guideInner, returnNote,
    get mode() { return state.mode; },
    get active() { return state.active; },
    isDone: (i) => state.done[i],
    doneCount: () => state.done.filter(Boolean).length,
    picked: (key) => state.picked[key] || null,
    /** The student reached experiment i's target (guided only, fixed controls at their starting values). */
    complete(i) {
      if (state.mode !== 'guided' || i !== state.active || state.done[i]) return false;
      if (cfg.valuesHold && !cfg.valuesHold(i)) return false;
      state.done[i] = true;
      if (!hasExpCheck(i)) state.expanded = false;     // Done: fold the steps away so the Discovery is in view (S-03). A detail that holds a question stays open
      reveal(i, parts(i).length);
      renderList(); renderAfter();
      unlock();
      return true;
    },
    /** A discovery part became visible (stage 3 experiment 5, part 1). */
    revealPart(i, count) { if (state.mode === 'guided' && i === state.active) reveal(i, count); },
    loadExperiment,
    setMode,
    setUnlock(met, next) { nextState = { met, n: next }; renderUnlock(); },
    refreshAfter: renderAfter,
    showReturnNote(text) { returnNote.hidden = !text; returnNote.textContent = text || ''; },
    refreshBar: renderBar,
    expVars,
    loadedText,
  };

  // initial render (the step applies its own starting values on first entry)
  radios.guided.checked = true;
  modeHelp.textContent = t('guide.mode.guided.help');
  freeBlock.hidden = true;
  renderList(); renderDiscovery(); placeChecks(); renderBar(); renderUnlock();
  watchScroll();
  api.start = () => { if (!state.started) { state.started = true; loadExperiment(0, { why: 'open', announce: false }); } else scrollToActive(); updateMore(); };
  return api;
}
