// Regenerates site/js/steps/copy.js from docs/design/copy.md (key rows only).
// Usage: node tools/sync-copy.mjs   (run from anywhere; paths are relative to this file)
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('..', import.meta.url)).replace(/\/$/, '');
const md = fs.readFileSync(`${root}/docs/design/copy.md`, 'utf8');
const entries = {};
for (const line of md.split('\n')) {
  const m = line.match(/^\| `([A-Za-z0-9_.]+)` \| (.*) \|\s*$/);
  if (m) entries[m[1]] = m[2].replace(/\\\|/g, '|');
}
const body = Object.entries(entries).map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)},`).join('\n');
const out = `// All user-facing strings, copied verbatim from docs/design/copy.md (key = copy.md key).
// GENERATED from copy.md: edit the copy there, then regenerate. Do not invent text here.
// Placeholders look like {name}. Use t('key', { name: value }).

const STRINGS = {
${body}
};

/** Look up a string and fill {placeholders}. Unknown keys return the key (so a typo is visible). */
export function t(key, vars = {}) {
  const raw = STRINGS[key];
  if (raw === undefined) { console.warn(\`[copy] missing key: \${key}\`); return key; }
  return raw.replace(/\\{(\\w+)\\}/g, (m, name) => (name in vars ? String(vars[name]) : m));
}
export const hasCopy = (key) => key in STRINGS;

/** Number with thousands separators from the browser locale: 1,920,000. */
export const formatInt = (n) => Number(n).toLocaleString();
/** Percent with one decimal: "23.4". Copy keys add the " %" after a space. */
export const formatPct1 = (p) => Number(p).toLocaleString(undefined, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
/** Hue degrees = H x 2 (exact). */
export const degrees = (h) => h * 2;
/** S or V as a whole percent: round(value / 255 x 100). */
export const percent255 = (v) => Math.round((v / 255) * 100);
`;
fs.writeFileSync(`${root}/site/js/steps/copy.js`, out);
console.log(Object.keys(entries).length, 'keys');
