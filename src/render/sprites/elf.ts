import type { Vec } from '../../sim/state';
import { curve, oval, type Crayon, type SpritePlan } from '../crayon';
import { mood } from '../../mood';
import { C, EMBER, GLOW, TOOTH, VOID } from '../palette';
import { v } from './shapes';

export type Hat = 'idle' | 'builder' | 'gatherer' | 'carrier';
export type Pose = 'stand' | 'walk' | 'work' | 'carry' | 'hold' | 'sleep';
export const WALK_DRAWINGS = 4;
export const LOOKS = 4;

const HAT_COLORS: Record<Hat, string> = { idle: '#CFCBD2', builder: C.mustard, gatherer: C.spruce, carrier: C.ice };

function hat(c: Crayon, kind: Hat, y: number, trail: number): void {
  const color = HAT_COLORS[kind];
  if (kind === 'builder') {
    // Folded from newspaper: a boat upside down.
    const boat = [v(-13, y + 1), v(-9, y - 7), v(-1, y - 17), v(8, y - 7), v(13, y + 1)];
    c.fill(boat, color, { gap: 2.6 });
    c.edges(boat);
    c.edges([v(-9, y - 7), v(8, y - 7)], { width: 1.6 }, false);
    return;
  }
  const shapes: Record<Exclude<Hat, 'builder'>, Vec[]> = {
    // Falls over one eye.
    idle: curve([v(-11, y + 2), v(-9, y - 6), v(0, y - 11), v(10, y - 7), v(17, y + 2 + trail), v(18, y + 8 + trail), v(12, y + 3), v(10, y + 3)]),
    gatherer: [v(-11, y + 1), ...curve([v(-10, y), v(-5, y - 12), v(-2 + trail, y - 27)]), v(1 + trail, y - 26), ...curve([v(1 + trail, y - 26), v(6, y - 11), v(11, y + 1)])],
    carrier: [v(-11, y + 1), ...curve([v(-10, y), v(-6, y - 10), v(2 - trail, y - 18)]), ...curve([v(2 - trail, y - 18), v(8, y - 9), v(11, y + 1)])],
  };
  const shape = shapes[kind];
  c.fill(shape, color, { gap: 2.6 });
  c.loop(shape, { width: 2.1 });
  const brim = curve([v(-12, y + 1), v(0, y + 3), v(12, y + 1)]);
  c.line(brim, { color: C.white, width: 4.5, once: true });
  c.line(brim, { width: 1.4, once: true });
  if (kind === 'carrier') {
    const bobble = oval(3 - trail, y - 20, 4);
    c.fill(bobble, C.white);
    c.loop(bobble, { width: 1.8 });
  }
}

/** About one tile tall, and half of that is head. (0, 0) is between the feet. */
export function elf(kind: Hat, pose: Pose, drawing: number, look: number): SpritePlan {
  const moving = pose === 'walk' || pose === 'carry';
  const arms = pose === 'carry' || pose === 'hold' ? 'up' : pose === 'work' ? 'work' : 'down';
  return {
    w: 64, h: 84, ox: 32, oy: 74, seed: 300 + look * 17,
    draw(c) {
      const step = moving ? [5, 0, -5, 0][drawing % 4] : 0;
      const hop = moving ? [0, 3.5, 0, 3.5][drawing % 4] : pose === 'work' ? [0, 2, 0, 1][drawing % 4] : 0;
      const trail = moving ? [2, -2, 1, -2][drawing % 4] : 0;
      c.shadow(3, 1, 11, 4);
      // Stick legs with pointy shoes.
      for (const side of [-1, 1]) {
        const foot = v(side * 4 + step * side, side * step > 0 ? -hop - 1 : -hop * 0.4);
        c.line([v(side * 3, -11 - hop), foot, v(foot.x + 5, foot.y - 1.5)], { width: 2.4 });
      }
      // The tunic matches the hat, so the job is readable from far away.
      const b = -hop;
      const tunic = [v(-4, -20 + b), v(4, -20 + b), v(8, -8 + b), v(3, -9.5 + b), v(0, -7 + b), v(-3, -9.5 + b), v(-8, -8 + b)];
      c.fill(tunic, HAT_COLORS[kind], { gap: 2.4 });
      c.edges(tunic, { width: 2 });
      const hands: [Vec, Vec, Vec][] = arms === 'up'
        ? [[v(-5, -18 + b), v(-14, -26 + b), v(-12, -45 + b)], [v(5, -18 + b), v(14, -26 + b), v(12, -45 + b)]]
        : arms === 'work'
          ? [[v(-5, -18 + b), v(-13, -20 + b), v(-15, -27 + b + hop * 3)], [v(5, -18 + b), v(13, -17 + b), v(18, -22 + b + hop * 4)]]
          : [[v(-5, -18 + b), v(-10, -14 + b), v(-12 - step * 0.4, -10 + b)], [v(5, -18 + b), v(10, -14 + b), v(12 - step * 0.4, -10 + b)]];
      for (const arm of hands) {
        c.line(curve(arm), { width: 2 });
        const mitten = oval(arm[2].x, arm[2].y, 2.3);
        c.fill(mitten, C.skin, { gap: 1.6, wash: 0.8 });
        c.loop(mitten, { width: 1.3, once: true });
      }
      // Head: wider than tall, with big ears that stick out.
      const h = -30 + b;
      for (const side of [-1, 1]) {
        // Soft leaf shapes, a bit too big for the head.
        const ear = curve([v(side * 9, h - 4), v(side * 15, h - 7.5), v(side * 21.5, h - 6 + trail * 0.5), v(side * 17.5, h + 1.5), v(side * 10, h + 5)]);
        c.fill(ear, C.skin, { gap: 2.4, wash: 0.65 });
        c.fill(oval(side * 14.5, h - 1.6, 3, 1.6, side * -0.25), C.wool, { gap: 1.5, wash: 0.6, paper: false });
        c.line(ear, { width: 1.8 });
      }
      const head = curve([v(0, h - 11), v(9, h - 8), v(12.5, h), v(8, h + 8), v(0, h + 10), v(-8, h + 8), v(-12.5, h), v(-9, h - 8)], true);
      c.fill(head, C.skin, { gap: 3, wash: 0.65 });
      for (const side of [-1, 1]) c.fill(oval(side * 7.5, h + 3.5, 3, 2.2), C.wool, { gap: 1.6, wash: 0.75, paper: false });
      c.loop(head, { width: 2.1 });
      if (pose === 'sleep') for (const x of [-4, 4]) c.line(curve([v(x - 2, h), v(x, h + 1.2), v(x + 2, h)]), { width: 1.6, once: true });
      else if (mood() >= 0.75) for (const x of [-4, 4]) { c.fill(oval(x, h, 3.2, 3.6), VOID, { wash: 1, gap: 1.4, paper: false }); c.dot(x, h + 0.4, 1.3, EMBER); }
      else if (mood() >= 0.3) for (const x of [-4, 4]) { c.dot(x, h, 2.5, GLOW); c.dot(x, h, 0.9, VOID); }
      else { c.dot(-4, h, 1.5); c.dot(4, h, 1.5); }
      if (mood() >= 0.5) {
        const smile = curve([v(-6.5, h + 3.5), v(0, h + 6), v(6.5, h + 3.5)]);
        c.line(smile, { width: 1.8, once: true });
        for (const x of [-4, -1.4, 1.4, 4]) c.fill([v(x - 1.2, h + 5), v(x + 1.2, h + 5), v(x, h + 8.4)], TOOTH, { wash: 1, gap: 1, paper: false });
      } else c.line(curve([v(-2.5, h + 4.5), v(0, h + 6), v(3, h + 4)]), { width: 1.6, once: true });
      // One small thing of their own.
      if (look === 0) for (const [x, y] of [[-7, 1], [-5.5, 2.6], [6, 1.2], [7.6, 2.4]]) c.dot(x, h + y, 0.55, C.wood);
      if (look === 1) {
        for (const x of [-4, 4]) c.loop(oval(x, h, 3.7), { width: 1.4, once: true });
        c.line([v(-0.6, h), v(0.6, h)], { width: 1.4, once: true });
      }
      if (look === 2 && mood() < 0.5) {
        c.fill([v(-2, h + 5), v(2.4, h + 5), v(1.6, h + 8), v(-1.4, h + 8)], C.white, { wash: 1 });
        c.edges([v(-3, h + 5), v(3, h + 5)], { width: 1.4 }, false);
        c.dot(0.4, h + 6.6, 0.9);
      }
      if (look === 3) {
        c.line(curve([v(-7, h + 10), v(0, h + 12.5), v(7, h + 10)]), { color: C.berry, width: 4.5, once: true });
        c.line(curve([v(5, h + 11), v(8, h + 15), v(7, h + 20)]), { color: C.berry, width: 3.6, once: true });
      }
      hat(c, kind, h - 7, trail);
    },
  };
}
