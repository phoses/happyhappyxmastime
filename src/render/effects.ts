import type { ToyId } from '../data/items';
import type { Vec } from '../sim/state';
import { paperGrain, random, stamp } from './crayon';
import { mix, mood, tint } from '../mood';
import { C } from './palette';
import { sprites } from './sprites';

const STAR_LIFE = 0.8;
const JUMP_LIFE = 1.4;

/** Small moments that only exist for the eye. The simulation knows nothing about them. */
export class Effects {
  private stars: { x: number; y: number; dx: number; dy: number; born: number }[] = [];
  private jumping = -10;
  private seen = new Set<ToyId>();

  reset(): void {
    this.stars = [];
    this.jumping = -10;
    this.seen.clear();
  }

  burst(p: Vec, count: number, time: number): void {
    for (let i = 0; i < count; i++) {
      const a = -Math.PI / 2 + (i - (count - 1) / 2) * (2.2 / count);
      this.stars.push({ x: p.x, y: p.y, dx: Math.cos(a) * 60, dy: Math.sin(a) * 75, born: time });
    }
  }

  /** The first toy of each kind makes every elf jump. */
  toy(toy: ToyId, time: number): void {
    if (this.seen.has(toy)) return;
    this.seen.add(toy);
    this.jumping = time;
  }

  jump(time: number, look: number): number {
    const t = time - this.jumping - (look % 5) * 0.05;
    return t > 0 && t < JUMP_LIFE ? Math.abs(Math.sin(t * 9)) * 15 * (1 - t / JUMP_LIFE) : 0;
  }

  draw(g: CanvasRenderingContext2D, time: number): void {
    this.stars = this.stars.filter((s) => time - s.born < STAR_LIFE);
    for (const s of this.stars) {
      const t = (time - s.born) / STAR_LIFE;
      stamp(g, sprites.star()[0], s.x + s.dx * t, s.y + s.dy * t + 60 * t * t, 1.3 * (1 - t * 0.6));
    }
  }
}

const r = random(12);
const flakes = Array.from({ length: 70 }, () => ({ x: r(), y: r(), size: 1.3 + r() * 1.9, speed: 0.025 + r() * 0.04 }));
let grain: CanvasPattern | undefined;

/** Crayon strokes of snow that fly across the screen. */
function gusts(g: CanvasRenderingContext2D, w: number, h: number, time: number, storm: number): void {
  g.strokeStyle = C.white;
  g.lineCap = 'round';
  g.globalAlpha = 0.85 * storm;
  for (const [i, f] of flakes.entries()) {
    const x = ((f.x + time * (0.5 + f.speed * 6)) % 1.2 - 0.1) * w;
    const y = ((f.y + time * f.speed * 3) % 1) * h;
    const length = 16 + (i % 5) * 9;
    g.lineWidth = f.size * 1.2;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + length, y + length * 0.22);
    g.stroke();
  }
  g.globalAlpha = 1;
}

/** Slow violet banks of fog. */
function fog(g: CanvasRenderingContext2D, w: number, h: number, time: number): void {
  const color = tint('#8E6FB0');
  for (let i = 0; i < 5; i++) {
    const x = ((i * 0.27 + time * (0.006 + i * 0.002)) % 1.5 - 0.25) * w;
    const y = (0.2 + ((i * 0.37) % 0.75) + Math.sin(time * 0.2 + i) * 0.03) * h;
    const size = w * (0.24 + (i % 3) * 0.06);
    const soft = g.createRadialGradient(0, 0, 0, 0, 0, size);
    soft.addColorStop(0, `${color}${Math.round(mood() * 70).toString(16).padStart(2, '0')}`);
    soft.addColorStop(1, `${color}00`);
    g.save();
    g.translate(x, y);
    g.scale(1, 0.36);
    g.fillStyle = soft;
    g.fillRect(-size, -size, size * 2, size * 2);
    g.restore();
  }
}

/** Falling snow and the texture of the paper, over the whole screen. */
export function weather(g: CanvasRenderingContext2D, w: number, h: number, dpr: number, time: number, still: boolean, storm = 0): void {
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (storm > 0) {
    g.fillStyle = mix('#E9EFF6', '#4A3A5A', mood());
    // A dark blizzard hides more than a white one, so it is thinner.
    g.globalAlpha = 0.42 * storm * (1 - mood() * 0.6);
    g.fillRect(0, 0, w, h);
    g.globalAlpha = 1;
    if (!still) gusts(g, w, h, time, storm);
  }
  if (!still) {
    // Snow turns to ash, and in the end some of it still glows.
    const ash = mix(C.white, '#3A2E44', Math.max(0, mood() - 0.3) * 1.4);
    g.globalAlpha = 0.9;
    for (const [i, f] of flakes.entries()) {
      g.fillStyle = mood() >= 0.85 && i % 5 === 0 ? '#F0603A' : ash;
      g.beginPath();
      g.arc(((f.x + Math.sin(time * 0.6 + f.y * 9) * 0.01 + 1) % 1) * w, ((f.y + time * f.speed) % 1) * h, f.size, 0, Math.PI * 2);
      g.fill();
    }
    g.globalAlpha = 1;
  }
  if (mood() > 0.1) fog(g, w, h, still ? 0 : time);
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalCompositeOperation = 'multiply';
  grain ??= g.createPattern(paperGrain(), 'repeat')!;
  g.fillStyle = grain;
  g.fillRect(0, 0, g.canvas.width, g.canvas.height);
  g.globalCompositeOperation = 'source-over';
}
