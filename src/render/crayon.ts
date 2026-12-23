import { nextRandom } from '../sim/rng';
import type { Vec } from '../sim/state';
import { tint } from '../mood';
import { C } from './palette';

/** style.md section 3 */
export const VARIANTS = 3;
export const DRAWINGS_PER_SECOND = 8;
const OUTLINE = 2.5;
/** Wobble that every version of a drawing shares, and wobble that differs between them. Together at most 1.5 px. */
const WOBBLE_SHARED = 0.85;
const WOBBLE_VARIANT = 0.65;
const HATCH_ANGLE = (-35 * Math.PI) / 180;

export type Random = () => number;
export function random(seed: number): Random {
  let state = seed | 0;
  return () => {
    const r = nextRandom(state);
    state = r.state;
    return r.value;
  };
}

/** A smooth line through all the points (Catmull-Rom). */
export function curve(points: Vec[], closed = false): Vec[] {
  const n = points.length;
  const at = (i: number): Vec => (closed ? points[(i + n) % n] : points[Math.max(0, Math.min(n - 1, i))]);
  const out: Vec[] = [];
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let k = 0; k < 8; k++) {
      const t = k / 8;
      const f = (p: number, q: number, r: number, s: number): number =>
        0.5 * (2 * q + (r - p) * t + (2 * p - 5 * q + 4 * r - s) * t * t + (3 * q - p - 3 * r + s) * t * t * t);
      out.push({ x: f(a.x, b.x, c.x, d.x), y: f(a.y, b.y, c.y, d.y) });
    }
  }
  if (!closed) out.push(points[n - 1]);
  return out;
}

export const oval = (x: number, y: number, rx: number, ry = rx, turn = 0): Vec[] =>
  Array.from({ length: 20 }, (_, i) => {
    const a = (i / 20) * Math.PI * 2;
    const [c, s] = [Math.cos(a) * rx, Math.sin(a) * ry];
    return { x: x + c * Math.cos(turn) - s * Math.sin(turn), y: y + c * Math.sin(turn) + s * Math.cos(turn) };
  });

/** Points at even distances along a line, so that wobble does not depend on how the line was described. */
function even(points: Vec[], gap: number): Vec[] {
  const out = [points[0]];
  let rest = gap;
  for (let i = 1; i < points.length; i++) {
    let a = points[i - 1];
    const b = points[i];
    let len = Math.hypot(b.x - a.x, b.y - a.y);
    while (len >= rest) {
      a = { x: a.x + ((b.x - a.x) * rest) / len, y: a.y + ((b.y - a.y) * rest) / len };
      out.push(a);
      len -= rest;
      rest = gap;
    }
    rest -= len;
  }
  const last = points[points.length - 1];
  if (Math.hypot(last.x - out[out.length - 1].x, last.y - out[out.length - 1].y) > 0.1) out.push(last);
  return out;
}

/** Slowly changing noise from -1 to 1: a hand drifts, it does not tremble. */
function drift(r: Random, length: number, every: number): number[] {
  const knots = Array.from({ length: Math.ceil(length / every) + 2 }, () => r() * 2 - 1);
  return Array.from({ length }, (_, i) => {
    const k = Math.floor(i / every);
    const t = (i / every) % 1;
    const e = t * t * (3 - 2 * t);
    return knots[k] * (1 - e) + knots[k + 1] * e;
  });
}

export function wobble(points: Vec[], shared: Random, own: Random): Vec[] {
  const p = even(points, 2.5);
  const [sx, sy, ox, oy] = [drift(shared, p.length, 5), drift(shared, p.length, 5), drift(own, p.length, 6), drift(own, p.length, 6)];
  const k = Math.SQRT1_2; // both directions at once must still stay within the limit
  return p.map((q, i) => ({
    x: q.x + (sx[i] * WOBBLE_SHARED + ox[i] * WOBBLE_VARIANT) * k,
    y: q.y + (sy[i] * WOBBLE_SHARED + oy[i] * WOBBLE_VARIANT) * k,
  }));
}

export interface LineStyle { color?: string; width?: number; alpha?: number; once?: boolean }
export interface FillStyle { gap?: number; wash?: number; angle?: number; paper?: boolean }

function makeCanvas(w: number, h: number): { canvas: HTMLCanvasElement; g: CanvasRenderingContext2D } {
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(w);
  canvas.height = Math.ceil(h);
  return { canvas, g: canvas.getContext('2d')! };
}

let toothTile: HTMLCanvasElement | undefined;
/** The bumps of the paper, where a crayon leaves no colour. */
function paperTooth(): HTMLCanvasElement {
  if (toothTile) return toothTile;
  const { canvas, g } = makeCanvas(160, 160);
  const r = random(77);
  for (let i = 0; i < 5200; i++) {
    g.fillStyle = `rgba(0,0,0,${0.15 + r() * 0.6})`;
    const s = 0.6 + r() * 1.3;
    g.fillRect(r() * 160, r() * 160, s, s * (0.6 + r()));
  }
  toothTile = canvas;
  return canvas;
}

/** A soft paper texture for the whole screen. */
export function paperGrain(): HTMLCanvasElement {
  const { canvas, g } = makeCanvas(256, 256);
  const r = random(5);
  for (let i = 0; i < 14000; i++) {
    g.fillStyle = r() < 0.5 ? `rgba(120,95,60,${r() * 0.045})` : `rgba(255,255,255,${r() * 0.1})`;
    g.fillRect(r() * 256, r() * 256, 0.8 + r(), 0.8 + r());
  }
  return canvas;
}

/** Draws like a child with a box of crayons. Each stroke gets its own layer, so that the paper shows through it. */
export class Crayon {
  private shared: Random;
  private own: Random;
  private layer: { canvas: HTMLCanvasElement; g: CanvasRenderingContext2D };

  constructor(private g: CanvasRenderingContext2D, private scale: number, seed: number, variant: number, private plain = false) {
    this.shared = random(seed);
    this.own = random(seed * 31 + variant * 1009 + 7);
    this.layer = makeCanvas(g.canvas.width, g.canvas.height);
  }

  /** The colour as it looks in the current mood. */
  private ink(color: string): string {
    return color[0] === '!' ? color.slice(1) : this.plain ? color : tint(color);
  }

  /** `around` are the points that are drawn through. Only that part of the sheet is touched, which matters on a big one. */
  private stroke(draw: (g: CanvasRenderingContext2D) => void, alpha: number, tooth: number, around: Vec[], margin: number): void {
    const { canvas, g } = this.layer;
    const m = this.g.getTransform();
    let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
    for (const p of around) {
      const [x, y] = [m.a * p.x + m.c * p.y + m.e, m.b * p.x + m.d * p.y + m.f];
      [x0, y0, x1, y1] = [Math.min(x0, x), Math.min(y0, y), Math.max(x1, x), Math.max(y1, y)];
    }
    const pad = margin * Math.max(Math.hypot(m.a, m.b), Math.hypot(m.c, m.d));
    x0 = Math.max(0, Math.floor(x0 - pad));
    y0 = Math.max(0, Math.floor(y0 - pad));
    const w = Math.min(canvas.width, Math.ceil(x1 + pad)) - x0;
    const h = Math.min(canvas.height, Math.ceil(y1 + pad)) - y0;
    if (!(w > 0 && h > 0)) return;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(x0, y0, w, h);
    g.setTransform(m);
    g.lineCap = g.lineJoin = 'round';
    g.save();
    draw(g);
    g.restore();
    const pattern = g.createPattern(paperTooth(), 'repeat')!;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalCompositeOperation = 'destination-out';
    g.globalAlpha = tooth;
    pattern.setTransform(new DOMMatrix().scale(this.scale * 0.6));
    g.fillStyle = pattern;
    g.fillRect(x0, y0, w, h);
    g.globalCompositeOperation = 'source-over';
    g.globalAlpha = 1;
    this.g.save();
    this.g.setTransform(1, 0, 0, 1, 0, 0);
    this.g.globalAlpha = alpha;
    this.g.drawImage(canvas, x0, y0, w, h, x0, y0, w, h);
    this.g.restore();
  }

  /** A wobbly line, drawn twice like a child who wants to be sure. */
  line(points: Vec[], style: LineStyle = {}): void {
    this.lines([points], style);
  }

  /** Many lines in one go. On a big sheet this is far quicker than one at a time. */
  lines(all: Vec[][], { color = C.pencil, width = OUTLINE, alpha = 0.95, once = false }: LineStyle = {}): void {
    if (!all.length) return;
    this.stroke((g) => {
      g.strokeStyle = this.ink(color);
      for (const points of all) for (let pass = 0; pass < (once ? 1 : 2); pass++) {
        const p = wobble(points, this.shared, this.own);
        const thick = drift(this.shared, p.length, 7);
        const base = width * (once ? 1 : pass ? 0.5 : 0.85);
        const shift = pass ? 0.7 : 0;
        for (let i = 1; i < p.length; i++) {
          g.lineWidth = base * (1 + thick[i] * 0.25);
          g.beginPath();
          g.moveTo(p[i - 1].x + shift, p[i - 1].y - shift);
          g.lineTo(p[i].x + shift, p[i].y - shift);
          g.stroke();
        }
      }
    }, alpha, 0.55, all.flat(), width * 2 + 4);
  }

  /** Straight edges that overshoot the corners a little. */
  edges(corners: Vec[], style: LineStyle = {}, closed = true): void {
    for (let i = 0; i < corners.length - (closed ? 0 : 1); i++) {
      const a = corners[i];
      const b = corners[(i + 1) % corners.length];
      const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      const over = Math.min(len * 0.08, 0.6 + this.shared() * 1.8);
      const [ux, uy] = [((b.x - a.x) / len) * over, ((b.y - a.y) / len) * over];
      this.line([{ x: a.x - ux * 0.4, y: a.y - uy * 0.4 }, { x: b.x + ux, y: b.y + uy }], style);
    }
  }

  /** A closed smooth outline whose end does not quite meet its beginning. */
  loop(shape: Vec[], style: LineStyle = {}): void {
    this.line([...shape, shape[0], shape[1]], style);
  }

  /** Hatching inside a shape. The colour sits a little off the outline. */
  fill(shape: Vec[], color: string, { gap = 3, wash = 0.5, angle = HATCH_ANGLE, paper = true }: FillStyle = {}): void {
    const path = (g: CanvasRenderingContext2D, dx: number, dy: number): void => {
      g.beginPath();
      for (const p of shape) g.lineTo(p.x + dx, p.y + dy);
      g.closePath();
    };
    if (paper) {
      this.g.fillStyle = this.ink(C.paper);
      path(this.g, 0, 0);
      this.g.fill();
    }
    const xs = shape.map((p) => p.x);
    const ys = shape.map((p) => p.y);
    const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    const mid = { x: (x0 + x1) / 2, y: (y0 + y1) / 2 };
    const reach = Math.hypot(x1 - x0, y1 - y0) / 2 + 3;
    const [dx, dy] = [(this.shared() - 0.3) * 1.6, (this.shared() - 0.3) * 1.6];
    this.stroke((g) => {
      path(g, dx, dy);
      g.clip();
      g.fillStyle = g.strokeStyle = this.ink(color);
      g.globalAlpha = wash;
      g.fillRect(x0 - 4, y0 - 4, x1 - x0 + 8, y1 - y0 + 8);
      for (let t = -reach; t <= reach; t += gap * (0.75 + this.shared() * 0.5)) {
        const a = angle + (this.shared() - 0.5) * 0.12;
        const [ux, uy] = [Math.cos(a), Math.sin(a)];
        const [nx, ny] = [-Math.sin(angle) * t, Math.cos(angle) * t];
        const jitter = (this.own() - 0.5) * 0.9;
        g.globalAlpha = 0.65 + this.shared() * 0.35;
        g.lineWidth = gap * (0.7 + this.shared() * 0.45);
        g.beginPath();
        g.moveTo(mid.x + nx - ux * reach, mid.y + ny - uy * reach + jitter);
        g.lineTo(mid.x + nx + ux * reach, mid.y + ny + uy * reach + jitter);
        g.stroke();
      }
    }, 1, 0.38, shape, 8);
  }

  dot(x: number, y: number, r: number, color = C.pencil): void {
    const k = 0.35;
    this.g.fillStyle = this.ink(color);
    this.g.beginPath();
    this.g.ellipse(x + (this.own() - 0.5) * k, y + (this.own() - 0.5) * k, r, r * 1.12, 0, 0, Math.PI * 2);
    this.g.fill();
  }

  /** One scribble of shadow to the lower right. No blur. */
  shadow(x: number, y: number, rx: number, ry: number): void {
    this.fill(oval(x, y, rx, ry), C.shadow, { gap: 4, wash: 0.55, angle: -0.35, paper: false });
  }
}

export interface Sprite { canvas: HTMLCanvasElement; /** Where the drawing's own (0, 0) is, and its size, at zoom 1. */ ox: number; oy: number; w: number; h: number }

export interface SpritePlan {
  w: number; h: number; ox: number; oy: number; seed: number;
  /** Leans to one side: pixels sideways for each pixel upwards. */
  lean?: number;
  /** Keeps its own colours in every mood. */
  plain?: boolean;
  draw: (c: Crayon, variant: number) => void;
}

/** Every version of one drawing. Slow, so do it once and keep the result. */
export function makeSprite(plan: SpritePlan, scale: number): Sprite[] {
  const lean = plan.lean ?? 0;
  const pad = Math.ceil(Math.abs(lean) * plan.h);
  const [w, ox] = [plan.w + pad * 2, plan.ox + pad];
  return Array.from({ length: VARIANTS }, (_, variant) => {
    const { canvas, g } = makeCanvas(w * scale, plan.h * scale);
    g.setTransform(scale, 0, -lean * scale, scale, ox * scale, plan.oy * scale);
    plan.draw(new Crayon(g, scale, plan.seed, variant, plan.plain), variant);
    return { canvas, ox, oy: plan.oy, w, h: plan.h };
  });
}

export function stamp(g: CanvasRenderingContext2D, s: Sprite, x: number, y: number, size = 1): void {
  g.drawImage(s.canvas, x - s.ox * size, y - s.oy * size, s.w * size, s.h * size);
}
