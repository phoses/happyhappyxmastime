import { worldRows } from '../sim/explore';
import { terrainOf, type GameState, type Terrain, type Vec } from '../sim/state';
import { boxOf, clearBox } from './fog';
import { Crayon, curve, random, type Sprite } from './crayon';
import { toScreen } from './iso';
import { inMood, tint } from '../mood';
import { eyes } from './sprites/haunt';
import { C } from './palette';

/** Everything that can ever come out of the fog. */
interface Land { width: number; height: number; tiles: Terrain[] }
type Kept = { of: unknown; sprite: Sprite };
let kept: Kept | undefined;
let keptDark: Kept | undefined;

/** Rounded outlines of all patches of one kind of ground. */
function shores(s: Land, wanted: (t: Terrain) => boolean): Vec[][] {
  const is = (x: number, y: number): boolean => x >= 0 && y >= 0 && x < s.width && y < s.height && wanted(s.tiles[y * s.width + x]);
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

/** The practice place has no world around it, so there only what is clear can be drawn. */
const keyOf = (s: GameState): unknown => (s.road ? worldRows(s.road) : s.tiles);
const landOf = (s: GameState): Land => ({
  width: s.width, height: s.height,
  tiles: s.road ? [...worldRows(s.road).join('')].map(terrainOf) : s.tiles.map((t) => t.terrain),
});

/** The whole world is drawn once, also what is still in the fog, so that clearing the fog costs no time. */
function ground(s: GameState): Sprite {
  if (!kept || kept.of !== keyOf(s)) kept = { of: keyOf(s), sprite: inMood(0, () => paint(landOf(s), 1.5, 0)) };
  return kept.sprite;
}

/** The same ground in the nightmare. It takes a moment to draw, so it is best done before play begins. */
export function prepareDarkGround(s: GameState): Sprite {
  if (!keptDark || keptDark.of !== keyOf(s)) keptDark = { of: keyOf(s), sprite: inMood(1, () => paint(landOf(s), 1, 1)) };
  return keptDark.sprite;
}

/** Puts the ground on the picture. Beyond the clear part and the fog around it there is only plain colour, so it ends there. */
export function drawGround(g: CanvasRenderingContext2D, s: GameState, dark = false): void {
  const { canvas, ox, oy, w, h } = dark ? prepareDarkGround(s) : ground(s);
  const box = clearBox(s);
  const [x0, y0] = [Math.max(-ox, box.x0 - PAD), Math.max(-oy, box.y0 - PAD)];
  const [x1, y1] = [Math.min(w - ox, box.x1 + PAD), Math.min(h - oy, box.y1 + PAD)];
  const scale = canvas.width / w;
  g.drawImage(canvas, (x0 + ox) * scale, (y0 + oy) * scale, (x1 - x0) * scale, (y1 - y0) * scale, x0, y0, x1 - x0, y1 - y0);
}

const PAD = 40;
/** `m` is the mood, from 0 to 1. */
function paint(s: Land, SCALE: number, m: number): Sprite {
  const box = boxOf(s.tiles, s.width);
  const [w, h] = [box.x1 - box.x0 + PAD * 2, box.y1 - box.y0 + PAD * 2];
  const [ox, oy] = [PAD - box.x0, PAD - box.y0];
  const canvas = document.createElement('canvas');
  canvas.width = w * SCALE;
  canvas.height = h * SCALE;
  const g = canvas.getContext('2d')!;
  g.setTransform(SCALE, 0, 0, SCALE, ox * SCALE, oy * SCALE);
  // A little more paper than there is clear ground, so that the fog has something to lie on.
  g.fillStyle = g.strokeStyle = tint(C.paper);
  g.lineWidth = 50;
  g.lineJoin = 'round';
  g.beginPath();
  for (const shape of shores(s, (t) => t !== 'fog')) {
    shape.forEach((p, i) => (i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y)));
    g.closePath();
  }
  g.fill('evenodd');
  g.stroke();

  // Always the same seed: the village must recognise its own ground.
  const c = new Crayon(g, SCALE, 9, 0);
  for (const shape of shores(s, (t) => t === 'deep')) c.fill(shape, '#DCE7EF', { gap: 4, paper: false });
  for (const shape of shores(s, (t) => t === 'lake')) {
    c.fill(shape, m ? '!#3A1220' : C.ice, { gap: 4, wash: 0.55 + m * 0.3 });
    c.loop(shape, { width: 2.4 });
  }
  const [glints, waves]: Vec[][][] = [[], []];
  for (let y = 0; y < s.height; y++) {
    for (let x = 0; x < s.width; x++) {
      const t = s.tiles[y * s.width + x];
      const p = toScreen(x + 0.5, y + 0.5);
      if (t === 'lake' && (x * 7 + y * 13) % 9 === 0) {
        glints.push([{ x: p.x - 13, y: p.y + 2 }, { x: p.x - 2, y: p.y - 3 }, { x: p.x + 12, y: p.y - 1 }]);
      } else if (t === 'deep') {
        waves.push([{ x: p.x - 12, y: p.y + 2 }, { x: p.x - 5, y: p.y - 4 }, { x: p.x + 1, y: p.y + 1 }, { x: p.x + 7, y: p.y - 4 }, { x: p.x + 13, y: p.y + 2 }]);
      }
    }
  }
  c.lines(glints, { color: C.white, width: 2.4, once: true });
  c.lines(waves, { color: '#A9C3D8', width: 2.2, once: true });
  // A few drifts, so that the snow is not just empty paper. Spread over the whole world, seen where it is clear.
  const r = random(77);
  const clearAt = (x: number, y: number): boolean => s.tiles[Math.floor(y) * s.width + Math.floor(x)] !== 'fog';
  const drifts: Vec[][] = [];
  for (let i = 0; i < (s.width * s.height) / 20; i++) {
    const [x, y, half, high] = [1.5 + r() * (s.width - 3), 1.5 + r() * (s.height - 3), 9 + r() * 12, 4 + r() * 2];
    const p = toScreen(x, y);
    if (clearAt(x, y)) drifts.push([{ x: p.x - half, y: p.y }, { x: p.x - half * 0.2, y: p.y - high }, { x: p.x + half, y: p.y + 1 }]);
  }
  c.lines(drifts, { color: C.shadow, width: 3, once: true });
  // The dream seeps in: spirals nobody drew, cracks, and things under the ice.
  for (let i = 0, tries = 0; i < Math.round(m * 40) && tries < 400; tries++) {
    const [x, y] = [2 + r() * (s.width - 4), 2 + r() * (s.height - 4)];
    if (!clearAt(x, y)) continue;
    i++;
    const p = toScreen(x, y);
    if (i % 2) {
      const spiral = Array.from({ length: 26 }, (_, k) => ({ x: p.x + Math.cos(k * 0.6) * k * 0.9, y: p.y + Math.sin(k * 0.6) * k * 0.45 }));
      c.line(spiral, { color: '#8A6E9C', width: 2, alpha: 0.6, once: true });
    } else {
      const crack = [p];
      for (let k = 0; k < 6; k++) crack.push({ x: crack[k].x + 10 + r() * 14, y: crack[k].y + (r() - 0.5) * 20 });
      c.line(crack, { width: 2.6, alpha: 0.7, once: true });
    }
  }
  if (m) {
    for (const [i, shape] of shores(s, (t) => t === 'lake').entries()) {
      const mid = shape.reduce((a, q) => ({ x: a.x + q.x / shape.length, y: a.y + q.y / shape.length }), { x: 0, y: 0 });
      eyes(c, mid.x + (i % 2) * 14, mid.y, 13, 26, '!#E8402F');
    }
  }
  return { canvas, ox, oy, w, h };
}
