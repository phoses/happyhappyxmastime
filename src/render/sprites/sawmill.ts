import type { Vec } from '../../sim/state';
import { oval, type SpritePlan } from '../crayon';
import { C } from '../palette';
import { at, between, dashed, v } from './shapes';

export type Stage = 'plan' | 'rest' | 'work';

const A = 0.82;
const WALL = 27;
const RIDGE = 53;
const TEETH = 11;

function blade(turn: number): Vec[] {
  const out: Vec[] = [];
  for (let i = 0; i < TEETH; i++) {
    const a = ((i + turn) / TEETH) * Math.PI * 2;
    const b = ((i + 0.72 + turn) / TEETH) * Math.PI * 2;
    out.push(v(Math.cos(a) * 19, Math.sin(a) * 19), v(Math.cos(b) * 26, Math.sin(b) * 26));
  }
  // Leaning, and squeezed a little, so that it stands along the ridge.
  return out.map((p) => ({ x: p.x * 0.94 - 4, y: p.y + p.x * 0.24 - RIDGE - 7 }));
}

/** Recognisable from the oversized saw blade alone. (0, 0) is the middle of the footprint. */
export function sawmill(stage: Stage): SpritePlan {
  return {
    w: 160, h: 146, ox: 76, oy: 102, seed: 810,
    draw(c, variant) {
      const left = [at(-A, A, 0), at(A, A, 0), at(A, A, WALL), at(-A, A, WALL)];
      const right = [at(A, A, 0), at(A, -A, 0), at(A, -A, WALL), at(A, 0, RIDGE), at(A, A, WALL)];
      const E = 0.98; // the roof reaches past the walls
      const roof = [at(-E, 0, RIDGE + 1), at(E + 0.04, 0, RIDGE + 1), at(E + 0.04, E, WALL - 4), at(-E, E, WALL - 4)];
      const saw = blade(stage === 'work' ? variant / 3 : 0.1);

      if (stage === 'plan') {
        for (const shape of [left, right, roof, saw]) dashed(c, shape);
        return;
      }

      c.fill([at(-0.7, 1.15, 0), at(1.05, 1.15, 0), at(1.3, 0.9, 0), at(1.3, -0.75, 0), at(0.6, -0.9, 0)], C.shadow, { gap: 4.5, wash: 0.55, angle: -0.3, paper: false });
      c.fill(left, C.wood, { gap: 3.4, wash: 0.45, angle: 0.46 });
      c.fill(right, '#9C6236', { gap: 3, wash: 0.55, angle: -0.46 });
      // Boards, not quite level.
      for (const z of [9, 18]) {
        c.line([at(-A, A, z), at(A, A, z + 0.8)], { width: 1.3, alpha: 0.55, once: true });
        c.line([at(A, A, z), at(A, -A, z - 0.6)], { width: 1.3, alpha: 0.55, once: true });
      }
      c.edges(left);
      c.edges(right);
      const door = [at(A, 0.28, 0), at(A, -0.3, 0), at(A, -0.3, 19), at(A, -0.02, 23), at(A, 0.28, 19)];
      c.fill(door, '#6B4326', { gap: 2.6, wash: 0.7 });
      c.edges(door, { width: 1.9 });
      c.dot(at(A, 0.14, 9).x, at(A, 0.14, 9).y, 1.4, C.mustard);
      const pane = [at(-0.5, A, 8), at(-0.02, A, 8), at(-0.02, A, 20), at(-0.5, A, 20)];
      c.fill(pane, C.mustard, { gap: 2.2, wash: stage === 'work' ? 0.85 : 0.5 });
      c.edges(pane, { width: 1.9 });
      c.edges([between(pane[0], pane[1], 0.5), between(pane[3], pane[2], 0.5)], { width: 1.3 }, false);
      c.edges([between(pane[0], pane[3], 0.5), between(pane[1], pane[2], 0.5)], { width: 1.3 }, false);

      c.fill(saw, C.tin, { gap: 3, wash: 0.5, angle: -0.8 });
      c.edges(saw, { width: 2 });
      const hub = oval(-4, -RIDGE - 7, 6.5, 7);
      c.fill(hub, C.mustard, { gap: 2.2 });
      c.loop(hub, { width: 1.8 });

      c.fill(roof, '#D9A066', { gap: 3.6, wash: 0.35, angle: 1.0 });
      for (const t of [0.33, 0.67]) c.line([between(roof[0], roof[3], t), between(roof[1], roof[2], t)], { width: 1.4, alpha: 0.5, once: true });
      c.edges(roof);
      // Snow left on the ridge.
      c.line([between(roof[0], roof[1], 0.04), between(roof[0], roof[1], 0.3)], { color: C.white, width: 5.5, once: true });
      c.line([between(roof[0], roof[1], 0.72), between(roof[0], roof[1], 0.97)], { color: C.white, width: 5.5, once: true });

      // Logs waiting by the wall.
      for (const [x, y] of [[-37, 24], [-28, 28.5], [-33, 17.5]]) {
        const end = oval(x, y, 5.2, 5.6);
        c.fill(end, '#E3B983', { gap: 2.2 });
        c.loop(end, { width: 1.9 });
        c.loop(oval(x, y, 2.1), { width: 1.1, once: true });
      }
      if (stage === 'work') {
        const dust = [[24, -66], [31, -58], [28, -74], [37, -69], [20, -79], [40, -60]];
        dust.forEach(([x, y], i) => c.dot(x + ((variant * 5 + i * 3) % 7), y + ((variant * 4 + i * 5) % 9), 1.3 + (i % 2) * 0.6, C.mustard));
      }
    },
  };
}
