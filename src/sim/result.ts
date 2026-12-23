import type { ToyId } from '../data/items';
import { starsFor } from './calendar';
import { count, ofKind, type GameState, type Result } from './state';
import { delivered } from './stock';

/** How the wish list stands. Only what is in the sleigh counts. */
export function judge(s: GameState): Result {
  const sleigh = ofKind(s, 'sleigh')!;
  const toys = delivered(s);
  const missing = (Object.keys(s.goal.minimums) as ToyId[])
    .map((toy) => ({ toy, count: (s.goal.minimums[toy] ?? 0) - count(sleigh.input, toy) }))
    .filter((m) => m.count > 0);
  const missingTotal = Math.max(0, s.goal.total - toys);
  const full = missing.length === 0 && missingTotal === 0;
  return { full, stars: full ? starsFor(s.filled) : 0, toys, wished: s.goal.total, missing, missingTotal };
}
