import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

describe('smoke', () => {
  it('index.html is locked down', () => {
    const html = readFileSync('index.html', 'utf8');
    expect(html).toContain("connect-src 'self'");
    expect(html).toContain("form-action 'none'");
    expect(html).toContain("base-uri 'self'");
    expect(html).not.toMatch(/https?:\/\//);
  });
});
