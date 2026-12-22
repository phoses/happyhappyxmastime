import type { Road } from './data/levels';

/**
 * How far the bad dream has come: 0 is a friendly winter morning, 1 is all nightmare.
 * The Christmas road stays at 0. The nightmare road climbs from 0 in level 1 to 1 in level 10.
 * Only the picture, the sound and the texts use this. The rules do not know about it.
 */
let now = 0;
const LAST_LEVEL = 10;

export const mood = (): number => now;
export const moodOf = (level: number, road: Road): number => road === 'christmas' ? 0 : Math.max(0, Math.min(1, (level - 1) / (LAST_LEVEL - 1)));
/** Returns true when the drawings have to be made again. */
export function setMood(v: number): boolean {
  const changed = v !== now;
  now = v;
  return changed;
}

/** Toys are drawn in three steps: as wished for, slightly wrong, and all wrong. */
export type Stage = 0 | 1 | 2;
export const toyStage = (v = now): Stage => (v <= 0 ? 0 : v < 0.5 ? 1 : 2);

const parts = (hex: string): number[] => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const join = (c: number[]): string => `#${c.map((x) => Math.round(x).toString(16).padStart(2, '0')).join('')}`;
export function mix(a: string, b: string, t: number): string {
  const [p, q] = [parts(a), parts(b)];
  return join(p.map((x, i) => x + (q[i] - x) * t));
}

/** Every colour sinks towards violet as the mood darkens. */
const SINK = [0.3, 0.42, 0.24];
export const tint = (hex: string, v = now): string => (v <= 0 || hex.length !== 7 ? hex : join(parts(hex).map((x, i) => x * (1 - SINK[i] * v))));
