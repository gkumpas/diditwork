import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

describe('smoke', () => {
  it('adds', () => {
    expect(1 + 1).toBe(2);
  });
  it('index.html is locked down', () => {
    const html = readFileSync('index.html', 'utf8');
    expect(html).toContain("connect-src 'self'");
    expect(html).not.toMatch(/https?:\/\//);
  });
});
