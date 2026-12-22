import { curve, oval, type SpritePlan } from '../crayon';
import { mood } from '../../mood';
import { C, EMBER, GLOW, TOOTH, VOID } from '../palette';
import { eyes, grin } from './haunt';
import { cog, v } from './shapes';

export function berryBush(kind: number): SpritePlan {
  const wide = [25, 22, 27][kind % 3];
  return {
    w: 76, h: 62, ox: 36, oy: 48, seed: 200 + kind * 11,
    draw(c) {
      c.shadow(5, 1, 25, 8);
      const leaf = curve([v(-wide, -5), v(-wide - 2, -18), v(-14, -26), v(-4, -36), v(9, -32), v(wide - 5, -24), v(wide + 1, -12), v(wide - 4, 0), v(0, 3), v(-wide + 6, 1)], true);
      c.fill(leaf, C.spruce, { gap: 3.2, wash: 0.45 });
      c.loop(leaf);
      for (const [i, [x, y]] of [[-15, -14], [-3, -25], [10, -20], [-5, -8], [9, -6], [18, -12], [-13, -3]].entries()) {
        // First one berry looks back, in the end all of them do.
        if (i < mood() * 8 - 0.7) {
          const ball = oval(x + kind, y, 4.4);
          c.fill(ball, TOOTH, { gap: 1.8, wash: 1 });
          c.loop(ball, { width: 1.3, once: true });
          c.dot(x + kind + (i % 3) - 1, y + 0.4, 2, mood() >= 0.8 ? EMBER : '!#7A2E66');
          c.dot(x + kind + (i % 3) - 1, y + 0.4, 0.9, VOID);
          continue;
        }
        const b = oval(x + kind, y, 3.6);
        c.fill(b, C.berry, { gap: 1.8, wash: 0.85 });
        c.loop(b, { width: 1.3, once: true });
      }
      c.line(curve([v(-14, -29), v(-3, -37), v(9, -33)]), { color: C.white, width: 4.5, once: true });
    },
  };
}

export function rock(kind: number): SpritePlan {
  const s = [1, 0.86, 1.08][kind % 3];
  return {
    w: 72, h: 60, ox: 33, oy: 46, seed: 230 + kind * 11,
    draw(c) {
      c.shadow(6, 1, 25, 8);
      const p = [[-23, 1], [-20, -16], [-8, -31], [8, -27], [19, -14], [23, 2], [1, 7]].map(([x, y]) => v(x * s, y * s));
      c.fill(p, C.tin, { gap: 3.4, wash: 0.45 });
      c.fill([p[3], p[4], p[5], p[6], v(3 * s, -12 * s)], '#6E7A8C', { gap: 3, wash: 0.5, paper: false });
      c.edges(p);
      c.line([p[2], v(3 * s, -12 * s), p[6]], { width: 1.6 });
      c.line([v(3 * s, -12 * s), p[4]], { width: 1.6 });
      c.line([v(-16 * s, -20 * s), v(-7 * s, -30 * s), v(5 * s, -28 * s)], { color: C.white, width: 5, once: true });
      if (mood() >= 0.3) for (const e of [-1, 1]) {
        c.fill(oval(-4 * s + e * 7 * s, -14 * s, 4.2, 5.2, e * 0.25), VOID, { wash: 1, gap: 1.6, paper: false });
        if (mood() >= 0.6) c.dot(-4 * s + e * 7 * s, -13 * s, 1.5, EMBER);
      }
      if (mood() >= 0.45) for (let i = -2; i <= 2; i++) c.line([v(-4 * s + i * 4, -4), v(-4 * s + i * 4, 1)], { width: 1.8, once: true });
      for (const [x, y] of mood() >= 0.3 ? [[15, -6]] : [[-10, -11], [-14, -4], [12, -8]]) c.fill(cog(x * s, y * s, 3, 4, 0.1), C.mustard, { wash: 1, gap: 2 });
    },
  };
}

/** One scribble of wool with four sticks and a face. */
export function sheep(kind: number, flying = false): SpritePlan {
  const f = kind % 2 ? -1 : 1;
  return {
    w: 76, h: 58, ox: 38, oy: 48, seed: 260 + kind * 11,
    draw(c, variant) {
      if (!flying) c.shadow(4, 1, 22, 7);
      for (const x of [-11, -4, 6, 13]) c.line([v(x, -10), v(x + 0.6, 0)], { width: 2.8 });
      // Four more legs, for hurrying.
      if (mood() >= 0.65) for (const x of [-17, -13, 14, 18]) c.line(curve([v(x * 0.9, -16), v(x * 1.65, -24), v(x * 1.8, -1)]), { width: 2.6 });
      const bumps = Array.from({ length: 11 }, (_, i) => {
        const a = (i / 11) * Math.PI * 2;
        return [v(Math.cos(a) * 19, -19 + Math.sin(a) * 11.5), v(Math.cos(a + 0.28) * 24, -19 + Math.sin(a + 0.28) * 15.5)];
      }).flat();
      const wool = curve(bumps, true);
      c.fill(wool, mood() >= 0.8 ? '#5A4C66' : C.white, { wash: 0.9 });
      c.line(curve([v(-9, -20), v(-3, -25), v(3, -19), v(-3, -15), v(-7, -20), v(4, -27), v(12, -20), v(6, -14)]), { color: C.shadow, width: 2.6, once: true });
      c.loop(wool, { width: 2.2 });
      const face = oval(f * -22, -22, 7.2, 8.6, f * 0.2);
      for (const s of [-1, 1]) c.line([v(f * -22 + s * 5, -28), v(f * -22 + s * 11, -26)], { width: 4 });
      c.fill(face, C.skin, { gap: 2.4, wash: 0.7 });
      c.loop(face, { width: 2 });
      if (mood() >= 0.4) eyes(c, f * -22, -24, 2.6, 3.6, mood() >= 0.7 ? EMBER : GLOW);
      else {
        c.dot(f * -25, -23, 1.3);
        c.dot(f * -19.5, -23, mood() > 0 ? 2.6 : 1.3, mood() > 0 ? EMBER : C.pencil);
      }
      if (mood() >= 0.4) {
        grin(c, f * -22, -18, 6, 5);
        return;
      }
      c.line(curve([v(f * -24, -18.5), v(f * -22, -17.4 + (variant % 2) * 0.5), v(f * -20, -18.5)]), { width: 1.4, once: true });
    },
  };
}

/** One square of trodden snow. The squares overlap, so that a path looks like one scribble. */
export function trodden(kind: number): SpritePlan {
  return {
    w: 84, h: 48, ox: 42, oy: 24, seed: 280 + kind * 7,
    draw(c) {
      c.fill(oval(0, 0, 33, 15), C.shadow, { gap: 4.6, wash: 0.3, angle: [0.35, 0.3, 0.42][kind % 3], paper: false });
      if (kind % 3 === 0) for (const [x, y] of [[-9, 1], [4, -4], [12, 4]]) c.dot(x, y, 1.5, '#A9C3D8');
    },
  };
}

export const star: SpritePlan = {
  w: 18, h: 18, ox: 9, oy: 9, seed: 290,
  draw(c) {
    const p = Array.from({ length: 10 }, (_, i) => {
      const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
      const r = i % 2 ? 2.9 : 6.8;
      return v(Math.cos(a) * r, Math.sin(a) * r);
    });
    c.fill(p, C.mustard, { gap: 2, wash: 0.9 });
    c.edges(p, { width: 0.9, alpha: 0.6, once: true });
  },
};
