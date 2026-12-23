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
  // PapaParse can download a remote CSV by URL; the app only parses local File objects.
  ['XMLHttpRequest', /assets\/index-[^/]*\.js$/, 'PapaParse remote download path, never called'],
];

const FORBIDDEN = ['fetch(', 'XMLHttpRequest', 'sendBeacon', 'WebSocket'];

/**
 * Vite's modulepreload polyfill, minified: `fetch(link.href, options)` with one-letter names.
 * It fetches same-origin chunk links; the CSP (connect-src 'self') also blocks others.
 */
const PRELOAD_FETCH = /function \w\(\w\)\{if\(\w\.ep\)return;\w\.ep=!0;const \w=\w\(\w\);fetch\(\w\.href,\w\)\}/g;
const MAIN_BUNDLE = /^assets\/index-[^/]*\.js$/;
/**
 * The one deliberate request: "Was this useful?" posts the choice to the site's own address
 * ("/", where Netlify Forms stores it). Allowed once, and only in this exact same-origin form.
 */
const FEEDBACK_POST = /fetch\("\/",\{method:"POST",headers:\{"Content-Type":"application\/x-www-form-urlencoded"\}/g;

/**
 * Network-call hits in one built file. In the main bundle, exactly one fetch( is allowed and only
 * inside Vite's preload helper; any other fetch( (a second helper copy or app code) is a hit.
 */
export function networkHits(rel: string, body: string): string[] {
  const hits: string[] = [];
  let scan = body;
  if (MAIN_BUNDLE.test(rel)) {
    const helpers = body.match(PRELOAD_FETCH) ?? [];
    if (helpers.length !== 1) hits.push(`${rel}: expected 1 Vite preload fetch, found ${helpers.length}`);
    scan = body.replace(PRELOAD_FETCH, '');
    const posts = scan.match(FEEDBACK_POST) ?? [];
    if (posts.length > 1) hits.push(`${rel}: expected at most 1 feedback post, found ${posts.length}`);
    scan = scan.replace(FEEDBACK_POST, '');
  }
  for (const pat of FORBIDDEN) {
    if (!scan.includes(pat)) continue;
    const ok = ALLOWED_NETWORK.some(([p, re]) => p === pat && re.test(rel));
    if (!ok) hits.push(`${rel}: ${pat}`);
  }
  return hits;
}

describe('networkHits', () => {
  const helper = 'function t(n){if(n.ep)return;n.ep=!0;const s=r(n);fetch(n.href,s)}';
  it('passes the main bundle when its only fetch( is the Vite preload helper', () => {
    expect(networkHits('assets/index-abc.js', `x;${helper};y`)).toEqual([]);
  });
  it('fails a main bundle with an app-code fetch( next to the helper', () => {
    expect(networkHits('assets/index-abc.js', `${helper};fetch("/api")`)).toEqual(['assets/index-abc.js: fetch(']);
  });
  it('fails a main bundle whose helper is missing or doubled', () => {
    expect(networkHits('assets/index-abc.js', 'fetch(u)')).toHaveLength(2);
    expect(networkHits('assets/index-abc.js', `${helper};${helper}`)).toHaveLength(1);
  });
  it('allows the one same-site feedback post, and no other address', () => {
    const post = 'fetch("/",{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"}';
    expect(networkHits('assets/index-abc.js', `${helper};${post},body:b})`)).toEqual([]);
    const elsewhere = 'fetch("https://example.com/",{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"}';
    expect(networkHits('assets/index-abc.js', `${helper};${elsewhere}`)).toEqual(['assets/index-abc.js: fetch(']);
  });
  it('fails a fetch( in any other file outside the allow-list', () => {
    expect(networkHits('assets/analysis.worker-x.js', 'fetch(u)')).toEqual(['assets/analysis.worker-x.js: fetch(']);
  });
});

describe.skipIf(!existsSync(dist))('build output', () => {
  const files = existsSync(dist) ? walk(dist) : [];
  const text = files
    .filter((f) => /\.(html|js|css|svg|webmanifest|json)$/.test(f))
    .map((f) => ({ rel: relative(dist, f), body: readFileSync(f, 'utf8') }));

  it('keeps the Content-Security-Policy meta tag in index.html', () => {
    const html = readFileSync(join(dist, 'index.html'), 'utf8');
    expect(html).toContain('http-equiv="Content-Security-Policy"');
    expect(html).toContain("connect-src 'self'");
    expect(html).toContain("form-action 'none'");
    expect(html).toContain("base-uri 'self'");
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
    expect(text.flatMap(({ rel, body }) => networkHits(rel, body))).toEqual([]);
  });
});
