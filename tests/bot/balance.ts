import { yearPlan, type Road } from '../../src/data/years';
import { newGame } from '../../src/sim/state';
import { playYear } from './planner';

/** Seconds after New Year when the simulated player has filled the list, with one move a second and one village for all years. */
export const PAR: Record<Road, number[]> = {
  christmas: [132, 150, 132, 175, 160, 188, 162, 180, 233, 186, 190],
  nightmare: [154, 166, 181, 191, 217, 231, 207, 223, 254, 246, 250],
};

export interface Year { year: number; road: Road; full: boolean; seconds: number; toys: number }

/** Plays year after year in the same village, and tells how each of them went. */
export function campaign(road: Road, pace: number, { last = 9, watch = false, santa = true } = {}): Year[] {
  const s = newGame(yearPlan(road, 1), road);
  const out: Year[] = [];
  for (let year = 1; year <= last; year++) {
    const { filled } = playYear(s, pace, watch, santa);
    const { toys, wished } = s.past.at(-1)!;
    out.push({ year, road, full: filled !== undefined, seconds: Math.round((filled ?? 0) / 20), toys });
    const how = filled === undefined ? `NOT FULL ${toys}/${wished}` : `${out.at(-1)!.seconds} s`;
    console.log(`${road} year ${String(year).padStart(2)}, a move every ${pace} s: ${how}  (${wished} toys, ${s.buildings.length - 2} buildings, ${s.elves.length} elves)`);
  }
  return out;
}
