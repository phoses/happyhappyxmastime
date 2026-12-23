import { readdirSync, readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

it('the simulation knows nothing about the screen', () => {
  for (const f of readdirSync('src/sim')) {
    const text = readFileSync(`src/sim/${f}`, 'utf8');
    expect(text, f).not.toMatch(/from '\.\.\/(render|ui|audio|input)/);
    expect(text, f).not.toMatch(/\b(document|window|performance|Date\.now|Math\.random)\b/);
  }
});
