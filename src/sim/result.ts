import type { ToyId } from '../data/items';
import { FIRST_DAY, LAST_DAY, LEVEL_TICKS, STAR_SECONDS_LEFT, TICKS_PER_SECOND } from '../data/tuning';
import { count, ofKind, type GameState, type Result } from './state';
import { delivered } from './stock';

/** Reaches the 24th exactly when the time is up. */
export const calendarDay = (tick: number): number =>
  FIRST_DAY + Math.floor((tick / LEVEL_TICKS) * (LAST_DAY - FIRST_DAY));

/** Only what is in the sleigh counts. */
export function judge(s: GameState): Result {
  const sleigh = ofKind(s, 'sleigh')!;
  const total = delivered(s);
  const missing = (Object.keys(s.goal.minimums) as ToyId[])
    .map((toy) => ({ toy, count: (s.goal.minimums[toy] ?? 0) - count(sleigh.input, toy) }))
    .filter((m) => m.count > 0);
  const missingTotal = Math.max(0, s.goal.total - total);
  const won = missing.length === 0 && missingTotal === 0;
  const secondsLeft = Math.max(0, Math.floor((LEVEL_TICKS - s.tick) / TICKS_PER_SECOND));
  const stars = won ? STAR_SECONDS_LEFT.filter((n) => secondsLeft >= n).length : 0;
  return { won, stars, secondsLeft, delivered: total, missing, missingTotal };
}
