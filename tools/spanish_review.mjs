// Regenerates docs/spanish-review.md from src/i18n/en.json and es.json.
// docs/spanish-reviewed.json holds the Spanish exactly as the fluent speaker checked it on 2026-12-23;
// each row says whether its Spanish is that text (yes), reworded since (changed) or added since (new).
// Run: node tools/spanish_review.mjs
import { readFileSync, writeFileSync } from 'node:fs';

const root = new URL('..', import.meta.url);
const read = (p) => JSON.parse(readFileSync(new URL(p, root), 'utf8'));
const en = read('src/i18n/en.json');
const es = read('src/i18n/es.json');
const reviewed = read('docs/spanish-reviewed.json');
const cell = (s) => String(s ?? '').replace(/\|/g, '\\|').replace(/\n/g, ' ');
const state = (k) => (!(k in reviewed) ? 'new' : reviewed[k] === es[k] ? 'yes' : 'changed');

const keys = Object.keys(en).filter((k) => k !== '_status');
const rows = keys.map((k) => `| ${state(k)} | ${cell(en[k])} | ${cell(es[k])} | \`${k}\` |`);
const count = (s) => keys.filter((k) => state(k) === s).length;

const out = `# Spanish review sheet

Status: ${es._status}. ${count('new')} lines were added and ${count('changed')} reworded since then; they are marked new or changed below and need a fresh check before they ship.

Generated from \`src/i18n/en.json\`, \`src/i18n/es.json\` and \`docs/spanish-reviewed.json\` by \`node tools/spanish_review.mjs\`. Do not edit by hand.

| Reviewed | English | Spanish | Key |
| --- | --- | --- | --- |
${rows.join('\n')}
`;
writeFileSync(new URL('docs/spanish-review.md', root), out);
console.log(`${rows.length} rows written: ${count('yes')} reviewed, ${count('changed')} changed, ${count('new')} new`);
