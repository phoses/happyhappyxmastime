import { EVE_TICK, MONTHS, STAR_MONTHS, YEAR_DAYS, YEAR_TICKS } from '../data/tuning';
import type { GameState } from './state';

/** The clock never stops: the year follows from it, and so does the date. The first year is 1. */
export const yearOf = (s: GameState): number => Math.floor(s.tick / YEAR_TICKS) + 1;
/** Ticks since New Year. */
export const seasonOf = (s: GameState): number => s.tick % YEAR_TICKS;
/** From Christmas Eve until New Year Santa is out in the world, and so is the sleigh. */
export const santaAway = (s: GameState): boolean => seasonOf(s) >= EVE_TICK;

/** The date at a moment of the year. Both numbers start from 1. */
export function dateAt(season: number): { day: number; month: number } {
  let day = Math.floor((season * YEAR_DAYS) / YEAR_TICKS);
  let month = 0;
  while (day >= MONTHS[month]) day -= MONTHS[month++];
  return { day: day + 1, month: month + 1 };
}

/** One star for a full list, and more for having it full before December and before November. */
export function starsFor(filled: number | undefined): number {
  if (filled === undefined) return 0;
  const { month } = dateAt(filled);
  return 1 + STAR_MONTHS.filter((m) => month < m).length;
}
