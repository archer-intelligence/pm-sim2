import { globSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { engineViolations, isTooLong, MAX_LINES } from './source-rules';

const code = globSync('{src,tests,tools}/**/*.{ts,tsx,css,mjs}').map((path) => ({
  path: path.replaceAll('\\', '/'),
  source: readFileSync(path, 'utf8'),
}));

describe('source rules', () => {
  it('finds the source files', () => {
    expect(code.map((f) => f.path)).toContain('src/main.tsx');
  });

  it('keeps the engine pure', () => {
    const bad = code
      .filter((f) => f.path.startsWith('src/engine/'))
      .flatMap((f) => engineViolations(f.source).map((reason) => `${f.path} ${reason}`));
    expect(bad).toEqual([]);
  });

  it(`keeps every file at ${MAX_LINES} lines or fewer`, () => {
    expect(code.filter((f) => isTooLong(f.source)).map((f) => f.path)).toEqual([]);
  });

  it('never uses viewport-fit=cover', () => {
    const viewport = /<meta name="viewport" content="([^"]*)"/.exec(readFileSync('index.html', 'utf8'));
    expect(viewport?.[1]).toBeDefined();
    expect(viewport?.[1]).not.toContain('viewport-fit');
  });
});

describe('the rule checkers themselves', () => {
  it.each([
    ["import { useState } from 'react';", 'imports a UI library'],
    ["import { App } from '../ui/App';", 'imports from ui or persistence'],
    ['const x = Math.random();', 'calls Math.random'],
    ['const t = Date.now();', 'reads the clock'],
    ['const t = new Date();', 'reads the clock'],
    ["localStorage.setItem('a', 'b');", 'touches the browser'],
  ])('flags %s', (source, reason) => {
    expect(engineViolations(source)).toEqual([reason]);
  });

  it('allows ordinary engine code, including fixed dates', () => {
    expect(engineViolations("import { next } from './rng';\nconst d = new Date('2027-01-25');")).toEqual([]);
  });

  it('measures file length', () => {
    expect(isTooLong('x\n'.repeat(MAX_LINES))).toBe(false);
    expect(isTooLong('x\n'.repeat(MAX_LINES + 1))).toBe(true);
  });
});
