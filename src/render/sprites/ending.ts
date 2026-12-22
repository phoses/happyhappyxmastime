import { curve, oval, random, type SpritePlan } from '../crayon';
import { mood } from '../../mood';
import { C, EMBER } from '../palette';
import { eyes, grin } from './haunt';
import { v } from './shapes';

export const EARTH_RADIUS = 200;

/** Made-up lands: x, y and size. Homes stand on the first five, which stay in sight on a wide screen. */
export const LANDS: [number, number, number][] = [[-95, -95, 70], [60, -120, 58], [115, -20, 50], [-20, 10, 62], [-120, 60, 44], [50, 95, 60]];

/** A round world with made-up lands: nobody checked the map. */
export const earth: SpritePlan = {
  w: 440, h: 440, ox: 220, oy: 220, seed: 1100,
  draw(c) {
    const R = EARTH_RADIUS;
    const globe = oval(0, 0, R, R);
    const round = curve(globe, true);
    c.fill(round, C.ice, { gap: 6, wash: 0.55 });
    const r = random(31);
    for (const [x, y, size] of LANDS) {
      const coast = curve(Array.from({ length: 9 }, (_, i) => {
        const a = (i / 9) * Math.PI * 2;
        const d = size * (0.68 + r() * 0.45);
        return v(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.78);
      }), true);
      c.fill(coast, C.spruce, { gap: 5, wash: 0.45, angle: -0.9 });
      c.loop(coast, { width: 2 });
    }
    c.fill(curve([v(-88, -176), v(-40, -196), v(0, -200), v(45, -195), v(86, -178), v(48, -166), v(10, -172), v(-40, -163)], true), C.white, { wash: 0.95 });
    c.loop(round, { width: 3.4 });
    if (mood() >= 0.95) {
      eyes(c, 0, -52, 34, 62, EMBER);
      grin(c, 0, 40, 120, 58);
    }
  },
};

export const house = (kind: number, lit: boolean): SpritePlan => ({
  w: 30, h: 34, ox: 15, oy: 28, seed: 1130 + kind * 5,
  draw(c) {
    const wall = [v(-8, 0), v(8, 0), v(8, -11), v(-8, -11)];
    c.fill(wall, [C.paper, C.wool, '#E3B983'][kind % 3], { gap: 2.2 });
    c.edges(wall, { width: 1.5 });
    const roof = [v(-11, -10), v(0, -21), v(11, -10)];
    c.fill(roof, [C.berry, C.wood, C.tin][kind % 3], { gap: 2.2 });
    c.edges(roof, { width: 1.6 });
    const w = [v(-3.4, -2.6), v(3.4, -2.6), v(3.4, -8.6), v(-3.4, -8.6)];
    c.fill(w, lit ? (mood() >= 0.5 ? '!#F0603A' : '!#FFD75E') : C.pencil, { wash: 1, gap: 1.6 });
    c.edges(w, { width: 1.1 });
  },
});

export const parachute: SpritePlan = {
  w: 40, h: 46, ox: 20, oy: 40, seed: 1150,
  draw(c) {
    for (const x of [-14, -5, 5, 14]) c.line([v(x, -20), v(0, -2)], { width: 1, once: true });
    const dome = [...curve([v(-16, -20), v(-12, -32), v(0, -37), v(12, -32), v(16, -20)]), ...curve([v(16, -20), v(10, -23), v(5, -20), v(0, -23), v(-5, -20), v(-10, -23), v(-16, -20)])];
    c.fill(dome, C.wool, { gap: 2.6, wash: 0.65 });
    c.loop(dome, { width: 1.8 });
    c.line(curve([v(-5, -20), v(-3, -31), v(0, -37)]), { width: 1.2, once: true });
    c.line(curve([v(5, -20), v(3, -31), v(0, -37)]), { width: 1.2, once: true });
  },
};

/** The sleigh from the side, flying to the right. The scene puts Santa and the toys behind it. */
export const flyingSleigh: SpritePlan = {
  w: 130, h: 80, ox: 60, oy: 50, seed: 1170,
  draw(c) {
    const hull = curve([v(-46, -14), v(-54, -36), v(-44, -42), v(-36, -26), v(-10, -16), v(20, -16), v(38, -24), v(46, -36), v(54, -30), v(46, -8), v(30, 8), v(-28, 8), v(-42, 0)], true);
    c.fill(hull, C.santa, { gap: 3.2, wash: 0.6 });
    c.loop(hull);
    c.line(curve([v(-40, -24), v(-10, -13), v(20, -13), v(42, -23)]), { color: C.mustard, width: 3.8, once: true });
    for (const x of [-22, 18]) c.line([v(x, 7), v(x, 17)], { width: 3 });
    const runner = [v(-46, 18), v(36, 18), ...curve([v(36, 18), v(54, 14), v(57, 2), v(50, -2)])];
    c.line(runner, { width: 6.4, once: true });
    c.line(runner, { color: C.mustard, width: 3.4, once: true });
  },
};

export const mug: SpritePlan = {
  w: 26, h: 30, ox: 13, oy: 22, seed: 1190,
  draw(c, variant) {
    const cup = [v(-6, -8), v(6, -8), v(5, 4), v(-5, 4)];
    c.line(curve([v(6, -5), v(10.5, -3), v(6, 1)]), { width: 2 });
    c.fill(cup, C.ice, { gap: 2 });
    c.edges(cup, { width: 1.7 });
    for (const x of [-2, 3]) c.line(curve([v(x, -11), v(x + 2 - variant, -14), v(x, -18)]), { color: C.tin, width: 1.5, once: true });
  },
};

/** Snow that has had time to pile up in a sleigh that went nowhere. */
export const drift: SpritePlan = {
  w: 150, h: 84, ox: 75, oy: 52, seed: 1210,
  draw(c) {
    const heap = curve([v(-62, -8), v(-48, -20), v(-30, -22), v(-14, -38), v(6, -42), v(22, -29), v(42, -24), v(62, -8), v(32, 9), v(0, 25), v(-32, 9)], true);
    c.fill(heap, C.white, { wash: 1 });
    c.line(curve([v(-34, -8), v(-14, -16), v(4, -12)]), { color: C.shadow, width: 3, once: true });
    c.line(curve([v(4, 4), v(20, -6), v(38, -7)]), { color: C.shadow, width: 3, once: true });
    c.loop(heap, { width: 2.2 });
  },
};
