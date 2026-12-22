import { curve, oval, type SpritePlan } from '../crayon';
import { mood } from '../../mood';
import { C, EMBER, GLOW, VOID } from '../palette';
import { grin } from './haunt';
import { v } from './shapes';

export type SantaPose = 'stand' | 'walk' | 'sit' | 'fly';

/** Shaped like a pear, with one big scribble of a beard. (0, 0) is between the boots. */
export function santa(pose: SantaPose, drawing: number): SpritePlan {
  return {
    w: 84, h: 108, ox: 42, oy: 96, seed: 700,
    draw(c) {
      const step = pose === 'walk' ? [6, 0, -6, 0][drawing % 4] : 0;
      const b = pose === 'sit' ? 9 : pose === 'walk' ? [0, -3.5, 0, -3.5][drawing % 4] : 0;
      const sway = pose === 'walk' ? [1.5, -1, -1.5, 1][drawing % 4] : 0;
      if (pose !== 'fly') c.shadow(5, 1, 21, 7);
      for (const s of [-1, 1]) {
        const boot = pose === 'sit'
          ? curve([v(s * 5, -6), v(s * 13, -8), v(s * 21, -6), v(s * 21, 2), v(s * 14, 2), v(s * 6, 1)], true)
          : curve([v(s * 5 - 4, -10 + b), v(s * 5 + 4, -10 + b), v(s * 5 + 5 + step * s, -3), v(s * 5 + 9 + step * s, 1), v(s * 5 - 4 + step * s, 1)], true);
        c.fill(boot, C.pencil, { gap: 2.2, wash: 0.8 });
        c.loop(boot, { width: 1.8 });
      }
      const body = curve([v(0, -52 + b), v(11, -46 + b), v(18, -30 + b), v(21, -15 + b), v(13, -6 + b), v(0, -4 + b), v(-13, -6 + b), v(-21, -15 + b), v(-18, -30 + b), v(-11, -46 + b)], true);
      c.fill(body, C.santa, { gap: 3.2, wash: 0.6 });
      c.loop(body);
      c.line(curve([v(-19, -10 + b), v(0, -5 + b), v(19, -10 + b)]), { color: C.white, width: 5.5, once: true });
      for (const s of [-1, 1]) {
        const hand = pose === 'sit' ? v(s * 11, -15 + b) : v(s * 25 - step * 0.4, -20 + b + sway * s);
        const arm = curve([v(s * 12, -39 + b), v(s * 22, -31 + b), hand]);
        c.line(arm, { width: 11, once: true });
        c.line(arm, { color: C.santa, width: 7.5, once: true });
        const mitten = oval(hand.x, hand.y + 2, 4.8, 5.2);
        c.fill(mitten, C.spruce, { gap: 2.2, wash: 0.7 });
        c.loop(mitten, { width: 1.8 });
      }
      const h = -55 + b;
      const face = oval(0, h, 12, 11);
      c.fill(face, C.skin, { gap: 2.8, wash: 0.65 });
      c.loop(face, { width: 2 });
      const beard = curve([v(-13, h - 1), v(-8, h + 4), v(0, h + 3.5), v(8, h + 4), v(13, h - 1), v(16, h + 14), v(10, h + 27), v(sway, h + 34), v(-10, h + 27), v(-16, h + 14)], true);
      c.fill(beard, C.white, { wash: 0.95 });
      c.line(curve([v(-10, h + 9), v(-3, h + 15), v(-9, h + 20), v(0, h + 22), v(-2, h + 11), v(8, h + 12), v(3, h + 20), v(9, h + 21), v(1, h + 28)]), { color: C.shadow, width: 2.2, alpha: 0.65, once: true });
      c.loop(beard, { width: 2.1 });
      for (const s of [-1, 1]) c.fill(oval(s * 7.5, h + 0.5, 3, 2.2), C.wool, { gap: 1.6, wash: 0.8, paper: false });
      const nose = oval(0, h + 0.5, 3.4, 3);
      c.fill(nose, '#E89A8C', { gap: 1.6, wash: 0.8 });
      c.loop(nose, { width: 1.5 });
      if (pose === 'sit') for (const s of [-1, 1]) c.line([v(s * 6 - 2, h - 3.5 - s), v(s * 6 + 2, h - 3.5 + s)], { width: 1.7, once: true });
      else if (mood() >= 0.4) for (const s of [-1, 1]) { c.dot(s * 5, h - 3.5, 2.8, mood() >= 0.8 ? EMBER : GLOW); c.dot(s * 5, h - 3.5, 1, VOID); }
      else { c.dot(-5, h - 3.5, 1.5); c.dot(5, h - 3.5, 1.5); }
      if (mood() >= 0.8) grin(c, 0, h + 9, 11, 8);
      // By now even the nightmares are afraid of him.
      if (mood() >= 0.6) for (const s of [-1, 1]) {
        const horn = [...curve([v(s * 8, h - 12), v(s * 20, h - 18), v(s * 23, h - 34)]), ...curve([v(s * 23, h - 34), v(s * 15, h - 25), v(s * 5, h - 18)])];
        c.fill(horn, '#8A7A6A', { gap: 2, wash: 0.8 });
        c.loop(horn, { width: 1.9 });
      }
      const hat = [...curve([v(-12, h - 9), v(-9, h - 20), v(2, h - 30), v(14, h - 28 + sway), v(20, h - 19 + sway)]), ...curve([v(20, h - 19 + sway), v(12, h - 21), v(12, h - 9)])];
      c.fill(hat, C.santa, { gap: 2.8, wash: 0.6 });
      c.loop(hat, { width: 2.1 });
      const brim = curve([v(-14, h - 9), v(0, h - 11.5), v(14, h - 9)]);
      c.line(brim, { width: 9, once: true });
      c.line(brim, { color: C.white, width: 6, once: true });
      const bobble = oval(21, h - 16 + sway, 4.6);
      c.fill(bobble, C.white, { wash: 0.9 });
      c.loop(bobble, { width: 1.8 });
    },
  };
}
