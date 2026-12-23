import { DARK_HEAL, DARK_MAX, DARK_RUSH, DARK_START, DARK_SPREAD, DT, GLOOM_REACH } from '../data/tuning';
import { distance, nodeCenter, type GameState, type Vec } from './state';

/** Ground that a nightmare has taken over: a round patch that grows while one sits in the middle of it. */
export interface Patch { at: Vec; /** Radius in tiles. */ size: number }

/** How many tiles inside the nightmare a point is. 0 or less is ordinary ground. */
export function depthAt(s: GameState, p: Vec): number {
  let deepest = -Infinity;
  for (const d of s.dark) deepest = Math.max(deepest, d.size - distance(d.at, p));
  // The nightmares come from the gloom, so there it is always dark.
  for (const x of s.sources) if (x.item === 'gloom') deepest = Math.max(deepest, GLOOM_REACH - distance(x.center, p));
  return deepest;
}
export const isDark = (s: GameState, p: Vec): boolean => depthAt(s, p) > 0;

/** How much of the village the nightmare has taken, from 0 to 1. */
export function takenOver(s: GameState): number {
  const dark = s.buildings.filter((b) => isDark(s, nodeCenter(s, { kind: 'building', id: b.id })!));
  return dark.length / s.buildings.length;
}

/** Spreads around nightmares that sit, and heals from the edges in where nobody sits any more. */
export function updateDark(s: GameState, seats: Vec[]): void {
  for (const at of seats) if (!s.dark.some((d) => distance(d.at, at) === 0)) s.dark.push({ at: { ...at }, size: 0 });
  for (const d of s.dark) {
    const held = seats.some((at) => distance(d.at, at) === 0);
    const pace = !held ? -DARK_HEAL : d.size < DARK_START ? DARK_RUSH : DARK_SPREAD;
    d.size = Math.min(DARK_MAX, d.size + pace * DT);
  }
  s.dark = s.dark.filter((d) => d.size > 0);
}
