import { ROADS, type Road } from '../../src/data/levels';
import type { GameState } from '../../src/sim/state';
import { playPlanned } from './planner';

/** Seconds the simulated player needs with one move a second. Every level must be harder than the one before. */
export const PAR: Record<Road, number[]> = {
  christmas: [93, 140, 165, 182, 192, 197, 199, 206, 222, 250],
  nightmare: [93, 168, 194, 216, 228, 236, 240, 245, 251, 283],
};

export function tryLevel(level: number, pace: number, road: Road = 'nightmare'): GameState {
  const s = playPlanned(ROADS[road][level - 1], pace, pace > 1);
  const r = s.result!;
  const time = r.won ? `${Math.round(s.tick / 20)} s` : `LOST ${r.delivered}/${s.goal.total} ${r.missing.map((m) => `${m.toy}-${m.count}`).join(' ')}`;
  console.log(`${road} level ${String(level).padStart(2)}, a move every ${pace} s: ${time}  (${s.buildings.length - 2} buildings, ${s.elves.length} elves)`);
  return s;
}
