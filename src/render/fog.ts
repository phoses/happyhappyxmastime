import type { GameState, Vec } from '../sim/state';
import { mix } from '../mood';
import { random, wobble } from './crayon';
import { toScreen } from './iso';

/** Snow so thick that the paper disappears in it. It has no edge: the rest of the screen has the same colour. */
export const FOG_COLOR = '#E3ECF4';

export interface Box { x0: number; y0: number; x1: number; y1: number }
const boxes = new WeakMap<GameState['tiles'], Box>();

/** The part of the picture that is clear of fog. */
export function clearBox(s: GameState): Box {
  let b = boxes.get(s.tiles);
  if (b) return b;
  b = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
  s.tiles.forEach((t, i) => {
    if (t.terrain === 'fog') return;
    const p = toScreen((i % s.width) + 0.5, Math.floor(i / s.width) + 0.5);
    b!.x0 = Math.min(b!.x0, p.x - 32);
    b!.x1 = Math.max(b!.x1, p.x + 32);
    b!.y0 = Math.min(b!.y0, p.y - 16);
    b!.y1 = Math.max(b!.y1, p.y + 16);
  });
  boxes.set(s.tiles, b);
  return b;
}

/** How far, in tiles, the drawn fog reaches beyond the clear ground. Further out it is plain colour. */
const REACH = 6;
const MARGIN = REACH * 64;
const MIST_SCALE = 0.5;

interface Bank { still: HTMLCanvasElement; mist: HTMLCanvasElement; box: Box; eyes: Vec[] }

function sheet(box: Box, scale: number): { canvas: HTMLCanvasElement; g: CanvasRenderingContext2D } {
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil((box.x1 - box.x0) * scale);
  canvas.height = Math.ceil((box.y1 - box.y0) * scale);
  const g = canvas.getContext('2d')!;
  g.setTransform(scale, 0, 0, scale, -box.x0 * scale, -box.y0 * scale);
  return { canvas, g };
}

/** Tiles from the clear ground, for every tile in and around the map. Clear tiles are 0. */
function depths(clear: (x: number, y: number) => boolean, w: number, h: number): Map<string, { x: number; y: number; d: number }> {
  const out = new Map<string, { x: number; y: number; d: number }>();
  const queue: { x: number; y: number; d: number }[] = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (clear(x, y)) queue.push({ x, y, d: 0 });
  for (const t of queue) out.set(`${t.x},${t.y}`, t);
  for (const t of queue) {
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const n = { x: t.x + dx, y: t.y + dy, d: t.d + 1 };
      if (n.x < -REACH || n.y < -REACH || n.x >= w + REACH || n.y >= h + REACH || out.has(`${n.x},${n.y}`)) continue;
      out.set(`${n.x},${n.y}`, n);
      queue.push(n);
    }
  }
  return out;
}

function paint(clear: (x: number, y: number) => boolean, w: number, h: number, around: Box): Bank {
  const box = { x0: around.x0 - MARGIN, y0: around.y0 - MARGIN / 2, x1: around.x1 + MARGIN, y1: around.y1 + MARGIN / 2 };
  const { canvas, g } = sheet(box, 1);
  const { canvas: mist, g: m } = sheet(box, MIST_SCALE);
  const color = FOG_COLOR;
  const tiles = [...depths(clear, w, h).values()].filter((t) => t.d > 0);
  const r = random(41);

  // Far in, nothing shows through.
  g.fillStyle = g.strokeStyle = color;
  g.lineWidth = 3;
  g.beginPath();
  for (const t of tiles) {
    if (t.d < 2) continue;
    const [a, b, c, d] = [toScreen(t.x, t.y), toScreen(t.x + 1, t.y), toScreen(t.x + 1, t.y + 1), toScreen(t.x, t.y + 1)];
    g.moveTo(a.x, a.y);
    for (const p of [b, c, d]) g.lineTo(p.x, p.y);
    g.closePath();
  }
  g.fill();
  g.stroke();
  // Nor beyond the corners of the map.
  g.beginPath();
  g.rect(box.x0, box.y0, box.x1 - box.x0, box.y1 - box.y0);
  for (const [x, y] of [[0, 0], [w, 0], [w, h], [0, h]]) {
    const p = toScreen(x, y);
    if (x || y) g.lineTo(p.x, p.y);
    else g.moveTo(p.x, p.y);
  }
  g.closePath();
  g.fill('evenodd');

  // Its edge is made of puffs that spill over the clear ground.
  const puff = (to: CanvasRenderingContext2D, x: number, y: number, size: number, tone: string, alpha: number): void => {
    const hex = (a: number): string => Math.round(a * 255).toString(16).padStart(2, '0');
    const soft = to.createRadialGradient(0, 0, 0, 0, 0, size);
    soft.addColorStop(0, tone + hex(alpha));
    soft.addColorStop(0.5, tone + hex(alpha * 0.8));
    soft.addColorStop(1, `${tone}00`);
    to.save();
    to.translate(x, y);
    to.scale(1, 0.62);
    to.fillStyle = soft;
    to.fillRect(-size, -size, size * 2, size * 2);
    to.restore();
  };
  const light = mix(color, '#FFFFFF', 0.55);
  for (const t of tiles) {
    if (t.d > 3) continue;
    const p = toScreen(t.x + 0.5, t.y + 0.5);
    if (t.d <= 2) puff(g, p.x + (r() - 0.5) * 22, p.y + (r() - 0.5) * 12, 54 + r() * 22, color, 0.95);
    if (r() < 0.55) puff(m, p.x + (r() - 0.5) * 30, p.y + (r() - 0.5) * 16, 46 + r() * 34, light, 0.5);
  }

  // Somebody has drawn the drifts in crayon, thinner and thinner towards the distance.
  g.lineCap = g.lineJoin = 'round';
  const ink = mix(color, '#8FB2CC', 0.75);
  for (const t of tiles) {
    if (t.d > REACH || r() > 0.34 - t.d * 0.04) continue;
    const p = toScreen(t.x + 0.5, t.y + 0.5);
    const [x, y, size] = [p.x + (r() - 0.5) * 30, p.y + (r() - 0.5) * 14, 11 + r() * 9];
    const bumps: Vec[] = [];
    const count = 2 + Math.floor(r() * 2);
    for (let i = 0; i < count; i++) {
      const [left, high] = [x + (i - count / 2) * size * 1.5, size * (i === 1 ? 0.95 : 0.65)];
      for (let k = 0; k <= 6; k++) bumps.push({ x: left + (1 - Math.cos((k / 6) * Math.PI)) * size * 0.75, y: y - Math.sin((k / 6) * Math.PI) * high });
    }
    g.globalAlpha = 0.85 * (1 - (t.d - 1) / (REACH + 1));
    for (const [tone, width, lift] of [['#FFFFFF', 5, 3], [ink, 2.4, 0]] as const) {
      g.strokeStyle = tone === '#FFFFFF' ? light : tone;
      g.lineWidth = width;
      g.beginPath();
      for (const q of wobble(bumps, random(t.x * 97 + t.y), random(7))) g.lineTo(q.x, q.y + lift);
      g.stroke();
    }
  }
  g.globalAlpha = 1;

  const deep = tiles.filter((t) => t.d === 3 || t.d === 4);
  const eyes = deep.length ? Array.from({ length: 40 }, () => {
    const t = deep[Math.floor(r() * deep.length)];
    return { x: t.x + 0.5, y: t.y + 0.5 };
  }) : [];
  return { still: canvas, mist, box, eyes };
}

let now: { of: GameState['tiles']; bank: Bank } | undefined;
let before: Bank | undefined;

/** The fog around the clear ground. At New Year last year's fog fades away over the new land: `melted` goes from 0 to 1. */
export function drawFog(g: CanvasRenderingContext2D, s: GameState, time: number, still: boolean, melted = 1): void {
  if (now?.of !== s.tiles) {
    before = melted < 1 ? now?.bank : undefined;
    now = { of: s.tiles, bank: paint((x, y) => s.tiles[y * s.width + x].terrain !== 'fog', s.width, s.height, clearBox(s)) };
  }
  const put = ({ still: full, mist, box }: Bank, alpha: number): void => {
    const [w, h] = [box.x1 - box.x0, box.y1 - box.y0];
    g.globalAlpha = alpha;
    g.drawImage(full, box.x0, box.y0, w, h);
    // The mist breathes over the edge.
    const [dx, dy] = still ? [0, 0] : [Math.sin(time * 0.35) * 16, Math.sin(time * 0.23 + 1) * 6];
    g.drawImage(mist, box.x0 + dx, box.y0 + dy, w, h);
    g.globalAlpha = 1;
  };
  put(now.bank, 1);
  if (melted >= 1) before = undefined;
  if (before) {
    put(before, 1 - melted);
    // Last year's fog went on for ever, so its picture must not end in a straight line.
    beyond(g, before.box, 1 - melted);
  }
}

/** Plain fog, everywhere outside a box. */
function beyond(g: CanvasRenderingContext2D, { x0, y0, x1, y1 }: Box, alpha: number): void {
  g.globalAlpha = alpha;
  g.fillStyle = FOG_COLOR;
  g.beginPath();
  g.rect(x0 - 9999, y0 - 9999, x1 - x0 + 19998, y1 - y0 + 19998);
  // One pixel of overlap, or a thin line shows where the two meet.
  g.rect(x0 + 1, y0 + 1, x1 - x0 - 2, y1 - y0 - 2);
  g.fill('evenodd');
  g.globalAlpha = 1;
}

/** Fog that the nightmare has reached. Call it after `drawFog`. */
export function drawDarkFog(g: CanvasRenderingContext2D, s: GameState, time: number, still: boolean, melted = 1): void {
  beyond(g, now!.bank.box, 1);
  drawFog(g, s, time, still, melted);
  g.save();
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalCompositeOperation = 'source-atop';
  g.fillStyle = '#33264AD9';
  g.fillRect(0, 0, g.canvas.width, g.canvas.height);
  g.restore();
}

/** Tiles in the fog from which somebody could be watching. */
export const hidingPlaces = (): Vec[] => now?.bank.eyes ?? [];
