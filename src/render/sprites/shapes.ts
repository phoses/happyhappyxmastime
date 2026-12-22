import type { Vec } from '../../sim/state';
import type { Crayon } from '../crayon';
import { C } from '../palette';

export const v = (x: number, y: number): Vec => ({ x, y });
/** Footprint coordinates (centre 0,0, one unit = one tile) and height, to pixels. */
export const at = (x: number, y: number, z: number): Vec => ({ x: (x - y) * 32, y: (x + y) * 16 - z });
export const between = (a: Vec, b: Vec, t: number): Vec => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });

/** A pencil sketch: every other bit of each line. */
export function dashed(c: Crayon, shape: Vec[]): void {
  shape.forEach((p, i) => {
    const q = shape[(i + 1) % shape.length];
    const n = Math.max(1, Math.round(Math.hypot(q.x - p.x, q.y - p.y) / 9));
    for (let k = 0; k < n; k++) c.line([between(p, q, (k + 0.12) / n), between(p, q, (k + 0.68) / n)], { width: 1.9, alpha: 0.6, once: true });
  });
}

/** The three visible sides of a box: left, right and top. */
export function boxSides(a: number, low: number, high: number): [Vec[], Vec[], Vec[]] {
  return [
    [at(-a, a, low), at(a, a, low), at(a, a, high), at(-a, a, high)],
    [at(a, a, low), at(a, -a, low), at(a, -a, high), at(a, a, high)],
    [at(-a, -a, high), at(a, -a, high), at(a, a, high), at(-a, a, high)],
  ];
}

export function box(c: Crayon, a: number, low: number, high: number, colors: [string, string, string]): void {
  boxSides(a, low, high).forEach((side, i) => {
    c.fill(side, colors[i], { gap: 3.2, wash: 0.5, angle: [0.46, -0.46, -0.1][i] });
  });
  for (const side of boxSides(a, low, high)) c.edges(side, { width: 2.3 });
}

export function groundShadow(c: Crayon, a = 0.82): void {
  c.fill([at(-a, a + 0.3, 0), at(a + 0.2, a + 0.3, 0), at(a + 0.45, a, 0), at(a + 0.45, -a + 0.1, 0), at(a - 0.2, -a, 0)], C.shadow, { gap: 4.5, wash: 0.55, angle: -0.3, paper: false });
}

export function cog(x: number, y: number, r: number, teeth: number, turn: number, squeeze = 1, slant = 0): Vec[] {
  const out: Vec[] = [];
  for (let i = 0; i < teeth; i++) {
    for (const [part, len] of [[0, 0.76], [0.2, 1], [0.5, 1], [0.7, 0.76]]) {
      const a = ((i + part + turn) / teeth) * Math.PI * 2;
      const px = Math.cos(a) * r * len * squeeze;
      out.push(v(x + px, y + Math.sin(a) * r * len + px * slant));
    }
  }
  return out;
}
