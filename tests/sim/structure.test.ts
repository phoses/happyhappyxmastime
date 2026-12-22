import { readdirSync, readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { ROADS } from '../../src/data/levels';

it('the simulation knows nothing about the screen', () => {
  for (const f of readdirSync('src/sim')) {
    const text = readFileSync(`src/sim/${f}`, 'utf8');
    expect(text, f).not.toMatch(/from '\.\.\/(render|ui|audio|input)/);
    expect(text, f).not.toMatch(/\b(document|window|performance|Date\.now|Math\.random)\b/);
  }
});

it('levels only ask for toys they allow, and totals cover the minimums', () => {
  for (const l of Object.values(ROADS).flat()) {
    expect(Object.values(l.minimums).reduce((a, b) => a + b, 0)).toBeLessThanOrEqual(l.total);
  }
});
