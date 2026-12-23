import { expect, it } from 'vitest';
import { PARTS } from '../../src/data/items';
import { chaos, CHAOS_TICKS } from '../chaos';

it.each([1, 2])('random play keeps the books balanced (seed %i)', (seed) => {
  const s = chaos(seed, true);
  expect(s.tick).toBe(CHAOS_TICKS);
  // Random play must at least get some factory going, or the test proves nothing.
  expect(PARTS.some((p) => (s.ledger.gained[p] ?? 0) > 0)).toBe(true);
});
