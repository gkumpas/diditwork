// Regenerates docs/spanish-review.md from src/i18n/en.json and es.json.
// Run: node tools/spanish_review.mjs
import { readFileSync, writeFileSync } from 'node:fs';

const root = new URL('..', import.meta.url);
const en = JSON.parse(readFileSync(new URL('src/i18n/en.json', root), 'utf8'));
const es = JSON.parse(readFileSync(new URL('src/i18n/es.json', root), 'utf8'));
const cell = (s) => String(s ?? '').replace(/\|/g, '\\|').replace(/\n/g, ' ');

const rows = Object.keys(en)
  .filter((k) => k !== '_status')
  .map((k) => `| ${cell(en[k])} | ${cell(es[k])} | \`${k}\` |`);

const out = `# Spanish review sheet

Status: ${es._status}. Any Spanish added or changed after that date needs a fresh check before it ships.

Generated from \`src/i18n/en.json\` and \`src/i18n/es.json\` by \`node tools/spanish_review.mjs\`. Do not edit by hand.

| English | Spanish | Key |
| --- | --- | --- |
${rows.join('\n')}
`;
writeFileSync(new URL('docs/spanish-review.md', root), out);
console.log(`${rows.length} rows written`);
