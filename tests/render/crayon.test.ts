import { expect, it } from 'vitest';
import { curve, oval, random, wobble } from '../../src/render/crayon';

const line = [{ x: 0, y: 0 }, { x: 200, y: 0 }];

it('wobbles visibly, but never more than 1.5 px', () => {
  let most = 0;
  for (let seed = 1; seed < 60; seed++) for (const p of wobble(line, random(seed), random(seed + 500))) most = Math.max(most, Math.hypot(p.y, Math.max(0, -p.x)));
  expect(most).toBeGreaterThan(0.5);
  expect(most).toBeLessThanOrEqual(1.5);
});

it('gives the same drawing for the same seed, and a slightly different one for another version', () => {
  const a = wobble(line, random(3), random(1));
  expect(wobble(line, random(3), random(1))).toEqual(a);
  const b = wobble(line, random(3), random(2));
  expect(b).not.toEqual(a);
  a.forEach((p, i) => expect(Math.hypot(p.x - b[i].x, p.y - b[i].y)).toBeLessThan(1.4));
});

it('curves pass through their points', () => {
  const pts = [{ x: 0, y: 0 }, { x: 10, y: 5 }, { x: 20, y: 0 }];
  const c = curve(pts);
  for (const p of pts) expect(c.some((q) => Math.hypot(p.x - q.x, p.y - q.y) < 1e-9)).toBe(true);
  expect(oval(5, 5, 3)).toHaveLength(20);
});
