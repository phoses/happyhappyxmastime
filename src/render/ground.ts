import type { GameState, Terrain, Vec } from '../sim/state';
import { Crayon, curve, random, type Sprite } from './crayon';
import { toScreen } from './iso';
import { mood, tint } from '../mood';
import { eyes } from './sprites/haunt';
import { C } from './palette';

const SCALE = 1.5;
let kept: { level: number; sprite: Sprite } | undefined;

/** Rounded outlines of all patches of one kind of ground. */
function shores(s: GameState, kind: Terrain): Vec[][] {
  const is = (x: number, y: number): boolean => x >= 0 && y >= 0 && x < s.width && y < s.height && s.tiles[y * s.width + x].terrain === kind;
  // Every tile edge on the border, keyed by the corner where it starts. Walking them in order gives the outline.
  const edges = new Map<string, Vec[]>();
  const add = (ax: number, ay: number, bx: number, by: number): void => {
    const key = `${ax},${ay}`;
    edges.set(key, [...(edges.get(key) ?? []), { x: bx, y: by }]);
  };
  for (let y = 0; y < s.height; y++) {
    for (let x = 0; x < s.width; x++) {
      if (!is(x, y)) continue;
      if (!is(x, y - 1)) add(x, y, x + 1, y);
      if (!is(x + 1, y)) add(x + 1, y, x + 1, y + 1);
      if (!is(x, y + 1)) add(x + 1, y + 1, x, y + 1);
      if (!is(x - 1, y)) add(x, y + 1, x, y);
    }
  }
  const out: Vec[][] = [];
  for (;;) {
    const start = [...edges.keys()][0];
    if (start === undefined) return out;
    const middles: Vec[] = [];
    let at = start;
    do {
      const next = edges.get(at)!.pop()!;
      if (!edges.get(at)!.length) edges.delete(at);
      const [x, y] = at.split(',').map(Number);
      middles.push(toScreen((x + next.x) / 2, (y + next.y) / 2));
      at = `${next.x},${next.y}`;
    } while (at !== start);
    // Every other point is enough, and leaves out the stairs.
    out.push(curve(middles.length > 12 ? middles.filter((_, i) => i % 2 === 0) : middles, true));
  }
}

/** The sheet of snow. Drawn once per level, because nothing on it moves; paths are added on top. */
export function ground(s: GameState): Sprite {
  if (kept?.level === s.level) return kept.sprite;
  const PAD = 24;
  const [w, h] = [(s.width + s.height) * 32 + PAD * 2, (s.width + s.height) * 16 + PAD * 2];
  const [ox, oy] = [s.height * 32 + PAD, PAD];
  const canvas = document.createElement('canvas');
  canvas.width = w * SCALE;
  canvas.height = h * SCALE;
  const g = canvas.getContext('2d')!;
  g.setTransform(SCALE, 0, 0, SCALE, ox * SCALE, oy * SCALE);
  const sheet = [toScreen(0, 0), toScreen(s.width, 0), toScreen(s.width, s.height), toScreen(0, s.height)];
  const trace = (dx: number, dy: number): void => {
    g.beginPath();
    for (const p of sheet) g.lineTo(p.x + dx, p.y + dy);
    g.closePath();
  };
  g.fillStyle = tint('#D9D0BA');
  trace(6, 9);
  g.fill();
  g.fillStyle = tint(C.paper);
  trace(0, 0);
  g.fill();

  const c = new Crayon(g, SCALE, 9 + s.level, 0);
  for (const shape of shores(s, 'deep')) c.fill(shape, '#DCE7EF', { gap: 4, paper: false });
  for (const shape of shores(s, 'lake')) {
    c.fill(shape, mood() >= 0.8 ? '!#3A1220' : mood() >= 0.3 ? '#5E8AA8' : C.ice, { gap: 4, wash: 0.55 + mood() * 0.3 });
    c.loop(shape, { width: 2.4 });
  }
  for (let y = 0; y < s.height; y++) {
    for (let x = 0; x < s.width; x++) {
      const t = s.tiles[y * s.width + x].terrain;
      const p = toScreen(x + 0.5, y + 0.5);
      if (t === 'lake' && (x * 7 + y * 13) % 9 === 0) {
        c.line([{ x: p.x - 13, y: p.y + 2 }, { x: p.x - 2, y: p.y - 3 }, { x: p.x + 12, y: p.y - 1 }], { color: C.white, width: 2.4, once: true });
      } else if (t === 'deep') {
        c.line([{ x: p.x - 12, y: p.y + 2 }, { x: p.x - 5, y: p.y - 4 }, { x: p.x + 1, y: p.y + 1 }, { x: p.x + 7, y: p.y - 4 }, { x: p.x + 13, y: p.y + 2 }], { color: '#A9C3D8', width: 2.2, once: true });
      }
    }
  }
  // A few drifts, so that the snow is not just empty paper.
  const r = random(s.level * 77);
  for (let i = 0; i < 26; i++) {
    const p = toScreen(1.5 + r() * (s.width - 3), 1.5 + r() * (s.height - 3));
    const half = 9 + r() * 12;
    c.line([{ x: p.x - half, y: p.y }, { x: p.x - half * 0.2, y: p.y - 4 - r() * 2 }, { x: p.x + half, y: p.y + 1 }], { color: C.shadow, width: 3, once: true });
  }
  // The dream seeps in: spirals nobody drew, cracks, and things under the ice.
  const m = mood();
  for (let i = 0; i < Math.round(m * 16); i++) {
    const p = toScreen(2 + r() * (s.width - 4), 2 + r() * (s.height - 4));
    if (i % 2) {
      const spiral = Array.from({ length: 26 }, (_, k) => ({ x: p.x + Math.cos(k * 0.6) * k * 0.9, y: p.y + Math.sin(k * 0.6) * k * 0.45 }));
      c.line(spiral, { color: '#8A6E9C', width: 2, alpha: 0.6, once: true });
    } else if (m >= 0.3) {
      const crack = [p];
      for (let k = 0; k < 6; k++) crack.push({ x: crack[k].x + 10 + r() * 14, y: crack[k].y + (r() - 0.5) * 20 });
      c.line(crack, { width: 2.6, alpha: 0.7, once: true });
    }
  }
  if (m >= 0.3) {
    for (const [i, shape] of shores(s, 'lake').entries()) {
      const mid = shape.reduce((a, q) => ({ x: a.x + q.x / shape.length, y: a.y + q.y / shape.length }), { x: 0, y: 0 });
      eyes(c, mid.x + (i % 2) * 14, mid.y, 13, 26, m >= 0.8 ? '!#E8402F' : undefined);
    }
  }
  c.edges(sheet, { width: 3.4 });
  kept = { level: s.level, sprite: { canvas, ox, oy, w, h } };
  return kept.sprite;
}
