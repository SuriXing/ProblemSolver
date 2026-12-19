import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

// The root dispatches by fragment before loading the Classic main.tsx.
// The old CRA entry (src/index.tsx) used to own reset.css,
// global.css, and the body.loaded listener — if a future refactor drops them,
// production ships with body opacity 0 (global.css sets body { opacity: 0 } and
// only body.loaded restores it). This deliberately freezes that contract so a
// dead-entry regression turns red instead of silently shipping a blank site.
describe('app entry smoke', () => {
  const entry = readFileSync(resolve(__dirname, '../main.tsx'), 'utf8');
  const html = readFileSync(resolve(__dirname, '../../index.html'), 'utf8');

  const dispatch = readFileSync(resolve(__dirname, '../entry.ts'), 'utf8');

  it('boots the dispatcher and only then imports Classic for slash-prefixed hashes', () => {
    expect(html).toContain('./src/entry.ts');
    expect(html).not.toContain('./src/main.tsx');
    expect(dispatch).toContain("import('./main')");
    expect(dispatch).toContain('location.replace');
    expect(dispatch).not.toContain("import('./index')");
    expect(html).not.toContain('./src/index.tsx');
  });

  it('main.tsx still imports reset, global, and the app css', () => {
    expect(entry).toContain("import './styles/reset.css'");
    expect(entry).toContain("import './index.css'");
    expect(entry).toContain("import './assets/css/global.css'");
    expect(entry).toContain("import './assets/css/index.css'");
  });

  it('still adds the body.loaded class so the entrance transition fires', () => {
    expect(entry).toMatch(/classList\.add\('loaded'\)/);
    expect(entry).toMatch(/DOMContentLoaded/);
    expect(entry).toContain("document.readyState === 'loading'");
  });
});