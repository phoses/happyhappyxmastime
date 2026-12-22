import type { Vec } from '../../sim/state';
import type { SpritePlan } from '../crayon';
import { mood } from '../../mood';
import { C } from '../palette';
import { deadTree, eyes, grin } from './haunt';

/** A spruce as a stack of drooping skirts, each one a bit crooked. `kind` 0–2 gives different trees. */
export function spruce(kind: number): SpritePlan {
  if (mood() >= 0.55 && kind % 3 !== 2) return deadTree(kind);
  const lean = [-2, 2.5, 0.5][kind % 3];
  const tall = [1, 0.88, 1.12][kind % 3];
  return {
    w: 70, h: 92, ox: 32, oy: 80, seed: 40 + kind * 13,
    draw(c) {
      c.shadow(6, 1, 23, 8);
      const trunk: Vec[] = [{ x: -4, y: 0 }, { x: -3, y: -13 }, { x: 4, y: -13 }, { x: 5, y: 1 }];
      c.fill(trunk, C.wood);
      c.edges(trunk, { width: 2 }, false);
      const skirts: [number, number, number][] = [[24, -9, 27], [18.5, -28, 25], [12.5, -45, 25]];
      for (const [half, y, high] of skirts) {
        const [b, h, l] = [y * tall, high * tall, lean * (-y / 45)];
        // Zigzag hem from left to right, then up to the tip.
        const hem: Vec[] = [];
        for (let i = 0; i <= 6; i++) hem.push({ x: l - half + (half * 2 * i) / 6, y: b + (i % 2 ? 4.5 : 0) - Math.abs(i - 3) * 1.1 });
        const tip = { x: l + lean, y: b - h };
        c.fill([...hem, tip], C.spruce, { gap: 3.4, wash: 0.42, angle: half % 2 ? -1.0 : -0.62 });
        c.edges([tip, hem[0]], {}, false);
        c.edges([hem[6], tip], {}, false);
        c.line(hem, { width: 2.2 });
      }
      // Something lives in there.
      if (mood() >= 0.05 && (kind % 3 === 1 || mood() >= 0.4)) eyes(c, 1, -29 * tall, 4, 6);
      if (mood() >= 0.4) grin(c, 1, -17 * tall, 11, 7);
      // A little snow that somebody remembered at the very end.
      c.line([{ x: lean - 7, y: -55 * tall }, { x: lean - 1, y: -52 * tall }, { x: lean + 4, y: -56 * tall }], { color: C.white, width: 4, once: true });
      c.line([{ x: -15, y: -24 * tall }, { x: -7, y: -20 * tall }], { color: C.white, width: 4, once: true });
    },
  };
}
