import type { ItemId, ToyId } from '../../data/items';
import type { Dream } from '../../mood';
import type { Vec } from '../../sim/state';
import { curve, oval, type Crayon, type SpritePlan } from '../crayon';
import { C, EMBER, GLOW, TOOTH, VOID } from '../palette';
import { cog, v } from './shapes';

const quad = (...p: number[]): Vec[] => Array.from({ length: p.length / 2 }, (_, i) => v(p[i * 2], p[i * 2 + 1]));
const PALE_WOOD = '#E3B983';

function piece(c: Crayon, shape: Vec[], color: string, round = false, width = 1.7): void {
  c.fill(shape, color, { gap: 2.2, wash: 0.6 });
  if (round) c.loop(shape, { width });
  else c.edges(shape, { width });
}

/** Each one fits in a 20 px square and must be recognisable from its outline alone. */
const DRAW: Record<ItemId, (c: Crayon) => void> = {
  wood(c) {
    piece(c, quad(-9, -3.5, 5, -5.5, 5, 4, -9, 5.5), C.wood);
    piece(c, oval(5.5, -0.7, 3.8, 5), PALE_WOOD, true);
    c.loop(oval(5.5, -0.7, 1.4, 2), { width: 1, once: true });
  },
  ore(c) {
    piece(c, quad(-9, 5, -7, -4, 0, -8.5, 7, -4, 9, 5, 1, 8), C.tin);
    c.dot(-2, -1, 1.4, C.mustard); c.dot(3, 3, 1.4, C.mustard); c.dot(-4, 4, 1.1, C.mustard);
  },
  wool(c) {
    piece(c, curve(quad(-9, 3, -8, -4, -2, -8, 5, -6, 9, 0, 7, 6, 0, 7, -6, 7), true), C.white, true);
    c.line(curve(quad(-4, 2, -1, -3, 3, 1, -1, 4)), { color: '#A9C3D8', width: 1.6, once: true });
  },
  berry(c) {
    for (const [x, y] of [[-4.2, 3.5], [4.2, 3.5], [0, -3]]) piece(c, oval(x, y, 4), C.berry, true, 1.4);
    piece(c, curve(quad(1, -6, 5, -10, 9, -7, 5, -4), true), C.spruce, true, 1.3);
  },
  plank(c) {
    piece(c, quad(-9.5, 3, 5, -7.5, 9.5, -3, -5, 7.5), PALE_WOOD);
    c.line(quad(-5, 3, 5, -4), { width: 0.9, alpha: 0.6, once: true });
  },
  tin(c) {
    piece(c, quad(-9.5, 6, -6, -2, 6, -2, 9.5, 6), C.tin);
    piece(c, quad(-6, -2, -3.5, -6, 4, -6, 6, -2), '#C3CAD4', false, 1.4);
  },
  cloth(c) {
    piece(c, quad(-8, -6, 7, -7, 8, 6, -7, 7), C.wool);
    c.line(quad(-7.5, 0.5, 7.5, -0.5), { width: 1.2, once: true });
    for (const x of [-4, 0, 4]) c.line(quad(x, 3, x + 1.5, 3), { color: C.white, width: 1.4, once: true });
  },
  paint(c) {
    piece(c, quad(-7, -4, 7, -4, 5.2, 8, -5.2, 8), C.tin);
    c.fill(curve(quad(-8, -6, 0, -8.5, 8, -6, 7, -3, 4, 2, 2, -2, -1, 5, -4, -2, -7, -2), true), C.berry, { gap: 1.8, wash: 0.85 });
    c.line(curve(quad(-7.5, -6, 0, -8.5, 7.5, -6)), { width: 1.6 });
  },
  cog(c) {
    piece(c, cog(0, 0, 9.5, 7, 0.1), C.tin, false, 1.5);
    piece(c, oval(0, 0, 2.8), C.paper, true, 1.4);
  },
  gloom(c) {
    piece(c, curve(quad(-9, 5, -7, -2, -2, -4, 1, -9.5, 4, -3, 9, 1, 8, 7, 0, 8.5), true), '!#4A3A5E', true);
    c.dot(-2.6, 1.6, 1.7, GLOW); c.dot(3, 1.6, 1.7, GLOW);
    c.dot(-2.6, 1.8, 0.6, VOID); c.dot(3, 1.8, 0.6, VOID);
  },
  dread(c) {
    piece(c, curve(quad(-7, 2, -5, -3, -2.6, -5, 2.6, -5, 5, -3, 7, 2, 5, 8, -5, 8), true), '!#7A4BB0', true);
    piece(c, quad(-2.6, -9.5, 2.6, -9.5, 2.6, -5, -2.6, -5), PALE_WOOD, false, 1.3);
    c.dot(-2.4, 1, 1.4, TOOTH); c.dot(2.4, 1, 1.4, TOOTH);
    c.line(curve(quad(-2, 5, 0, 3.8, 2, 5)), { color: TOOTH, width: 1.3, once: true });
  },
  spider(c) {
    for (const s of [-1, 1]) for (const [y, up] of [[-3, -8], [0, -4], [3, 1], [5, 6]]) c.line(quad(s * 4, y, s * 8, up - 1, s * 10.5, up + 5), { width: 1.7, once: true });
    piece(c, oval(0, 1.5, 6.6, 6), '!#6E5A7E', true);
    for (const [x, y, r] of [[-2.6, -0.4, 2], [2.6, -0.4, 2], [0, -3.2, 1.3]]) { c.dot(x, y, r, GLOW); c.dot(x, y, r * 0.4, VOID); }
    bite(c, -2.6, 2.6, 3, 2, 2.6);
  },
  doll(c) {
    c.fill(curve(quad(-8.5, 6, -9, -4, -4, -9.5, 4, -9.5, 9, -4, 8.5, 6), true), VOID, { wash: 0.9, gap: 1.8 });
    piece(c, oval(0, 0, 6.6, 7), '!#F3E7DC', true);
    for (const x of [-2.7, 2.7]) c.fill(oval(x, -0.4, 1.9, 2.3), VOID, { wash: 1, gap: 1, paper: false });
    c.dot(-2.7, -0.2, 0.7, EMBER); c.dot(2.7, -0.2, 0.7, EMBER);
    c.dot(0, 4, 1.2, C.santa);
    c.line(quad(1, -6.6, 2.6, -4, 1.6, -3, 4.4, -1), { width: 0.9, once: true });
    piece(c, quad(-6, 9.5, 0, 6.6, 6, 9.5), C.wool, false, 1.2);
  },
  jack(c) {
    piece(c, quad(-4.5, -1, 4.5, -1, 6.5, 3, 4, 9.5, -4, 9.5, -6.5, 3), '!#7B4E63', false);
    c.line(quad(0, 1.4, 0, 7.6), { color: C.mustard, width: 1.5, once: true });
    c.line(quad(-2, 3.4, 2, 3.4), { color: C.mustard, width: 1.5, once: true });
    c.line(quad(0, -1, -2, -2.4, 2, -3.4, -1, -4.6), { width: 1.4, once: true });
    piece(c, oval(0, -6.4, 3.8, 3.4), '!#F3E7DC', true, 1.3);
    piece(c, quad(-3.8, -8, 0, -9, -6.6, -10), C.berry, false, 0.9);
    piece(c, quad(3.8, -8, 0, -9, 6.6, -10), C.spruce, false, 0.9);
    c.dot(-1.4, -6.8, 0.9, VOID); c.dot(1.4, -6.8, 0.9, VOID);
    c.line(curve(quad(-2, -5, 0, -4, 2, -5)), { color: C.santa, width: 1.2, once: true });
  },
  heart(c) {
    piece(c, curve(quad(0, 9, -8, 1, -8.5, -5, -4, -8, 0, -4, 4, -8, 8.5, -5, 8, 1), true), C.santa, true);
    c.fill(quad(-1, -4, 7, -5, 7, 1, 1, 6), C.tin, { gap: 1.8, wash: 0.8 });
    for (const [x, y] of [[1.4, -2.4], [6, -3.2], [5.4, 1], [1.6, 4]]) c.dot(x, y, 0.8);
    c.line(quad(-7, -1, -4.6, -1, -3.4, -4, -2, 2.4, -1, -1), { color: TOOTH, width: 1.4, once: true });
    c.line(quad(-3, -7, -4, -10), { width: 2, once: true });
  },
  top(c) {
    piece(c, curve(quad(-9.5, -3, 0, -5.5, 9.5, -3, 6, 3, 0, 9.5, -6, 3), true), C.spruce, true);
    c.fill(quad(-8.6, -1, 8.6, -1, 6, 2.6, -6, 2.6), C.mustard, { gap: 1.8, wash: 0.85 });
    c.line(quad(0, -4.5, 0, -9.5), { width: 2.4 });
    c.dot(0, -9.5, 1.7, C.berry);
  },
  teddy(c) {
    for (const x of [-6, 6]) piece(c, oval(x, -6, 3.2), C.wood, true, 1.4);
    piece(c, oval(0, 0.5, 8.6, 7.8), C.wood, true);
    c.fill(oval(0, 3.6, 3.8, 3), PALE_WOOD, { gap: 1.6, wash: 0.8 });
    c.dot(-3.2, -1.2, 1.2);
    // One button eye.
    piece(c, oval(3.4, -1.3, 2), C.mustard, true, 1);
    c.dot(3.4, -1.3, 0.6);
    c.dot(0, 2.6, 1.2);
  },
  train(c) {
    piece(c, quad(0, -8, 9, -8, 9, 4, 0, 4), C.ice);
    piece(c, quad(-9.5, -3, 0, -3, 0, 4, -9.5, 4), C.mustard);
    piece(c, quad(-7.5, -8, -3.5, -8, -4.2, -3, -6.8, -3), C.berry, false, 1.3);
    piece(c, quad(2.8, -5.8, 6.4, -5.8, 6.4, -2.4, 2.8, -2.4), C.paper, false, 1.1);
    for (const x of [-5.6, 4.6]) { piece(c, oval(x, 5.5, 3.1), C.wood, true, 1.4); c.dot(x, 5.5, 0.8); }
    c.dot(-7.6, -0.4, 0.8);
    c.line(curve(quad(-8.8, 1.6, -7.4, 2.6, -5.8, 1.8)), { width: 1, once: true });
  },
  musicbox(c) {
    piece(c, quad(-8.5, 1, 8.5, 1, 7.6, 9, -7.6, 9), C.wool);
    piece(c, quad(0, -9.5, 4.8, -1, -4.8, -1), C.spruce, false, 1.4);
    c.dot(-1.2, -3.4, 0.6); c.dot(1.4, -3.4, 0.6);
    c.line(quad(8.5, 5, 11, 5, 11, 2), { width: 1.4, once: true });
  },
  robot(c) {
    piece(c, quad(-6, -9, 6, -9, 6, -2, -6, -2), C.tin);
    piece(c, quad(-7.5, -2, 7.5, -2, 6.5, 8.5, -6.5, 8.5), C.ice);
    c.dot(-2.6, -5.6, 1.1); c.dot(2.6, -5.6, 1.1);
    c.fill(curve(quad(0, 6, -3.4, 2.2, -1.6, 0.4, 0, 1.8, 1.6, 0.4, 3.4, 2.2), true), C.wool, { gap: 1.4, wash: 1 });
  },
};

/** One staring eye. */
function stare(c: Crayon, x: number, y: number, r: number, color = '!#7A2E66'): void {
  piece(c, oval(x, y, r), TOOTH, true, 1.1);
  c.dot(x, y, r * 0.55, color);
  c.dot(x, y, r * 0.25, VOID);
}
/** A row of teeth hanging from a line. */
function bite(c: Crayon, x0: number, x1: number, y: number, n: number, long: number): void {
  const step = (x1 - x0) / n;
  c.fill([v(x0 - 0.6, y - 0.8), v(x1 + 0.6, y - 0.8), v(x1, y + long), v(x0, y + long)], VOID, { wash: 1, gap: 1.2, paper: false });
  for (let i = 0; i < n; i++) c.fill([v(x0 + i * step, y - 0.6), v(x0 + (i + 1) * step, y - 0.6), v(x0 + (i + 0.5) * step, y + long)], TOOTH, { wash: 1, gap: 0.9, paper: false });
}

/** What goes wrong with an ordinary toy: a little at first, then everything. */
const TWIST: Partial<Record<ToyId, (c: Crayon, all: boolean) => void>> = {
  top(c, all) {
    stare(c, 0, all ? -2 : 0.6, 3.6, all ? EMBER : undefined);
    if (all) bite(c, -5, 5, 3, 5, 3.4);
  },
  teddy(c, all) {
    stare(c, 0, -5, 2.4, all ? EMBER : undefined);
    if (!all) return;
    stare(c, -3.4, -0.8, 2, EMBER);
    bite(c, -5, 5, 2.6, 6, 3.8);
  },
  train(c, all) {
    bite(c, -9.2, -1, 0.6, all ? 6 : 4, all ? 3.6 : 2.4);
    stare(c, 4.6, -4, 2.6, all ? EMBER : undefined);
  },
  musicbox(c, all) {
    c.dot(-1.2, -3.4, 1.3, all ? EMBER : GLOW);
    c.dot(1.4, -3.4, 1.3, all ? EMBER : GLOW);
    for (const x of [-3, 3]) c.line(quad(x, 1.4, x + 0.4, all ? 8 : 5), { color: '!#3E5E8E', width: 1.5, once: true });
    if (all) bite(c, -5.5, 5.5, 3.4, 6, 3.6);
  },
  robot(c, all) {
    c.dot(2.6, -5.6, 2.1, EMBER);
    if (!all) return;
    c.dot(-2.6, -5.6, 2.1, EMBER);
    bite(c, -4.6, 4.6, -2.6, 5, 3);
    c.line(quad(-6, 3, -2, 6, -5, 8), { width: 1.2, once: true });
  },
};

export const itemPlan = (item: ItemId, stage: Dream): SpritePlan => ({
  w: 28, h: 28, ox: 14, oy: 14, seed: 500 + item.length * 7 + item.charCodeAt(0),
  plain: true,
  draw: (c) => {
    DRAW[item](c);
    if (stage > 0) TWIST[item as ToyId]?.(c, stage === 2);
  },
});
