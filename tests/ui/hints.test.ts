import { expect, it } from 'vitest';
import type { Command } from '../../src/sim/commands';
import { HintTimer, nextHint, STEPS } from '../../src/ui/hints';
import { kind, level1, must, run } from '../helpers';

it('following the hints one by one builds a working chain', () => {
  const s = level1();
  const seen: string[] = [];
  const spots = { sawmill: { x: 7, y: 6 }, paintkitchen: { x: 11, y: 6 }, workshop: { x: 8, y: 9 } };
  for (let i = 0; i < 120; i++) {
    const h = nextHint(s);
    if (!h || h.id === 'waiting') break;
    if (h.id === 'saving') { run(s, 1); continue; }
    seen.push(h.id);
    const c: Command = h.build
      ? { do: 'place', kind: h.build, at: spots[h.build as keyof typeof spots] }
      : { do: 'ribbon', from: h.points[0], to: h.points[1] };
    must(s, c);
    run(s, 1);
  }
  expect(seen).toEqual(STEPS);
  run(s, 300);
  expect(s.result?.won).toBe(true);
});

it('gives the first step after a second, and pauses after each step', () => {
  const s = level1();
  const t = new HintTimer();
  let first = 0;
  run(s, 9, () => { if (t.update(s) && !first) first = s.tick / 20; });
  expect(first).toBeCloseTo(1, 0);
  must(s, { do: 'place', kind: 'sawmill', at: { x: 7, y: 6 } });
  expect(t.update(s)).toBeUndefined();
  expect(kind(s, 'sawmill')).toBeDefined();
});
