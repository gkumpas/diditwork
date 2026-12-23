// Runs against the output of `npm run build`. Skipped when dist/ is missing.
import { describe, it, expect } from 'vitest';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const dist = join(__dirname, '..', 'dist');

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

// Exact strings that look like URLs but are never requested.
const ALLOWED_HTTPS = [
  // Workbox console warning text (a link in a message, never fetched).
  'https://bit.ly/wb-precache',
];

// Code paths that exist in bundled libraries but are not reachable from this app.
// Each entry: [pattern, test for the file path, reason].
const ALLOWED_NETWORK: Array<[string, RegExp, string]> = [
  // Service worker: Workbox serves precached same-origin files and refreshes them from our own origin.
  ['fetch(', /workbox-[^/]*\.js$/, 'Workbox precache fetches same-origin assets'],
  // Vite modulepreload helper fetches same-origin chunk links; the CSP (connect-src self) also blocks others.
  ['fetch(', /assets\/index-[^/]*\.js$/, 'Vite modulepreload helper, same-origin chunks'],
  // PapaParse can download a remote CSV by URL; the app only parses local File objects.
  ['XMLHttpRequest', /assets\/index-[^/]*\.js$/, 'PapaParse remote download path, never called'],
];

const FORBIDDEN = ['fetch(', 'XMLHttpRequest', 'sendBeacon', 'WebSocket'];

describe.skipIf(!existsSync(dist))('build output', () => {
  const files = existsSync(dist) ? walk(dist) : [];
  const text = files
    .filter((f) => /\.(html|js|css|svg|webmanifest|json)$/.test(f))
    .map((f) => ({ rel: relative(dist, f), body: readFileSync(f, 'utf8') }));

  it('keeps the Content-Security-Policy meta tag in index.html', () => {
    const html = readFileSync(join(dist, 'index.html'), 'utf8');
    expect(html).toContain('http-equiv="Content-Security-Policy"');
    expect(html).toContain("connect-src 'self'");
  });

  it('writes a service worker and a manifest', () => {
    expect(existsSync(join(dist, 'sw.js'))).toBe(true);
    expect(existsSync(join(dist, 'manifest.webmanifest'))).toBe(true);
  });

  it('contains no https:// URL outside the allow-list', () => {
    const hits: string[] = [];
    for (const { rel, body } of text) {
      for (const m of body.matchAll(/https:\/\/[^\s"'`)<>]*/g)) {
        if (!ALLOWED_HTTPS.some((a) => m[0].startsWith(a))) hits.push(`${rel}: ${m[0]}`);
      }
    }
    expect(hits).toEqual([]);
  });

  it('contains no network calls outside the allow-list', () => {
    const hits: string[] = [];
    for (const { rel, body } of text) {
      for (const pat of FORBIDDEN) {
        if (!body.includes(pat)) continue;
        const ok = ALLOWED_NETWORK.some(([p, re]) => p === pat && re.test(rel));
        if (!ok) hits.push(`${rel}: ${pat}`);
      }
    }
    expect(hits).toEqual([]);
  });
});
