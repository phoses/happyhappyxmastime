// Every drawing on one page, for judging the look (style.md section 12). Not part of the finished build.
import { BUILDINGS, type BuildingId } from './data/buildings';
import { ITEMS, RAW } from './data/items';
import { moodOf, setMood } from './mood';
import { DRAWINGS_PER_SECOND, stamp, VARIANTS, type Sprite } from './render/crayon';
import { C } from './render/palette';
import { sprites } from './render/sprites';
import type { Hat, Pose } from './render/sprites/elf';

// /style-test.html?level=10 shows the drawings of the last level.
setMood(moodOf(Number(new URLSearchParams(location.search).get('level') ?? 1), 'nightmare'));
const canvas = document.querySelector<HTMLCanvasElement>('#sheet')!;
const g = canvas.getContext('2d')!;
const began = performance.now();
interface Cell { name: string; x: number; y: number; size: number; pick: (n: number) => Sprite[] }
const cells: Cell[] = [];
let [x, y, row] = [20, 20, 0];
const W = 1180;
function put(name: string, w: number, h: number, size: number, pick: (n: number) => Sprite[]): void {
  if (x + w > W) { x = 20; y += row + 10; row = 0; }
  const s = pick(0)[0];
  cells.push({ name, x: x + w / 2 + (s.ox - s.w / 2) * size, y: y + 6 + s.oy * size, size, pick });
  x += w;
  row = Math.max(row, h + 24);
}
for (const kind of Object.keys(BUILDINGS) as BuildingId[]) {
  const stages = kind === 'sleigh' || kind === 'storehouse' ? ['rest'] as const : kind === 'cabin' ? ['plan', 'rest'] as const : ['plan', 'rest', 'work'] as const;
  for (const st of stages) put(`${kind} ${st}`, kind === 'sleigh' ? 230 : 140, kind === 'sleigh' ? 176 : 140, 1, () => sprites.building(kind, st));
}
for (const r of RAW) for (const k of [0, 1, 2]) put(r, 80, 90, 1, () => sprites.source(r, k));
for (const p of ['stand', 'walk', 'sit'] as const) put(`santa ${p}`, 120, 150, 1.4, (n) => sprites.santa(p, n));
for (const [i, hat] of (['idle', 'builder', 'gatherer', 'carrier'] as Hat[]).entries()) {
  for (const p of ['stand', 'walk', 'work', 'carry', 'sleep'] as Pose[]) put(`${hat} ${p}`, 88, 118, 1.4, (n) => sprites.elf(hat, p, n, i));
}
for (const i of ITEMS) put(i, 82, 66, 2.3, () => sprites.item(i));
put('nightmare', 140, 140, 1, () => sprites.nightmare());
const made = performance.now() - began;
const height = y + row + 20;
canvas.width = W * 1.5;
canvas.height = height * 1.5;
canvas.style.width = `${W}px`;
document.body.style.cssText = `margin:0;background:${C.paper}`;

function draw(now: number): void {
  const n = Math.floor((now / 1000) * DRAWINGS_PER_SECOND);
  g.setTransform(1.5, 0, 0, 1.5, 0, 0);
  g.fillStyle = C.paper;
  g.fillRect(0, 0, W, height);
  g.font = '12px sans-serif';
  g.textAlign = 'center';
  for (const [i, c] of cells.entries()) {
    const s = c.pick(n)[(n + i) % VARIANTS];
    stamp(g, s, c.x, c.y, c.size);
    g.fillStyle = C.pencil;
    g.fillText(c.name, c.x + (s.w / 2 - s.ox) * c.size, c.y + (s.h - s.oy) * c.size + 8);
  }
  requestAnimationFrame(draw);
}
requestAnimationFrame(draw);
Object.assign(window, { styleTest: { made } });
