// C-checks: WCAG 2.x contrast of docs/design/tokens.css for EVERY pair in docs/design/visual-system.md section 11.
// Same formula and compositing as knowledge/ui-designer-apple-liquid-glass/examples/02-contrast-check.py (not edited).
// Glass pairs use the worst backdrop: the tint composited over pure white and over pure black.
// A pair FAILS only when it is below its threshold (4.5 text, 3 UI/graphics). Sable's hand value is shown for comparison;
// a separate test (C-hand) lists pairs whose measured value differs from the hand value by more than 0.1.
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { REPO_ROOT } from './lib.mjs';

const CSS = fs.readFileSync(path.join(REPO_ROOT, 'docs/design/tokens.css'), 'utf8');

function parseTokens(block) {
  const toks = {};
  for (const [, name, raw] of block.matchAll(/--([\w-]+):\s*([^;]+);/g)) {
    const v = raw.trim(); let m;
    if ((m = v.match(/^#([0-9a-fA-F]{6})$/))) toks[name] = [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16)).concat(1);
    else if ((m = v.match(/^rgb\((\d+) (\d+) (\d+) \/ ([\d.]+)\)$/))) toks[name] = [+m[1], +m[2], +m[3], +m[4]];
  }
  return toks;
}
const DARK_MQ = '@media (prefers-color-scheme: dark)';
const iDark = CSS.indexOf(DARK_MQ);
const lightCss = CSS.slice(0, iDark);
const darkCss = CSS.slice(iDark + DARK_MQ.length).split('.glass')[0];
// prefers-contrast: more overrides (light block, then the dark-only block)
const moreLight = parseTokens((CSS.match(/@media \(prefers-contrast: more\) \{([^}]*)\}/) ?? [, ''])[1]);
const moreDark = parseTokens((CSS.match(/@media \(prefers-contrast: more\) and \(prefers-color-scheme: dark\) \{([^}]*)\}/) ?? [, ''])[1]);
const T = { light: parseTokens(lightCss) };
T.dark = { ...T.light, ...parseTokens(darkCss) };
// Tokens defined as a bare var() reference (for example --meter-fill: var(--text-secondary)) resolve per theme, after the merge.
const ALIASES = {};
for (const [, name, ref] of CSS.matchAll(/--([\w-]+):\s*var\(--([\w-]+)\)\s*;/g)) ALIASES[name] = ref;
for (const th of ['light', 'dark']) for (const [name, ref] of Object.entries(ALIASES)) if (T[th][ref]) T[th][name] = T[th][ref];

const lin = (v) => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
const lum = ([r, g, b]) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
const ratio = (a, b) => { const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x); return (hi + 0.05) / (lo + 0.05); };
const over = (top, bottom) => top.slice(0, 3).map((t, i) => Math.round(t * top[3] + bottom[i] * (1 - top[3])));
const WHITE = [255, 255, 255, 1], BLACK = [0, 0, 0, 1];
const worstGlass = (t, fg) => Math.min(...[WHITE, BLACK].map((bg) => ratio(t[fg], over(t['glass-tint'], bg))));

// Each pair: [label, threshold, measure(theme tokens) -> ratio, handLight, handDark]
const P = [];
// opts.lightBelow: section 11.2 documents this light pair as BELOW 3:1 on purpose (bordered items sit on surface-content only).
// It is asserted as 'still below 3' so the documented rule stays visible; it is reported as a known exception, not a pass.
const add = (label, need, fn, hl, hd, opts = {}) => P.push({ label, need, fn, hl, hd, ...opts });
const flat = (a, b) => (t) => ratio(t[a], t[b]);
const glass = (fg) => (t) => worstGlass(t, fg);
// section 11.1 text (4.5)
add('text-primary on surface-content', 4.5, flat('text-primary', 'surface-content'), 16.83, 15.63);
add('text-secondary on surface-content', 4.5, flat('text-secondary', 'surface-content'), 7.54, 7.69);
add('accent on surface-content', 4.5, flat('accent', 'surface-content'), 5.57, 6.48);
add('text-primary on surface-page', 4.5, flat('text-primary', 'surface-page'), 15.08, 19.3);
add('text-secondary on surface-page', 4.5, flat('text-secondary', 'surface-page'), 6.75, 9.49);
add('accent on surface-page', 4.5, flat('accent', 'surface-page'), 4.99, 8.0);
add('text-primary on glass (worst backdrop)', 4.5, glass('text-primary'), 11.92, 9.80);
add('text-secondary on glass (worst backdrop)', 4.5, glass('text-secondary'), 5.34, 4.83);
add('text-primary on glass-fallback', 4.5, flat('text-primary', 'glass-fallback'), 16.01, 12.80);
add('text-secondary on glass-fallback', 4.5, flat('text-secondary', 'glass-fallback'), 7.17, 6.30);
add('on-accent on accent (primary button)', 4.5, flat('on-accent', 'accent'), 5.57, 8.0);
add('on-accent on accent-hover', 4.5, flat('on-accent', 'accent-hover'), 6.94, 10.1);
add('on-fail on fail (destructive button)', 4.5, flat('on-fail', 'fail'), 6.54, 9.2);
add('on-fail on fail-hover', 4.5, flat('on-fail', 'fail-hover'), 9.11, 11.1);
add('accent-hover on surface-content (link hover)', 4.5, flat('accent-hover', 'surface-content'), 6.94, 8.2);
add('fail on surface-content', 4.5, flat('fail', 'surface-content'), 6.54, 7.45);
add('fail on surface-page', 4.5, flat('fail', 'surface-page'), 5.86, 9.2);
add('success on surface-content', 4.5, flat('success', 'surface-content'), 6.55, 9.05);
add('success on surface-page', 4.5, flat('success', 'surface-page'), 5.87, 11.2);
add('warning on surface-content', 4.5, flat('warning', 'surface-content'), 5.93, 12.05);
add('warning on surface-page', 4.5, flat('warning', 'surface-page'), 5.31, 14.9);
add('text-secondary on disabled-bg', 4.5, flat('text-secondary', 'disabled-bg'), 6.00, 6.30);
add('surface-content on text-primary (current step number, inverse)', 4.5, flat('surface-content', 'text-primary'), 16.83, 15.63);
add('text-primary on surface-page (letter chip)', 4.5, flat('text-primary', 'surface-page'), 15.08, 19.3);
// section 11.2 non-text (3)
add('swatch-border vs surface-content', 3, flat('swatch-border', 'surface-content'), 3.26, 5.22);
add('swatch-border vs surface-page', 3, flat('swatch-border', 'surface-page'), 2.92, 6.44, { lightBelow: true });
add('swatch-border vs mask-white tile', 3, flat('swatch-border', 'mask-white'), 3.26, 3.26);
add('swatch-border vs mask-black tile', 3, flat('swatch-border', 'mask-black'), 6.44, 6.44);
add('meter-fill vs surface-content', 3, flat('meter-fill', 'surface-content'), 7.54, 7.69);
add('meter-fill bar fill vs track over surface-content', 3, (t) => ratio(t['meter-fill'], over(t.track, t['surface-content'])), 5.56, 4.82);
add('text-primary slider thumb border vs surface-content', 3, flat('text-primary', 'surface-content'), 16.83, 15.63);
add('focus ring (accent) vs surface-content', 3, flat('accent', 'surface-content'), 5.57, 6.48);
add('focus ring (accent) vs surface-page', 3, flat('accent', 'surface-page'), 4.99, 8.0);
add('focus ring (accent) vs glass (worst backdrop)', 3, glass('accent'), 3.95, 4.07);
add('accent border (secondary button) vs surface-content', 3, flat('accent', 'surface-content'), 5.57, 6.48);
add('success icon vs glass (worst backdrop)', 3, glass('success'), 4.64, 5.68);
add('fail icon vs glass (worst backdrop)', 3, glass('fail'), 4.63, 4.68);
add('warning icon vs glass (worst backdrop)', 3, glass('warning'), 4.20, 7.56);
add('success icon/border vs surface-content', 3, flat('success', 'surface-content'), 6.55, 9.05);
add('fail icon/border vs surface-content', 3, flat('fail', 'surface-content'), 6.54, 7.45);
add('warning icon/border vs surface-content', 3, flat('warning', 'surface-content'), 5.93, 12.05);
add('locked step border/icon (text-secondary) vs glass (worst backdrop)', 3, glass('text-secondary'), 5.34, 4.83);
// section 16.16 (Version 2 learning blocks). Hand values are Sable's, +-0.1. Only the pairs Sable lists are asserted.
const LB = ['objective', 'try', 'check', 'discovery'];
const LB_HAND = { // [light, dark] per accent on its own tint
  objective: [8.01, 8.26], try: [6.61, 8.39], check: [7.23, 7.86], discovery: [7.07, 9.28] };
const LB_CHIP = { objective: [9.08, 9.47], try: [7.42, 9.29], check: [8.25, 8.42], discovery: [7.65, 10.7] };
const LB_PRIMARY = { objective: [14.85, 13.6], try: [14.99, 14.1], check: [14.74, 14.6], discovery: [15.55, 13.5] };
const LB_SECONDARY = { objective: [6.65, 6.72], try: [6.72, 6.95], check: [6.60, 7.18], discovery: [6.96, 6.66] };
const LB_PAGE = { objective: [8.13, 11.7], try: [6.65, 11.5], check: [7.40, 10.4], discovery: [6.86, 13.2] };
for (const n of LB) {
  add(`V2 --lb-${n} on --lb-${n}-bg (block label text)`, 4.5, flat(`lb-${n}`, `lb-${n}-bg`), ...LB_HAND[n]);
  add(`V2 --lb-${n} on surface-content (chip, badge, option tag)`, 4.5, flat(`lb-${n}`, 'surface-content'), ...LB_CHIP[n]);
  add(`V2 text-primary on --lb-${n}-bg`, 4.5, flat('text-primary', `lb-${n}-bg`), ...LB_PRIMARY[n]);
  add(`V2 text-secondary on --lb-${n}-bg`, 4.5, flat('text-secondary', `lb-${n}-bg`), ...LB_SECONDARY[n]);
  add(`V2 --lb-${n} edge/icon vs surface-page (non-text)`, 3, flat(`lb-${n}`, 'surface-page'), ...LB_PAGE[n]);
}
add('V2 success on feedback-correct-bg', 4.5, flat('success', 'feedback-correct-bg'), 5.90, 8.4);
add('V2 text-primary on feedback-correct-bg', 4.5, flat('text-primary', 'feedback-correct-bg'), 15.2, 14.6);
add('V2 text-secondary on feedback-correct-bg', 4.5, flat('text-secondary', 'feedback-correct-bg'), 6.79, 7.17);
add('V2 change chip: surface-content on text-primary (existing pair)', 4.5, flat('surface-content', 'text-primary'), 16.83, 15.63);
// section 11.3 increased contrast override
add('prefers-contrast:more swatch-border override vs surface-content', 3,
  (t) => ratio((t === T.light ? moreLight : moreDark)['swatch-border'], t['surface-content']), 5.23, 7.69);
// section 11 rule: accent text on glass must be below 4.5 (documented reason it is banned)
const RULE = { label: 'rule: accent text on glass worst backdrop is < 4.5 (so it stays banned)', hl: 3.95, hd: 4.07 };

const rows = [];
const fmt = (n) => n.toFixed(2);
describe('design tokens contrast (visual-system.md section 11)', () => {
  test('C0 formula sanity and parser reads both themes', () => {
    assert.ok(Math.abs(ratio([0, 0, 0], [255, 255, 255]) - 21) < 1e-9);
    assert.ok(Math.abs(ratio([0x76, 0x76, 0x76], [255, 255, 255]) - 4.54) < 0.01);
    assert.notDeepEqual(T.dark['text-primary'], T.light['text-primary']);
    for (const n of ['text-primary', 'surface-content', 'glass-tint', 'track', 'disabled-bg', 'fail-hover', 'warning', 'mask-white', 'meter-fill']) {
      assert.ok(T.light[n] && T.dark[n], `token --${n} missing`);
    }
    assert.deepEqual(T.light['meter-fill'], T.light['text-secondary'], 'meter-fill must resolve to text-secondary (light)');
    assert.deepEqual(T.dark['meter-fill'], T.dark['text-secondary'], 'meter-fill must resolve to text-secondary (dark)');
    assert.equal(ALIASES['meter-fill'], 'text-secondary');
    for (const n of ['lb-objective', 'lb-objective-bg', 'lb-try', 'lb-try-bg', 'lb-check', 'lb-check-bg', 'lb-discovery', 'lb-discovery-bg', 'feedback-correct-bg']) {
      assert.ok(T.light[n] && T.dark[n], `V2 token --${n} missing in a theme`);
      assert.notDeepEqual(T.light[n], T.dark[n], `--${n} must differ between light and dark`);
    }
    assert.deepEqual(T.light['lb-understand'], T.light['text-secondary'], '--lb-understand resolves to text-secondary (light)');
    assert.deepEqual(T.dark['lb-understand-bg'], T.dark['surface-content'], '--lb-understand-bg resolves to surface-content (dark)');
    assert.ok(moreLight['swatch-border'] && moreDark['swatch-border'], 'prefers-contrast overrides not parsed');
  });
  for (const theme of ['light', 'dark']) {
    for (const p of P) {
      const hand = theme === 'light' ? p.hl : p.hd;
      const known = p.lightBelow && theme === 'light';
      test(known ? `C ${theme}: KNOWN EXCEPTION ${p.label} is < ${p.need}:1 as documented (use only on surface-content)` : `C ${theme}: ${p.label} >= ${p.need}:1`, () => {
        const r = p.fn(T[theme]);
        rows.push({ theme, label: p.label, need: known ? `<${p.need} (documented)` : p.need, r, hand });
        if (known) { assert.ok(r < p.need, `documented exception now passes (${fmt(r)}:1); update visual-system.md 11.2`); return; }
        assert.ok(r >= p.need, `${fmt(r)}:1 is below ${p.need}:1 (Sable hand value ${hand}); measured ${fmt(r)}`);
      });
    }
    test(`C ${theme}: ${RULE.label}`, () => {
      const r = worstGlass(T[theme], 'accent');
      rows.push({ theme, label: 'accent text on glass (ban rule)', need: '<4.5', r, hand: theme === 'light' ? RULE.hl : RULE.hd });
      assert.ok(r < 4.5, `accent on glass is ${fmt(r)}:1, now passes 4.5; the ban in section 11 is stale`);
    });
  }
  test('C-hand measured value is within 0.1 of Sable hand value for every pair', () => {
    const off = rows.filter((x) => Math.abs(x.r - x.hand) > 0.1);
    console.log('TABLE theme | pair | need | measured | hand | delta');
    for (const x of rows) console.log(`TABLE ${x.theme} | ${x.label} | ${x.need} | ${fmt(x.r)} | ${x.hand} | ${(x.r - x.hand).toFixed(2)}`);
    assert.equal(off.length, 0, `${off.length} pair(s) differ by more than 0.1: ` +
      off.map((x) => `${x.theme} ${x.label}: measured ${fmt(x.r)} vs hand ${x.hand}`).join('; '));
  });
});
