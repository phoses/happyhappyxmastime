import { mood } from '../../mood';
import type { BuildingId } from '../../data/buildings';
import { curve, oval, type Crayon, type SpritePlan } from '../crayon';
import { EMBER, GLOW, TOOTH, VOID } from '../palette';
import { v } from './shapes';

/** Two slanted eyes with slits. They look back. */
export function eyes(c: Crayon, x: number, y: number, r: number, gap: number, color = GLOW): void {
  for (const s of [-1, 1]) {
    const p = (dx: number, dy: number) => v(x + s * (gap + dx * r), y + dy * r);
    const eye = curve([p(-1.1, 0.45), p(-0.1, -0.65), p(1.2, -0.75), p(0.5, 0.45)], true);
    c.fill(eye, color, { gap: 1.6, wash: 1, paper: false });
    c.loop(eye, { width: Math.min(1.8, r * 0.3), once: true });
    c.line([p(0.1, -0.5), p(0.05, 0.3)], { color: VOID, width: Math.max(1, r * 0.34), once: true });
  }
}

/** A grin with far too many teeth. */
export function grin(c: Crayon, x: number, y: number, w: number, h: number): void {
  const top = (t: number): number => y - h * 0.5 + (1 - (2 * t - 1) ** 2) * h * 0.55;
  const low = (t: number): number => y - h * 0.5 + (1 - (2 * t - 1) ** 2) * h * 1.5;
  const line = (f: (t: number) => number): { x: number; y: number }[] => Array.from({ length: 9 }, (_, i) => v(x - w + (i / 8) * w * 2, f(i / 8)));
  const mouth = [...line(top), ...line(low).reverse()];
  c.fill(mouth, VOID, { wash: 1, gap: 2, paper: false });
  const n = Math.max(5, Math.round(w / 2.4));
  for (let i = 1; i < n; i++) {
    const [a, b, m] = [(i - 0.45) / n, (i + 0.45) / n, i / n];
    const reach = (low(m) - top(m)) * (i % 2 ? 0.72 : 0.5);
    c.fill([v(x - w + a * w * 2, top(a)), v(x - w + b * w * 2, top(b)), v(x - w + m * w * 2, top(m) + reach)], TOOTH, { wash: 1, gap: 1.4, paper: false });
  }
  c.loop(mouth, { width: 1.7, once: true });
}

/** x, y, size and gap of the eyes, then x, y, half width and height of the mouth. */
const FACES: Partial<Record<BuildingId, { eyes?: [number, number, number, number]; mouth?: [number, number, number, number] }>> = {
  sawmill: { eyes: [-16, -33, 6, 11], mouth: [-24, 8, 17, 9] },
  paintkitchen: { eyes: [2, -33, 6, 13], mouth: [2, -20, 15, 7] },
  spinnery: { eyes: [0, -57, 7, 12], mouth: [0, -40, 18, 10] },
  cogworks: { eyes: [6, -56, 6, 10], mouth: [0, -24, 20, 8] },
  workshop: { eyes: [26, -15, 4.5, 7], mouth: [26, 0, 13, 7] },
  cabin: { eyes: [2, -48, 5, 7], mouth: [0, -24, 15, 8] },
  storehouse: { eyes: [-4, -32, 7, 14], mouth: [-4, -9, 24, 10] },
  sleigh: { eyes: [42, -58, 7, 14], mouth: [-42, 6, 28, 10] },
};

/** Late in the dream the buildings wake up. */
export function wake(c: Crayon, kind: BuildingId, working: boolean): void {
  const m = mood();
  const face = FACES[kind];
  if (kind === 'stove') {
    if (m >= 0.2) for (const s of [-1, 1]) c.line([v(s * 18, -42), v(s * 6, -36)], { width: 3 });
    if (m >= 0.5) for (let i = -3; i <= 3; i++) c.fill([v(i * 4.6 - 2.4, -17.5), v(i * 4.6 + 2.4, -17.5), v(i * 4.6, -9)], TOOTH, { wash: 1, gap: 1.4, paper: false });
    return;
  }
  if (!face) return;
  if (face.eyes && m >= 0.2) eyes(c, ...face.eyes, m >= 0.85 || (working && m >= 0.6) ? EMBER : GLOW);
  if (face.mouth && m >= 0.5) grin(c, ...face.mouth);
  if (kind === 'sleigh' && m >= 0.7) grin(c, 42, 6, 28, 10);
}

/** What is left of a spruce after too many bad nights. */
export function deadTree(kind: number): SpritePlan {
  const f = kind % 2 ? -1 : 1;
  return {
    w: 92, h: 100, ox: 46, oy: 88, seed: 1300 + kind * 13,
    draw(c) {
      c.shadow(6, 1, 21, 7);
      const trunk = curve([v(-11, 3), v(-6, -14), v(-9, -34), v(-3 + f * 2, -52), v(5 + f * 2, -52), v(8, -34), v(6, -14), v(13, 3), v(1, -1)], true);
      const arms: [number, number][][] = [
        [[0, -46], [-14 * f, -60], [-12 * f, -76]], [[-9 * f, -56], [-26 * f, -62], [-34 * f, -54]],
        [[3, -48], [14 * f, -66], [28 * f, -72]], [[14 * f, -66], [16 * f, -80], [10 * f, -86]], [[20 * f, -69], [32 * f, -60], [36 * f, -64]],
        [[6 * f, -30], [22 * f, -38], [30 * f, -32]], [[-12 * f, -68], [-20 * f, -78]],
      ];
      for (const [i, a] of arms.entries()) c.line(curve(a.map(([x, y]) => v(x, y))), { width: i < 3 ? 5 : 3.2, once: true });
      c.fill(trunk, '#6B5A66', { gap: 2.8, wash: 0.6 });
      c.loop(trunk, { width: 2.2 });
      for (const s of [-1, 1]) {
        const hole = oval(s * 4.4, -32, 3.4, 4.6, s * 0.3);
        c.fill(hole, VOID, { wash: 1, gap: 1.6, paper: false });
        c.dot(s * 4.4, -31, 1.3, mood() >= 0.85 ? EMBER : GLOW);
      }
      grin(c, 0, -19, 7.5, 7);
    },
  };
}

/** Something wet that has never seen the sun. The raw material of bad dreams. */
export function gloomPuddle(kind: number): SpritePlan {
  const f = kind % 2 ? -1 : 1;
  return {
    w: 78, h: 64, ox: 39, oy: 46, seed: 1340 + kind * 11,
    draw(c, variant) {
      const pool = curve([v(-30, 0), v(-22, -9), v(-6, -8), v(6, -13), v(24, -8), v(31, 1), v(20, 10), v(2, 8), v(-14, 12)].map((p) => v(p.x * f, p.y)), true);
      c.fill(pool, '!#3A2B4C', { gap: 3, wash: 0.85 });
      c.loop(pool, { width: 2.2 });
      if (kind % 3 !== 2) {
        // A hand that would like to be helped out. Or to help you in.
        const x = -9 * f;
        c.line(curve([v(x, 1), v(x + 1, -12), v(x + variant - 1, -21)]), { color: '!#3A2B4C', width: 6, once: true });
        for (const [dx, dy] of [[-9, -29], [-4, -36], [2, -37], [8, -30]]) c.line([v(x, -20), v(x + dx + variant - 1, dy)], { color: '!#3A2B4C', width: 3, once: true });
      }
      if (kind % 3 !== 1) eyes(c, 12 * f, -1, 4, 6.5);
      const b = oval(20 * f, -5 - variant * 1.5, 3.4);
      c.fill(b, '!#8A66B8', { gap: 1.4 });
      c.loop(b, { width: 1.3, once: true });
    },
  };
}

/** Half smoke, half horse. It only wants to sit down for a while. */
export const nightmare: SpritePlan = {
  w: 124, h: 132, ox: 66, oy: 112, seed: 1380, plain: true,
  draw(c, variant) {
    const sway = [0, 2.5, -2.5][variant];
    const smoke = [
      ...curve([v(-24, 2), v(-30, -28), v(-20, -58), v(2, -76), v(22, -62), v(32, -32), v(27, 0)]),
      v(20 + sway, 14), v(13, -2), v(5 + sway, 18), v(-2, -1), v(-10 + sway, 15), v(-16, -2), v(-25 + sway, 12),
    ];
    c.fill(smoke, '!#2B2138', { gap: 3, wash: 0.8 });
    c.loop(smoke, { width: 2.4 });
    for (const [x, y] of [[14, -88], [24, -80], [31, -68], [36, -54]]) c.line(curve([v(6, -80), v(x, y), v(x + 12, y + 7 + sway)]), { color: '!#2B2138', width: 4.5, once: true });
    for (const s of [-1, 1]) {
      const hand = v(s * 38, -30 + s * sway);
      c.line(curve([v(s * 20, -48), v(s * 36, -46), hand]), { color: '!#2B2138', width: 5, once: true });
      for (const d of [-6, 0, 6]) c.line([hand, v(hand.x + d + s * 2, hand.y + 11)], { width: 2.2, once: true });
    }
    for (const x of [-2, 9]) c.fill([v(x - 4, -86), v(x + 1, -104), v(x + 6, -85)], '!#D9CFE2', { wash: 0.9, gap: 2 });
    const skull = curve([v(12, -84), v(-2, -92), v(-17, -82), v(-36, -62), v(-44, -52), v(-38, -43), v(-24, -47), v(-8, -56), v(9, -64)], true);
    c.fill(skull, '!#E9E0EE', { gap: 2.6, wash: 0.8 });
    c.loop(skull, { width: 2.3 });
    c.fill(oval(-9, -76, 6, 5, -0.5), VOID, { wash: 1, gap: 1.6, paper: false });
    c.dot(-10, -76, 2.3, EMBER);
    c.dot(-37, -54, 1.6, VOID);
    for (let i = 0; i < 6; i++) c.fill([v(-37 + i * 5, -44 - i * 2), v(-32.5 + i * 5, -46 - i * 2), v(-34 + i * 5, -37 - i * 2)], TOOTH, { wash: 1, gap: 1.2, paper: false });
    c.line([v(-37, -44), v(-6, -57)], { width: 1.8, once: true });
  },
};
