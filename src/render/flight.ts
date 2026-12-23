import type { ItemId, Stock } from '../data/items';
import { EVE_TICK, YEAR_TICKS } from '../data/tuning';
import { santaAway, seasonOf } from '../sim/calendar';
import { nodeCenter, ofKind, type GameState, type Vec } from '../sim/state';
import { dreamOf } from './dark';
import { toScreen } from './iso';
import { random, stamp } from './crayon';
import { drawItem } from './items';
import { mix, type Dream } from '../mood';
import { C } from './palette';
import { toysIn, version, type View } from './scene';
import { sprites } from './sprites';
import { EARTH_RADIUS, LANDS } from './sprites/flight';

type Picture = Pick<View, 'width' | 'height' | 'dpr' | 'time' | 'still'>;
/** style.md section 10: the flight takes about 15 s, on a postcard in the corner while the elves work on. */
export const FLIGHT_SECONDS = 15;
const FIRST_DROP = 1.6;
const LAST_DROP = 11;
const FALL_SECONDS = 1.7;

const ease = (t: number): number => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));

function night(g: CanvasRenderingContext2D, v: Picture, color: string, share: number): void {
  g.setTransform(v.dpr, 0, 0, v.dpr, 0, 0);
  g.imageSmoothingQuality = 'high';
  g.fillStyle = mix(color, '#2A0C22', share * 0.85);
  g.fillRect(0, 0, v.width, v.height);
  // Crayon strokes across the sky.
  const r = random(8);
  g.strokeStyle = 'rgba(255,255,255,0.045)';
  g.lineWidth = 7;
  for (let x = -v.height * 1.4 - 20; x < v.width; x += 13) {
    const o = r() * 8;
    g.beginPath();
    g.moveTo(x + o, v.height);
    g.lineTo(x + v.height * 1.4 + o, 0);
    g.stroke();
  }
}

function starsComeOn(g: CanvasRenderingContext2D, v: Picture, t: number): void {
  const r = random(21);
  for (let i = 0; i < 46; i++) {
    const [x, y, at, size] = [r() * v.width, r() * v.height * 0.75, r() * 2.5, 0.5 + r() * 0.8];
    if (t < at) continue;
    stamp(g, sprites.star()[version(v, i)], x, y, size * Math.min(1, (t - at) * 4));
  }
}

/** Places for homes on dry land, from left to right, as far apart as they fit. */
function homesOn(count: number, r: () => number): Vec[] {
  const plots: Vec[] = [];
  let apart = 24;
  while (plots.length < count) {
    let tries = 0;
    while (plots.length < count && tries++ < 300) {
      const [x, y, land] = LANDS[Math.floor(r() * 5)];
      const [a, d] = [r() * Math.PI * 2, Math.sqrt(r()) * land * 0.66];
      const p = { x: x + Math.cos(a) * d, y: y + 6 + Math.sin(a) * d * 0.72 };
      if (plots.every((q) => Math.hypot(q.x - p.x, q.y - p.y) > apart)) plots.push(p);
    }
    apart *= 0.8;
  }
  return plots.sort((a, b) => a.x - b.x);
}

/** Every toy that was made gets its own parachute and lights its own window. `odd` are the ones from the dark: with enough of them the Earth itself changes. */
export function drawFlight(g: CanvasRenderingContext2D, load: Stock, odd: Stock, v: Picture, t: number): void {
  const toys = toysIn(load, odd);
  const share = toys.length ? toys.filter((x) => x.stage).length / toys.length : 0;
  const dream: Dream = share >= 0.9 ? 2 : share >= 0.5 ? 1 : 0;
  night(g, v, '#2E3558', share);
  starsComeOn(g, v, t);
  // Mixed, so that all kinds are seen the whole way.
  const r = random(91 + toys.length);
  const order = toys.map((toy) => ({ toy, key: r() })).sort((a, b) => a.key - b.key).map((x) => x.toy);

  const size = Math.min(v.width / 520, v.height / 430);
  const R = EARTH_RADIUS * size;
  const [cx, cy] = [v.width / 2, v.height * 0.5 + R * 0.62];
  const all = ease((t - 12.2) / 1.2);
  if (all > 0) {
    g.fillStyle = C.mustard;
    for (const [grow, a] of [[1.2, 0.1], [1.12, 0.14], [1.05, 0.2]]) {
      g.globalAlpha = a * all;
      g.beginPath();
      g.arc(cx, cy, R * grow, 0, Math.PI * 2);
      g.fill();
    }
    g.globalAlpha = 1;
  }
  stamp(g, sprites.flight('earth', dream)[0], cx, cy, size);

  const angleAt = (time: number): number => -1.25 + ((time - FIRST_DROP) / (LAST_DROP - FIRST_DROP)) * 2.5;
  const fly = R * 1.3;
  const sled = (time: number): { x: number; y: number; a: number } => {
    const a = angleAt(time);
    return { x: cx + Math.sin(a) * fly * 0.95, y: cy - Math.cos(a) * fly + Math.sin(time * 2.4) * 5, a };
  };
  const plots = homesOn(order.length, r);
  const homes = order.map((toy, i) => {
    const drop = FIRST_DROP + ((i + 0.5) / order.length) * (LAST_DROP - FIRST_DROP);
    return { toy, drop, x: cx + plots[i].x * size, y: cy + plots[i].y * size, kind: i };
  }).sort((a, b) => a.y - b.y);
  const scale = Math.max(0.55, Math.min(1.1, 1.35 - order.length / 90)) * size;
  for (const h of homes) {
    const lit = t >= h.drop + FALL_SECONDS;
    if (lit) {
      g.globalAlpha = 0.28;
      g.fillStyle = h.toy.stage ? '#F0603A' : '#FFD75E';
      g.beginPath();
      g.arc(h.x, h.y - 6 * scale, 17 * scale, 0, Math.PI * 2);
      g.fill();
      g.globalAlpha = 1;
    }
    stamp(g, sprites.house(h.kind, lit, lit && h.toy.stage ? 2 : 0)[version(v, h.kind)], h.x, h.y, scale);
  }
  for (const h of homes) {
    const part = (t - h.drop) / FALL_SECONDS;
    if (part <= 0 || part >= 1) continue;
    const from = sled(h.drop);
    const x = from.x + (h.x - from.x) * ease(part) + Math.sin(part * 9 + h.kind) * 5;
    const y = from.y + (h.y - 8 - from.y) * part;
    stamp(g, sprites.flight('parachute')[version(v, h.kind)], x, y, 0.95 * size);
    drawItem(g, h.toy.toy, x, y + 4 * size, 21 * size, version(v, h.kind), h.toy.stage);
  }

  const at = sled(t);
  g.save();
  g.translate(at.x, at.y);
  g.rotate(at.a * 0.55);
  drawTeam(g, v, t, size * 0.85, homes.filter((h) => h.drop > t).map((h) => h.toy), dream);
  g.restore();
}

/** Santa in his sleigh, flying to the right. Pulled by snow sheep, who have been looking forward to this all year. */
function drawTeam(g: CanvasRenderingContext2D, v: Picture, t: number, z: number, toys: { toy: ItemId; stage: Dream }[], dream: Dream): void {
  const now = version(v, 0);
  g.strokeStyle = C.mustard;
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(46 * z, -14 * z);
  g.quadraticCurveTo(80 * z, 0, 156 * z, -16 * z);
  g.stroke();
  for (const [i, x] of [92, 150].entries()) {
    const hop = v.still ? 0 : Math.sin(t * 9 + i * 1.7) * 5;
    stamp(g, sprites.flight('flyingSheep', dream)[version(v, i)], x * z, (6 + hop) * z, z);
  }
  stamp(g, sprites.santa('fly', 0, dream)[now], -4 * z, 10 * z, z * 0.82);
  toys.slice(0, 9).forEach((x, i) => drawItem(g, x.toy, (-38 + (i % 3) * 9) * z, (-22 - Math.floor(i / 3) * 10) * z, 18 * z, now, x.stage));
  stamp(g, sprites.flight('flyingSleigh', dream)[now], 0, 0, z);
  for (let i = 0; i < 9; i++) {
    const back = ((t * 1.6 + i / 9) % 1) * 130;
    g.globalAlpha = 1 - back / 130;
    stamp(g, sprites.star()[version(v, i)], (-60 - back) * z, (12 + Math.sin(i * 2.6 + t * 4) * 11) * z, 0.9 * z);
  }
  g.globalAlpha = 1;
}

const UP = 0.5;
const DOWN = 0.7;
/** Over the village: the sleigh takes off on Christmas Eve and lands on New Year's Day. Uses the camera that is set. */
export function drawDeparture(g: CanvasRenderingContext2D, s: GameState, v: View, load: Stock, odd: Stock): void {
  if (!santaAway(s)) return;
  const part = (seasonOf(s) + v.alpha - EVE_TICK) / (YEAR_TICKS - EVE_TICK);
  if (part > UP && part < DOWN) return;
  const c = nodeCenter(s, { kind: 'building', id: ofKind(s, 'sleigh')!.id })!;
  const p = toScreen(c.x, c.y);
  const leaving = part <= UP;
  const far = leaving ? (part / UP) ** 2 : ((1 - part) / (1 - DOWN)) ** 2;
  const reach = Math.max(900, (v.width / v.camera.zoom) * 0.8);
  g.save();
  g.translate(p.x + (leaving ? far : -far) * reach, p.y - 14 - far * reach * 0.62);
  g.rotate((leaving ? -0.5 : 0.42) * Math.min(1, far * 6));
  drawTeam(g, v, v.time, 1.25, leaving ? toysIn(load, odd).filter((_, i, all) => i % Math.ceil(all.length / 9) === 0) : [], dreamOf(s, c));
  g.restore();
}
