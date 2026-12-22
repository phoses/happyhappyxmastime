import type { BuildingId } from '../../data/buildings';
import { mood } from '../../mood';
import type { Vec } from '../../sim/state';
import { curve, oval, type Crayon, type SpritePlan } from '../crayon';
import { C, GLOW } from '../palette';
import { eyes, wake } from './haunt';
import { sawmill, type Stage } from './sawmill';
import { at, between, box, boxSides, cog, dashed, groundShadow, v } from './shapes';

interface Design {
  w: number; h: number; ox: number; oy: number; seed: number;
  /** Outlines for the pencil sketch of a building that is not there yet. */
  sketch: Vec[][];
  draw: (c: Crayon, working: boolean, variant: number) => void;
}

const DARK_WOOD = '#6B4326';
const PALE_WOOD = '#E3B983';
const A = 0.82;

function door(c: Crayon, x0: number, x1: number, high: number, a = A): void {
  const d = [at(a, x1, 0), at(a, x0, 0), at(a, x0, high), at(a, (x0 + x1) / 2, high + 4), at(a, x1, high)];
  c.fill(d, DARK_WOOD, { gap: 2.6, wash: 0.7 });
  c.edges(d, { width: 1.9 });
  const knob = at(a, x1 - 0.12, high / 2);
  c.dot(knob.x, knob.y, 1.4, C.mustard);
}
function pane(c: Crayon, x0: number, x1: number, low: number, high: number, lit: boolean, a = A): void {
  const p = [at(x0, a, low), at(x1, a, low), at(x1, a, high), at(x0, a, high)];
  c.fill(p, C.mustard, { gap: 2.2, wash: lit ? 0.85 : 0.5 });
  c.edges(p, { width: 1.9 });
  c.line([between(p[0], p[1], 0.5), between(p[3], p[2], 0.5)], { width: 1.3 });
}

const POT = curve([v(-37, -50), v(-43, -36), v(-30, -20), v(0, -13), v(30, -20), v(43, -36), v(37, -50)]);
const BELLY = curve([v(-38, -2), v(-43, -28), v(-34, -54), v(0, -62), v(34, -54), v(43, -28), v(38, -2), v(0, 14)], true);
const BALL = oval(0, -50, 32, 31);
const SACK = curve([v(-10, -58), v(-30, -48), v(-48, -22), v(-42, 4), v(0, 20), v(42, 4), v(49, -22), v(31, -48), v(11, -58)]);
const BOOT = [
  ...curve([v(-27, 4), v(-29, -24), v(-33, -48), v(-31, -66)]),
  ...curve([v(-31, -66), v(0, -70), v(38, -67), v(55, -60), v(57, -47), v(42, -38), v(26, -34), v(24, -18), v(27, 4)]),
  v(14, 12), v(0, 15), v(-14, 12),
];
const LID = 34;
const BULB = oval(-2, -48, 29, 27);

const DESIGNS: Record<Exclude<BuildingId, 'sawmill'>, Design> = {
  paintkitchen: {
    w: 130, h: 126, ox: 62, oy: 90, seed: 900,
    sketch: [...boxSides(A, 0, 22), POT, oval(0, -50, 37, 11)],
    draw(c, working, variant) {
      groundShadow(c);
      box(c, A, 0, 22, [C.wool, '#D98A97', C.wool]);
      door(c, -0.3, 0.28, 14);
      pane(c, -0.45, 0.05, 6, 16, working);
      // The cauldron is the roof, and it is boiling over.
      c.fill(POT, '#6E7686', { gap: 3.2, wash: 0.55 });
      c.line(POT);
      const top = oval(0, -50, 38, 11.5);
      c.fill(top, C.berry, { gap: 2.8, wash: 0.75, angle: 0.1 });
      const spill = curve([v(-24, -42), v(-25, -28), v(-20, -24), v(-16, -31), v(-10, -34), v(-7, -20), v(-1, -17), v(3, -26), v(5, -36), v(10, -39)]);
      c.fill([...spill, v(0, -44)], C.berry, { gap: 2.4, wash: 0.8 });
      c.line(spill, { width: 1.8 });
      c.loop(top, { width: 2.2 });
      const bubbles = working ? [[-16, -58, 5], [4, -64, 6.5], [18, -57, 4], [-4, -76, 3.5]] : [[-14, -52, 4]];
      bubbles.forEach(([x, y, r], i) => {
        const b = oval(x + (working ? (variant - 1) * 1.5 : 0), y - (working ? ((variant + i) % 3) * 3.5 : 0), r);
        c.fill(b, '#C58BB5', { gap: 1.8 });
        c.loop(b, { width: 1.5 });
      });
    },
  },
  stove: {
    w: 130, h: 166, ox: 62, oy: 136, seed: 920,
    sketch: [BELLY, [v(13, -58), v(15, -76), v(9, -92), v(22, -94), v(28, -76), v(26, -56)]],
    draw(c, working, variant) {
      groundShadow(c, 0.78);
      const pipe = curve([v(12, -54), v(16, -72), v(9, -90)]);
      const pipe2 = curve([v(22, -93), v(29, -74), v(26, -52)]);
      c.fill([...pipe, ...pipe2], C.tin, { gap: 2.6 });
      c.line([...pipe, ...pipe2]);
      c.line([v(12, -72), v(30, -75)], { width: 1.8 });
      c.fill(BELLY, C.tin, { gap: 3.4, wash: 0.45 });
      c.loop(BELLY);
      c.line(curve([v(-40, -42), v(0, -33), v(40, -42)]), { width: 1.6, alpha: 0.5, once: true });
      // A face: cheeks, eyes and a big warm mouth.
      for (const x of [-25, 25]) c.fill(oval(x, -20, 7, 5), working ? '#E58A6B' : C.wool, { gap: 1.8, wash: 0.8, paper: false });
      const mouth = curve([v(-17, -16), v(0, -19), v(17, -16), v(13, 0), v(0, 5), v(-13, 0)], true);
      c.fill(mouth, working ? C.mustard : DARK_WOOD, { gap: 2.4, wash: 0.85 });
      c.loop(mouth);
      if (working) {
        const flame = [v(-9, 1), v(-7, -8 - variant), v(-3, -4), v(1, -13 + variant), v(4, -4), v(8, -9 + (variant % 2)), v(9, 1)];
        c.fill(flame, '#E58A3B', { gap: 1.8, wash: 0.9 });
      } else c.line([v(-14, -8), v(14, -8)], { color: C.tin, width: 1.6 });
      for (const x of [-11, 11]) {
        if (working) c.dot(x, -30, 2.6);
        else c.line(curve([v(x - 4, -30), v(x, -28), v(x + 4, -30)]), { width: 2 });
      }
      if (working) {
        [[14, -103, 6], [22, -112, 7.5], [12, -121, 5]].forEach(([x, y, r], i) => {
          const puff = oval(x + variant * 1.5 - i, y - variant * 2, r);
          c.fill(puff, C.white, { wash: 0.9 });
          c.loop(puff, { width: 1.5, alpha: 0.7, once: true });
        });
      }
    },
  },
  spinnery: {
    w: 130, h: 124, ox: 62, oy: 90, seed: 940,
    sketch: [...boxSides(A, 0, 24), BALL],
    draw(c, working, variant) {
      groundShadow(c);
      box(c, A, 0, 24, [PALE_WOOD, C.wood, PALE_WOOD]);
      door(c, -0.3, 0.28, 15);
      pane(c, -0.45, 0.05, 7, 18, working);
      for (const s of [-1, 1]) {
        c.line([v(s * 30, -16), v(-s * 26, -82)], { color: DARK_WOOD, width: 3.6, once: true });
        c.dot(-s * 26, -83, 3.4, C.mustard);
      }
      c.fill(BALL, C.wool, { gap: 3, wash: 0.6 });
      const turn = working ? variant * 0.35 : 0;
      for (const [angle, bow] of [[0.5, 14], [0.5, 3], [0.5, -9], [2.2, 12], [2.2, 0]]) {
        const [cos, sin] = [Math.cos(angle + turn), Math.sin(angle + turn)];
        const p = (x: number, y: number): Vec => v(x * cos - y * sin, -50 + x * sin + y * cos);
        c.line(curve([p(-24, bow * 0.9), p(0, bow * 1.5), p(24, bow * 0.9)]), { color: '#B8606E', width: 1.8, once: true });
      }
      c.loop(BALL);
      c.line(curve([v(24, -30), v(38, -20), v(33, -4), v(46, 5), v(40, 15)]), { color: '#D98A97', width: 2.6, once: true });
    },
  },
  cogworks: {
    w: 130, h: 124, ox: 62, oy: 90, seed: 960,
    sketch: [...boxSides(A, 0, 38), cog(6, -54, 24, 9, 0)],
    draw(c, working, variant) {
      const t = working ? variant / 3 : 0.1;
      groundShadow(c);
      const rear = cog(6, -52, 26, 9, t);
      c.fill(rear, C.mustard, { gap: 3, wash: 0.5 });
      c.edges(rear, { width: 2 });
      box(c, A, 0, 38, [C.ice, '#6FA5C2', C.ice]);
      door(c, -0.34, 0.2, 17);
      const big = cog(-26, 2, 16, 8, -t, 0.88, 0.45);
      c.fill(big, C.tin, { gap: 2.6 });
      c.edges(big, { width: 1.9 });
      c.fill(oval(-26, 2, 4.5), C.paper);
      c.loop(oval(-26, 2, 4.5), { width: 1.6 });
      const small = cog(-9, -13, 9, 6, t + 0.4, 0.88, 0.45);
      c.fill(small, C.wood, { gap: 2.2 });
      c.edges(small, { width: 1.7 });
      c.line([at(-0.7, -0.7, 39), at(0, -0.72, 40), at(0.5, -0.7, 39)], { color: C.white, width: 6, once: true });
    },
  },
  workshop: {
    w: 136, h: 128, ox: 65, oy: 96, seed: 980,
    sketch: [...boxSides(A, 0, LID), ...boxSides(0.94, LID, LID + 10)],
    draw(c, working, variant) {
      const up = working ? [0, 6, 3][variant] : 0;
      groundShadow(c);
      box(c, A, 0, LID, [C.mustard, '#CF9322', DARK_WOOD]);
      const band = [at(A, 0.2, 0), at(A, -0.16, 0), at(A, -0.16, LID), at(A, 0.2, LID)];
      c.fill(band, C.berry, { gap: 2.6, wash: 0.7 });
      c.edges(band, { width: 1.6 });
      // The round window where the toy is shown.
      const window_ = oval(SHOWCASE.x, SHOWCASE.y, 14.5, 15);
      c.fill(window_, C.white, { wash: 0.6 });
      c.loop(window_, { width: 2 });
      box(c, 0.94, LID + up, LID + 10 + up, [C.mustard, '#CF9322', C.mustard]);
      const over = [at(-0.18, -0.94, LID + 10 + up), at(0.18, -0.94, LID + 10 + up), at(0.18, 0.94, LID + 10 + up), at(-0.18, 0.94, LID + 10 + up)];
      const across = [at(-0.94, -0.18, LID + 10 + up), at(0.94, -0.18, LID + 10 + up), at(0.94, 0.18, LID + 10 + up), at(-0.94, 0.18, LID + 10 + up)];
      for (const b of [over, across]) { c.fill(b, C.berry, { gap: 2.6, wash: 0.7 }); c.edges(b, { width: 1.5 }); }
      const y = -LID - 12 - up;
      for (const s of [-1, 1]) {
        const loop = curve([v(0, y), v(s * 10, y - 18), v(s * 24, y - 17), v(s * 23, y - 5), v(s * 8, y)], true);
        c.fill(loop, C.berry, { gap: 2.4, wash: 0.7 });
        c.loop(loop, { width: 2 });
      }
      const knot = oval(0, y - 3, 5, 4.5);
      c.fill(knot, C.berry, { wash: 0.9 });
      c.loop(knot, { width: 1.8 });
    },
  },
  kettle: {
    w: 140, h: 136, ox: 62, oy: 98, seed: 1010,
    sketch: [...boxSides(A, 0, 16), BULB],
    draw(c, working, variant) {
      groundShadow(c);
      box(c, A, 0, 16, [C.tin, '#6E7A8C', C.tin]);
      // A glass kettle with a long neck. What is inside looks out.
      const neck = curve([v(12, -68), v(28, -88), v(48, -80), v(54, -46), v(50, -20)]);
      c.line(neck, { width: 11, once: true });
      c.line(neck, { color: '#B9A6CF', width: 7, once: true });
      c.fill(BULB, '#C9BBDA', { gap: 3, wash: 0.6 });
      const level = working ? variant * 1.6 : 0;
      const brew = [...curve([v(-30, -50 - level), v(-16, -55 + level), v(0, -50 - level), v(14, -55 + level), v(26, -51)]), ...curve([v(26, -51), v(22, -32), v(-2, -22), v(-25, -32), v(-30, -50)])];
      c.fill(brew, '!#4B2F6E', { gap: 2.6, wash: 0.85, paper: false });
      c.loop(BULB, { width: 2.3 });
      eyes(c, -2, -40, 5.5, 9, GLOW);
      const bottle = [v(42, -18), v(59, -18), v(61, 6), v(40, 6)];
      c.fill(bottle, '!#7A4BB0', { gap: 2.2, wash: 0.75 });
      c.edges(bottle, { width: 1.8 });
      for (const [i, [x, y, r]] of [[-14, -62, 4], [6, -60, 5.5], [-2, -68, 3]].entries()) {
        if (!working && i) continue;
        const b = oval(x, y - (working ? ((variant + i) % 3) * 3 : 0), r);
        c.fill(b, '!#A585D0', { gap: 1.6 });
        c.loop(b, { width: 1.3, once: true });
      }
      if (working) for (const x of [-14, 0, 13]) c.fill([v(x - 5, -8), v(x + variant - 1, -21), v(x + 5, -8)], '!#8FD0A0', { gap: 1.6, wash: 0.9 });
    },
  },
  cabin: {
    w: 130, h: 116, ox: 58, oy: 90, seed: 1000,
    sketch: [BOOT],
    draw(c) {
      groundShadow(c, 0.66);
      c.fill(BOOT, C.wood, { gap: 3.4, wash: 0.5 });
      // The sole is the roof: somebody turned a boot upside down and moved in.
      const sole = [...curve([v(-34, -64), v(0, -69), v(40, -66), v(58, -58)]), v(58, -65), ...curve([v(58, -65), v(40, -75), v(0, -79), v(-34, -76)])];
      c.loop(BOOT);
      c.fill(sole, DARK_WOOD, { gap: 2.8, wash: 0.7 });
      c.loop(sole, { width: 2.2 });
      const d = [v(-10, 14), v(-10, -10), ...curve([v(-10, -10), v(0, -18), v(10, -10)]), v(10, 14)];
      c.fill(d, C.spruce, { gap: 2.4, wash: 0.6 });
      c.loop(d, { width: 2 });
      c.dot(5, 1, 1.5, C.mustard);
      const w = oval(2, -47, 8, 8);
      c.fill(w, C.mustard, { gap: 2, wash: 0.8 });
      c.loop(w, { width: 1.9 });
      c.line([v(-6, -47), v(10, -47)], { width: 1.3 });
      c.line([v(2, -55), v(2, -39)], { width: 1.3 });
      for (const y of [-26, -16, -6]) c.line([v(15, y), v(24, y - 4)], { color: C.paper, width: 2.4, once: true });
      c.line(curve([v(-31, 3), v(-16, 13), v(0, 16), v(16, 13), v(31, 3)]), { color: C.white, width: 7, once: true });
      c.line(curve([v(-20, -80), v(6, -83), v(30, -80)]), { color: C.white, width: 6, once: true });
    },
  },
  storehouse: {
    w: 130, h: 120, ox: 62, oy: 90, seed: 1020,
    sketch: [SACK],
    draw(c) {
      groundShadow(c, 0.8);
      const ruffle = curve([v(-9, -58), v(-21, -72), v(-9, -73), v(-2, -80), v(6, -73), v(20, -75), v(10, -58)]);
      c.fill([...SACK], '#D9B98F', { gap: 3.6, wash: 0.5 });
      c.fill(ruffle, '#D9B98F', { gap: 3 });
      c.line(SACK);
      c.line(curve([v(-42, 4), v(0, 20), v(42, 4)]));
      c.line(ruffle, { width: 2.2 });
      c.line(curve([v(-12, -58), v(0, -55), v(13, -58)]), { color: C.berry, width: 4.4, once: true });
      c.line(curve([v(8, -56), v(17, -48), v(14, -42)]), { color: C.berry, width: 2.6, once: true });
      for (const [x, s] of [[-24, -1], [22, 1]]) c.line(curve([v(x, -44), v(x + s * 7, -26), v(x + s * 5, -8)]), { width: 1.4, alpha: 0.45, once: true });
      const patch = [v(12, -20), v(31, -24), v(33, -5), v(14, -2)];
      c.fill(patch, C.wool, { gap: 2.6, wash: 0.65 });
      c.edges(patch, { width: 1.6 });
      patch.forEach((p, i) => {
        for (const t of [0.25, 0.7]) {
          const m = between(p, patch[(i + 1) % 4], t);
          const out = i % 2 ? v(3, 0) : v(0, 3);
          c.line([v(m.x - out.x, m.y - out.y), v(m.x + out.x, m.y + out.y)], { width: 1.2, once: true });
        }
      });
    },
  },
  sleigh: {
    w: 226, h: 196, ox: 108, oy: 124, seed: 1040,
    sketch: [],
    draw(c) {
      const S = 1.32;
      groundShadow(c, S);
      const runner = (x: number): Vec[] => [at(x, -S - 0.35, 0), at(x, S + 0.1, 0), ...curve([at(x, S + 0.1, 0), at(x, S + 0.7, 5), at(x, S + 0.72, 20), at(x, S + 0.4, 25)])];
      // High curled back, open box, then the near sides.
      const [b0, b1] = [at(-S, -S, 28), at(S, -S, 28)];
      const back = [b0, ...curve([b0, v(b0.x - 6, b0.y - 24), v(b0.x + 10, b0.y - 38), v(b0.x + 28, b0.y - 25)]), ...curve([v(b0.x + 28, b0.y - 25), v(b1.x - 22, b1.y - 27), v(b1.x - 2, b1.y - 34), v(b1.x + 10, b1.y - 19), b1])];
      c.fill(back, C.santa, { gap: 3.6, wash: 0.55 });
      c.loop(back);
      const [left, right, top] = boxSides(S, 9, 28);
      c.fill(top, '#6E1F17', { gap: 4, wash: 0.8, angle: 0.4 });
      // The far walls from the inside, so that it looks like something can be put in it.
      const n = S - 0.12;
      c.fill([at(-n, n, 28), at(-n, -n, 28), at(-n, -n, 13), at(-n + 0.25, n - 0.25, 14)], '#B93325', { gap: 3, wash: 0.6 });
      c.fill([at(-n, -n, 28), at(n, -n, 28), at(n - 0.25, -n + 0.25, 14), at(-n, -n, 13)], '#8E2A1F', { gap: 3, wash: 0.7 });
      c.line([at(-n + 0.25, n - 0.25, 14), at(-n, -n, 13), at(n - 0.25, -n + 0.25, 14)], { width: 1.5 });
      c.fill(left, C.santa, { gap: 3.6, wash: 0.55, angle: 0.4 });
      c.fill(right, '#B93325', { gap: 3.6, wash: 0.6, angle: -0.4 });
      for (const side of [top, left, right]) c.edges(side);
      c.line([at(-S, S, 29), at(S, S, 29), at(S, -S, 29)], { color: C.mustard, width: 5, once: true });
      c.line([at(-S, S, 26.5), at(S, S, 26.5), at(S, -S, 26.5)], { width: 1.4, once: true });
      for (const t of [0.2, 0.5, 0.8]) {
        const s = cog(between(left[0], left[1], t).x, between(left[0], left[1], t).y - 9, 6, 5, 0.2);
        c.fill(s, C.mustard, { wash: 0.9, gap: 2 });
        const w = cog(between(right[0], right[1], t).x, between(right[0], right[1], t).y - 9, 6, 5, 0.2);
        c.fill(w, C.mustard, { wash: 0.9, gap: 2 });
      }
      const r = runner(S + 0.12);
      for (const y of [-0.8, 0.8]) c.line([at(S, y, 10), at(S + 0.12, y, 1)], { width: 3.4 });
      c.line(r, { width: 7, once: true });
      c.line(r, { color: C.mustard, width: 3.8, once: true });
    },
  },
};

/** Where the scene places the picture of the toy that a workshop makes. */
export const SHOWCASE = v(-26, -4);

export function buildingPlan(kind: BuildingId, stage: Stage): SpritePlan {
  // Nothing stands quite straight in a bad dream.
  const lean = mood() * 0.15;
  if (kind === 'sawmill') {
    const plan = sawmill(stage);
    return { ...plan, lean, draw: (c, variant) => { plan.draw(c, variant); if (stage !== 'plan') wake(c, kind, stage === 'work'); } };
  }
  const d = DESIGNS[kind];
  return {
    lean: kind === 'sleigh' ? 0 : d.seed % 40 ? lean : -lean,
    w: d.w, h: d.h, ox: d.ox, oy: d.oy, seed: d.seed,
    draw(c, variant) {
      if (stage === 'plan') for (const s of d.sketch) dashed(c, s.length > 24 ? s.filter((_, i) => i % 4 === 0) : s.length > 12 ? s.filter((_, i) => i % 2 === 0) : s);
      else {
        d.draw(c, stage === 'work', variant);
        wake(c, kind, stage === 'work');
      }
    },
  };
}
