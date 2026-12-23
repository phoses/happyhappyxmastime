/**
 * How much of a nightmare it is: 0 is a friendly winter morning, 1 is all nightmare.
 * Only the picture and the sound use this. The rules only know where it is dark, see sim/dread.ts.
 */
let now = 0;

/** The mood of the whole village, for weather, panels and music. While something is being drawn, the mood of the drawing. */
export const mood = (): number => now;
export function setMood(v: number): void {
  now = v;
}
/** Draws something in a mood of its own. */
export function inMood<T>(v: number, draw: () => T): T {
  const before = now;
  now = v;
  try {
    return draw();
  } finally {
    now = before;
  }
}

/** Everything on the map is drawn in three ways: as it is, at the edge of the dark, and deep inside it. */
export type Dream = 0 | 1 | 2;
export const DREAMS: readonly Dream[] = [0, 1, 2];
export const MOOD_OF: Record<Dream, number> = { 0: 0, 1: 0.5, 2: 1 };
/** The edge is this many tiles wide. */
const EDGE = 1.5;
/** `depth` in tiles from the edge inwards, see sim/dread.ts. */
export const dreamAt = (depth: number): Dream => (depth <= 0 ? 0 : depth < EDGE ? 1 : 2);

const parts = (hex: string): number[] => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const join = (c: number[]): string => `#${c.map((x) => Math.round(x).toString(16).padStart(2, '0')).join('')}`;
export function mix(a: string, b: string, t: number): string {
  const [p, q] = [parts(a), parts(b)];
  return join(p.map((x, i) => x + (q[i] - x) * t));
}

/** Every colour sinks towards violet as the mood darkens. */
const SINK = [0.3, 0.42, 0.24];
export const tint = (hex: string, v = now): string => (v <= 0 || hex.length !== 7 ? hex : join(parts(hex).map((x, i) => x * (1 - SINK[i] * v))));
