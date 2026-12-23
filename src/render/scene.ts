import { BUILDINGS, type BuildableId } from '../data/buildings';
import type { ItemId, Stock } from '../data/items';
import { BUILDING_NAMES } from '../data/strings';
import { CHEER_RADIUS, EVE_TICK, MARE_FLEES_AFTER, TICKS_PER_SECOND, YEAR_TICKS } from '../data/tuning';
import { santaAway, seasonOf, yearOf } from '../sim/calendar';
import { depthAt, type Patch } from '../sim/dread';
import { elvesOn } from '../sim/elves';
import { factoryState, missingItems } from '../sim/factories';
import {
  count, nodeCenter, sameNode, sum,
  type Building, type Elf, type GameState, type Mare, type NodeRef, type Ribbon, type Source, type Vec,
} from '../sim/state';
import { carriable, ribbonItem } from '../sim/stock';
import { dim, dreamOf, findDark, onlyInDark, TILE_CIRCLE } from './dark';
import { curve, DRAWINGS_PER_SECOND, random, stamp, VARIANTS, wobble, type Sprite } from './crayon';
import type { Effects } from './effects';
import { drawDarkFog, drawFog, FOG_COLOR, hidingPlaces } from './fog';
import { drawGround } from './ground';
import { drawItem } from './items';
import { toScreen, viewToWorld, type Camera } from './iso';
import { mood, type Dream } from '../mood';
import { C, ITEM_COLORS } from './palette';
import { sprites } from './sprites';
import { SHOWCASE } from './sprites/buildings';
import type { Hat, Pose } from './sprites/elf';

export interface View {
  camera: Camera;
  width: number;
  height: number;
  dpr: number;
  /** Real time in seconds, for animation only. */
  time: number;
  /** Positions one step ago, and how far between the two steps we are. */
  before: Map<number, Vec>;
  alpha: number;
  hover?: NodeRef;
  selected?: { kind: 'node'; ref: NodeRef } | { kind: 'ribbon'; id: number };
  drag?: { from: NodeRef; to: Vec; valid: NodeRef[] };
  ghost?: { kind: BuildableId; at: Vec; ok: boolean };
  /** Places the current hint points at. */
  hint: NodeRef[];
  effects: Effects;
  /** Reduced motion: lines keep still and no snow falls. */
  still: boolean;
  /** How hard it is snowing, from 0 to 1. */
  storm: number;
  /** While fog melts, at New Year or in front of Santa: how far it has come, from 0 to 1. */
  melting?: number;
}

/** How high above the middle of its footprint each building reaches, for signs and for pointing at it. */
const HEIGHTS: Record<Building['kind'], number> = {
  sawmill: 82, paintkitchen: 72, stove: 84, spinnery: 82, cogworks: 78, workshop: 66, cabin: 80, kettle: 90, storehouse: 78, sleigh: 34,
};
/** Clicking mostly aims at the body, not at the chimney. */
const bodyOf = (b: Building): number => (b.kind === 'sleigh' ? 30 : 50);

/** Which of the three versions of a drawing to show now. Neighbours get different ones, so nothing flickers in step. */
export const version = (v: { time: number; still: boolean }, shift: number): number =>
  v.still ? 0 : (Math.floor(v.time * DRAWINGS_PER_SECOND) + shift) % VARIANTS;

function poly(g: CanvasRenderingContext2D, points: Vec[]): void {
  g.beginPath();
  for (const p of points) g.lineTo(p.x, p.y);
  g.closePath();
}

const diamond = (x: number, y: number, size: number, lift = 0): Vec[] =>
  [toScreen(x, y), toScreen(x + size, y), toScreen(x + size, y + size), toScreen(x, y + size)].map((p) => ({ x: p.x, y: p.y - lift }));

export function lerpPos(v: View, id: number, now: Vec): Vec {
  const b = v.before.get(id);
  // A big jump means the elf hopped aside, so do not smear it across the map.
  if (!b || Math.hypot(now.x - b.x, now.y - b.y) > 1) return now;
  return { x: b.x + (now.x - b.x) * v.alpha, y: b.y + (now.y - b.y) * v.alpha };
}

export const SANTA_ID = 0;

// ---------------------------------------------------------------- ribbons

export function ribbonCurve(s: GameState, r: { from: NodeRef; to: NodeRef | Vec }): Vec[] {
  const from = nodeCenter(s, r.from);
  const to = 'kind' in r.to ? nodeCenter(s, r.to) : r.to;
  if (!from || !to) return [];
  const a = toScreen(from.x, from.y);
  const b = toScreen(to.x, to.y);
  // A slight bend keeps ribbons in opposite directions apart.
  const mx = (a.x + b.x) / 2 - (b.y - a.y) * 0.14;
  const my = (a.y + b.y) / 2 + (b.x - a.x) * 0.14;
  const out: Vec[] = [];
  for (let i = 0; i <= 24; i++) {
    const t = i / 24;
    const u = 1 - t;
    out.push({ x: u * u * a.x + 2 * u * t * mx + t * t * b.x, y: u * u * a.y + 2 * u * t * my + t * t * b.y });
  }
  return out;
}
export const ribbonTag = (s: GameState, r: Ribbon): Vec | undefined => ribbonCurve(s, r)[12];

/** A gift ribbon lying on the snow, with stitches that travel in its direction and a bow at the end. */
function drawRibbon(g: CanvasRenderingContext2D, line: Vec[], item: ItemId | undefined, strong: boolean, v: View, seed: number): void {
  if (!line.length) return;
  g.lineCap = g.lineJoin = 'round';
  const shaky = wobble(line, random(seed), random(seed * 3 + version(v, seed)));
  const trace = (dx = 0): void => {
    g.beginPath();
    for (const p of shaky) g.lineTo(p.x + dx, p.y);
    g.stroke();
  };
  const color = item ? ITEM_COLORS[item] : C.mustard;
  g.globalAlpha = strong ? 1 : 0.62;
  g.strokeStyle = C.pencil;
  g.lineWidth = strong ? 11 : 9;
  trace();
  g.strokeStyle = color;
  g.lineWidth = strong ? 8 : 6;
  trace();
  g.globalAlpha *= 0.35;
  g.strokeStyle = C.white;
  g.lineWidth = 1.6;
  trace(1.8);
  g.globalAlpha = strong ? 1 : 0.62;
  g.strokeStyle = color === C.white ? C.tin : C.paper;
  g.lineWidth = 2;
  g.setLineDash([5, 9]);
  g.lineDashOffset = -v.time * 22;
  trace();
  g.setLineDash([]);
  if (item) {
    const p = shaky[Math.floor(shaky.length * 0.78)];
    g.fillStyle = color;
    g.strokeStyle = C.pencil;
    g.lineWidth = 1.8;
    for (const side of [-1, 1]) {
      g.beginPath();
      for (const q of curve([p, { x: p.x + side * 6, y: p.y - 9 }, { x: p.x + side * 12, y: p.y - 6 }, { x: p.x + side * 10, y: p.y + 1 }], true)) g.lineTo(q.x, q.y);
      g.closePath();
      g.fill();
      g.stroke();
    }
  }
  g.globalAlpha = 1;
}

function drawTag(g: CanvasRenderingContext2D, s: GameState, r: Ribbon, strong: boolean): void {
  const p = ribbonTag(s, r);
  if (!p) return;
  const n = elvesOn(s, r.id).length;
  const item = ribbonItem(s, r);
  g.fillStyle = n ? C.paper : C.mustard;
  g.strokeStyle = C.pencil;
  g.lineWidth = strong ? 3 : 2;
  g.beginPath();
  g.roundRect(p.x - 21, p.y - 12, 42, 24, 8);
  g.fill();
  g.stroke();
  drawItem(g, item, p.x - 9, p.y, 15);
  if (!carriable(s, r.from, r.to).includes(item)) {
    // A new blueprint can leave a ribbon without a purpose.
    g.beginPath(); g.moveTo(p.x - 18, p.y + 8); g.lineTo(p.x, p.y - 8); g.stroke();
  }
  label(g, String(n), p.x + 10, p.y + 1, 15);
}

export function label(g: CanvasRenderingContext2D, text: string, x: number, y: number, size: number): void {
  g.font = `${size * 1.15}px "Patrick Hand", "Segoe Print", "Comic Sans MS", cursive`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = C.pencil;
  g.fillText(text, x, y);
}

// ---------------------------------------------------------------- things on the map

function glowAround(g: CanvasRenderingContext2D, p: Vec, rx: number, ry: number): void {
  g.globalAlpha = 0.45;
  g.fillStyle = C.mustard;
  g.beginPath();
  g.ellipse(p.x, p.y, rx, ry, 0, 0, Math.PI * 2);
  g.fill();
  g.globalAlpha = 1;
}

/** What a sleigh leaves behind. Toys can still be stacked here for next year. */
function tracks(g: CanvasRenderingContext2D): void {
  g.strokeStyle = C.shadow;
  g.lineWidth = 6;
  g.lineCap = 'round';
  for (const side of [-1, 1]) {
    g.beginPath();
    g.moveTo(-58 + side * 14, side * 13);
    g.quadraticCurveTo(4, side * 17 - 2, 66 + side * 8, side * 11 - 4);
    g.stroke();
  }
}

/** One entry for each toy of a pile, the ones that were made in the dark first. */
export const toysIn = (stock: Stock, odd: Stock): { toy: ItemId; stage: Dream }[] =>
  (Object.keys(stock) as ItemId[]).flatMap((toy) => Array.from({ length: stock[toy]! }, (_, i) => ({ toy, stage: i < count(odd, toy) ? 2 : 0 as Dream })));

function drawBuilding(g: CanvasRenderingContext2D, s0: GameState, b: Building, v: View, glow: boolean, gone: boolean): void {
  const mid = toScreen(b.at.x + b.size / 2, b.at.y + b.size / 2);
  const dream = dreamOf(s0, { x: b.at.x + b.size / 2, y: b.at.y + b.size / 2 });
  const stage = dream ? 2 : 0;
  const busy = factoryState(b) === 'working';
  const now = version(v, b.id);
  if (glow) glowAround(g, mid, b.size * 40, b.size * 20);

  if (b.workLeft > 0) {
    // The sketch is coloured in from the ground up.
    stamp(g, sprites.building(b.kind, 'plan', dream)[now], mid.x, mid.y);
    const done = 1 - b.workLeft / (BUILDINGS[b.kind].work * TICKS_PER_SECOND);
    const s = sprites.building(b.kind, 'rest', dream)[now];
    const bottom = mid.y - s.oy + s.h;
    const top = bottom - (s.h - 6) * done;
    g.save();
    g.beginPath();
    g.moveTo(mid.x - s.ox, bottom);
    for (let i = 0; i <= 8; i++) g.lineTo(mid.x - s.ox + (s.w * i) / 8, top + (i % 2 ? 5 : -3));
    g.lineTo(mid.x - s.ox + s.w, bottom);
    g.clip();
    stamp(g, s, mid.x, mid.y);
    g.restore();
    if (b.kind === 'workshop') drawItem(g, (b.nextRecipe ?? b.recipe)!.out, mid.x + SHOWCASE.x, mid.y + SHOWCASE.y, 20, now, stage);
    return;
  }

  // Working buildings bounce a little; the sack swells as it fills.
  const bounce = busy && !v.still ? 1 + Math.sin(v.time * 9 + b.id) * 0.012 : 1;
  const swell = b.kind === 'storehouse' ? 0.9 + Math.min(1, sum(b.output) / 80) * 0.16 : 1;
  g.save();
  g.translate(mid.x, mid.y);
  g.scale(swell * (2 - bounce), swell * bounce);
  if (gone) tracks(g);
  else stamp(g, sprites.building(b.kind, busy ? 'work' : 'rest', dream)[now], 0, 0);
  g.restore();

  if (b.kind === 'workshop') drawItem(g, (b.nextRecipe ?? b.recipe)!.out, mid.x + SHOWCASE.x, mid.y + SHOWCASE.y, 20, now, stage);
  if (b.kind === 'cabin') label(g, ['z', 'z z', 'z z z'][Math.floor(v.time * 1.2) % 3], mid.x + 44, mid.y - 84, 15);
  if (b.kind === 'sleigh') {
    // The pile of toys grows: this is what the player is working for.
    const PER_ROW = 9;
    toysIn(b.input, b.odd).slice(-54).forEach((t, i) => {
      const row = Math.floor(i / PER_ROW);
      const col = i % PER_ROW;
      drawItem(g, t.toy, mid.x - 46 + col * 11.5 + (row % 2) * 5, mid.y - 22 - row * 7 + Math.abs(col - 4) * 1.6, 20, 0, t.stage);
    });
  }
}

function drawSigns(g: CanvasRenderingContext2D, b: Building, v: View): void {
  const mid = toScreen(b.at.x + b.size / 2, b.at.y + b.size / 2);
  const y = mid.y - HEIGHTS[b.kind] - 18;
  const state = factoryState(b);
  if (state === 'building' || state === 'working') {
    const total = state === 'building' ? BUILDINGS[b.kind].work * TICKS_PER_SECOND : b.recipe!.seconds * TICKS_PER_SECOND;
    const part = state === 'building' ? 1 - b.workLeft / total : b.progress / total;
    g.fillStyle = C.paper;
    g.strokeStyle = C.pencil;
    g.lineWidth = 2;
    g.beginPath(); g.roundRect(mid.x - 22, y + 10, 44, 9, 4); g.fill();
    g.fillStyle = state === 'building' ? C.mustard : C.spruce;
    g.beginPath(); g.roundRect(mid.x - 22, y + 10, Math.max(6, 44 * part), 9, 4); g.fill();
    g.beginPath(); g.roundRect(mid.x - 22, y + 10, 44, 9, 4); g.stroke();
  }
  if (state !== 'hungry' && state !== 'full') return;
  const items = state === 'full' ? [b.recipe!.out] : missingItems(b);
  const w = 20 + items.length * 24;
  const bob = Math.sin(v.time * 3 + b.id) * 2;
  g.fillStyle = C.paper;
  g.strokeStyle = C.pencil;
  g.lineWidth = 2;
  g.beginPath();
  g.roundRect(mid.x - w / 2, y - 14 + bob, w, 28, 10);
  g.fill();
  g.setLineDash(state === 'hungry' ? [5, 4] : []);
  g.stroke();
  g.setLineDash([]);
  items.forEach((it, i) => drawItem(g, it, mid.x - w / 2 + 14 + i * 24, y + bob, 18));
  label(g, state === 'full' ? '!' : '?', mid.x + w / 2 - 9, y + bob, 17);
}

function drawSource(g: CanvasRenderingContext2D, s: GameState, src: Source, t: Vec, glow: boolean, v: View): void {
  const p = toScreen(t.x + 0.5, t.y + 0.5);
  if (glow) glowAround(g, p, 34, 17);
  stamp(g, sprites.source(src.item, t.x * 2 + t.y, dreamOf(s, { x: t.x + 0.5, y: t.y + 0.5 }))[version(v, t.x + t.y * 2)], p.x, p.y);
}

function hatOf(e: Elf): Hat {
  if (e.task?.kind === 'build') return 'builder';
  if (e.task?.kind === 'haul') return e.task.from.kind === 'source' ? 'gatherer' : 'carrier';
  return 'idle';
}

/** Draws a figure that faces the way it walks. */
function figure(g: CanvasRenderingContext2D, s: Sprite, x: number, y: number, flip: boolean): void {
  g.save();
  g.translate(x, y);
  if (flip) g.scale(-1, 1);
  stamp(g, s, 0, 0);
  g.restore();
}

function motion(v: View, id: number, now: Vec): { walking: boolean; left: boolean } {
  const b = v.before.get(id);
  if (!b) return { walking: false, left: false };
  const [dx, dy] = [now.x - b.x, now.y - b.y];
  return { walking: Math.hypot(dx, dy) > 1e-4, left: dx - dy < -1e-4 };
}

function drawElf(g: CanvasRenderingContext2D, s: GameState, e: Elf, pos: Vec, v: View): void {
  const p = toScreen(pos.x, pos.y);
  // Elves share tiles; nudge each a little so that a crowd still looks like a crowd.
  p.x += (e.look % 17) - 8;
  p.y += (e.look % 7) - 3;
  const { walking, left } = motion(v, e.id, e.pos);
  const beat = Math.floor(v.time * DRAWINGS_PER_SECOND) + e.look;
  const cheered = !santaAway(s) && Math.hypot(e.pos.x - s.santa.pos.x, e.pos.y - s.santa.pos.y) < 1.6;
  let pose: Pose = 'stand';
  if (e.carry) pose = walking ? 'carry' : 'hold';
  else if (walking) pose = 'walk';
  else if (e.phase === 'gather' || e.phase === 'build') pose = 'work';
  else if (e.phase === 'wait' && e.timer > 20 && beat % 6 < 2) pose = 'work';
  else if (!e.task && cheered && beat % 40 < 14) pose = 'work';
  else if (!e.task && e.look % 3 === 0) pose = 'sleep';
  const jump = v.effects.jump(v.time, e.look);
  const drawing = pose === 'work' ? Math.floor(beat / 2) : beat;
  const now = version(v, e.id);
  figure(g, sprites.elf(hatOf(e), pose, drawing, e.look, dreamOf(s, pos))[now], p.x, p.y - jump, left);
  if (e.carry) {
    const lift = pose === 'carry' && drawing % 2 ? 3.5 : 0;
    for (let i = 0; i < e.carry.count; i++) drawItem(g, e.carry.item, p.x + (i - (e.carry.count - 1) / 2) * 15, p.y - 53 - lift - jump, 20, now, i < (e.carry.odd ?? 0) ? 2 : 0);
  } else if (pose === 'sleep') {
    label(g, ['z', 'z z', ''][Math.floor(v.time * 1.3 + e.look) % 3], p.x + 17, p.y - 46, 13);
  } else if (e.phase === 'wait' && e.timer > 10) {
    label(g, '…', p.x + 17, p.y - 44, 18);
  }
}

function drawSanta(g: CanvasRenderingContext2D, s: GameState, pos: Vec, v: View): void {
  const p = toScreen(pos.x, pos.y);
  const { walking, left } = motion(v, SANTA_ID, s.santa.pos);
  figure(g, sprites.santa(walking ? 'walk' : 'stand', Math.floor(v.time * DRAWINGS_PER_SECOND), dreamOf(s, pos))[version(v, 1)], p.x, p.y, left);
}

/** How far elves are slow. Overlapping patches each show their own line. */
function drawEdge(g: CanvasRenderingContext2D, d: Patch, v: View): void {
  const p = toScreen(d.at.x, d.at.y);
  g.globalAlpha = 0.4;
  g.strokeStyle = '#B98BE8';
  g.lineWidth = 2.5;
  g.setLineDash([4, 12]);
  g.lineDashOffset = v.still ? 0 : v.time * 5;
  g.beginPath();
  g.ellipse(p.x, p.y, d.size * TILE_CIRCLE, (d.size * TILE_CIRCLE) / 2, 0, 0, Math.PI * 2);
  g.stroke();
  g.setLineDash([]);
  g.globalAlpha = 1;
}

function drawMare(g: CanvasRenderingContext2D, s: GameState, m: Mare, v: View): void {
  const pos = lerpPos(v, m.id, m.pos);
  const p = toScreen(pos.x, pos.y);
  const fade = 1 - m.scared / (MARE_FLEES_AFTER * TICKS_PER_SECOND);
  g.globalAlpha = 0.25 + 0.7 * fade;
  // It shivers when Santa comes close.
  const shake = m.scared && !v.still ? Math.sin(v.time * 60) * 4 : 0;
  const goal = nodeCenter(s, { kind: 'building', id: m.target });
  const left = !goal || toScreen(goal.x, goal.y).x <= p.x + 1;
  figure(g, sprites.nightmare()[version(v, m.id)], p.x + shake, p.y - 26 + (v.still ? 0 : Math.sin(v.time * 2.4 + m.id) * 6), !left);
  g.globalAlpha = 1;
}

/** Points at nightmares that are outside the picture. */
export function drawWarnings(g: CanvasRenderingContext2D, s: GameState, v: View): void {
  g.setTransform(v.dpr, 0, 0, v.dpr, 0, 0);
  for (const m of s.mares) {
    const w = toScreen(m.pos.x, m.pos.y);
    const x = (w.x - v.camera.x) * v.camera.zoom + v.width / 2;
    const y = (w.y - v.camera.y) * v.camera.zoom + v.height / 2;
    const [px, py] = [Math.max(46, Math.min(v.width - 46, x)), Math.max(130, Math.min(v.height - 170, y))];
    if (Math.hypot(px - x, py - y) < 40) continue;
    g.fillStyle = '#2B2138';
    g.strokeStyle = '#E8402F';
    g.lineWidth = 3;
    g.beginPath(); g.arc(px, py, 30 + (v.still ? 0 : Math.sin(v.time * 6) * 2), 0, Math.PI * 2); g.fill(); g.stroke();
    stamp(g, sprites.nightmare()[version(v, m.id)], px + 3, py + 22, 0.42);
    const a = Math.atan2(y - py, x - px);
    g.fillStyle = '#E8402F';
    g.beginPath();
    for (const [r, t] of [[46, 0], [34, 0.32], [34, -0.32]]) g.lineTo(px + Math.cos(a + t) * r, py + Math.sin(a + t) * r);
    g.fill();
  }
}

/** Somebody watches from the fog, where the dark has come close. */
function watchers(g: CanvasRenderingContext2D, s: GameState, v: View): void {
  const r = random(63);
  const CLOSE = 5;
  for (const [i, place] of hidingPlaces().entries()) {
    const [size, beat] = [5 + r() * 8, r() * 9];
    if (i >= mood() * 30 && depthAt(s, place) < -CLOSE) continue;
    const { x, y } = toScreen(place.x, place.y);
    const open = v.still ? 1 : Math.min(1, Math.max(0, Math.sin(v.time * 0.5 + beat) * 3));
    if (open <= 0) continue;
    g.fillStyle = mood() >= 0.85 ? '#E8402F' : '#FFE36B';
    for (const e of [-1, 1]) { g.beginPath(); g.ellipse(x + e * size * 1.5, y, size, size * 0.55 * open, e * -0.35, 0, Math.PI * 2); g.fill(); }
    g.fillStyle = '#1B1422';
    for (const e of [-1, 1]) { g.beginPath(); g.ellipse(x + e * size * 1.5, y, size * 0.2, size * 0.5 * open, 0, 0, Math.PI * 2); g.fill(); }
  }
}

/** Deep in the dream only Santa carries a light. */
function darkness(g: CanvasRenderingContext2D, v: View, santa: Vec): void {
  const deep = Math.max(0, mood() - 0.2) * 0.46;
  if (deep <= 0) return;
  const x = (santa.x - v.camera.x) * v.camera.zoom + v.width / 2;
  const y = (santa.y - v.camera.y) * v.camera.zoom + v.height / 2;
  g.save();
  g.setTransform(v.dpr, 0, 0, v.dpr, 0, 0);
  const far = Math.max(v.width, v.height) * 0.62;
  const light = g.createRadialGradient(x, y, CHEER_RADIUS * 26 * v.camera.zoom, x, y, far);
  light.addColorStop(0, 'rgba(22,10,34,0)');
  light.addColorStop(0.45, `rgba(22,10,34,${deep * 0.6})`);
  light.addColorStop(1, `rgba(22,10,34,${deep})`);
  g.fillStyle = light;
  g.fillRect(0, 0, v.width, v.height);
  g.restore();
}

/** From morning paper to the blue evening of Christmas, and back. The player feels the time of year without looking at the calendar. */
function evening(g: CanvasRenderingContext2D, s: GameState, v: View): void {
  const part = seasonOf(s) / YEAR_TICKS;
  const eve = EVE_TICK / YEAR_TICKS;
  // The very first year begins in the morning. After that it gets light again in January.
  const t = Math.min(1, Math.max(0, (part - 0.25) / (eve - 0.25), yearOf(s) > 1 ? 1 - part / 0.08 : 0));
  if (t <= 0) return;
  const deep = t * (1 - mood() * 0.75);
  const at = (a: number, b: number): number => Math.round(a + (b - a) * deep);
  g.save();
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalCompositeOperation = 'multiply';
  g.fillStyle = `rgb(${at(255, 172)},${at(255, 184)},${at(255, 224)})`;
  g.fillRect(0, 0, g.canvas.width, g.canvas.height);
  g.restore();
  if (t < 0.35) return;
  // Lamps are lit one building after another.
  for (const b of s.buildings) {
    if (b.workLeft > 0 || b.kind === 'sleigh' || b.kind === 'storehouse') continue;
    const m = toScreen(b.at.x + b.size / 2, b.at.y + b.size / 2);
    g.fillStyle = C.mustard;
    for (const [r, a] of [[30, 0.1], [19, 0.14], [10, 0.2]]) {
      g.globalAlpha = a * Math.min(1, (t - 0.35) * 3) * (v.still ? 1 : 0.9 + Math.sin(v.time * 3 + b.id) * 0.1);
      g.beginPath();
      g.ellipse(m.x - 24, m.y, r * 1.2, r, 0, 0, Math.PI * 2);
      g.fill();
    }
  }
  g.globalAlpha = 1;
}

// ---------------------------------------------------------------- the whole picture

export function drawScene(g: CanvasRenderingContext2D, s: GameState, v: View): void {
  const { camera: cam } = v;
  g.setTransform(v.dpr, 0, 0, v.dpr, 0, 0);
  g.fillStyle = FOG_COLOR;
  g.fillRect(0, 0, v.width, v.height);
  g.setTransform(v.dpr * cam.zoom, 0, 0, v.dpr * cam.zoom, v.dpr * (v.width / 2 - cam.x * cam.zoom), v.dpr * (v.height / 2 - cam.y * cam.zoom));
  g.imageSmoothingQuality = 'high';

  drawGround(g, s);
  // On top of it, wherever a nightmare has spread, its other face.
  const dark = findDark(s, v);
  if (dark) onlyInDark(g, (to) => drawGround(to, s, true));
  for (let y = 0; y < s.height; y++) {
    for (let x = 0; x < s.width; x++) {
      if (!s.tiles[y * s.width + x].path) continue;
      const p = toScreen(x + 0.5, y + 0.5);
      stamp(g, sprites.path(x * 2 + y, dreamOf(s, { x: x + 0.5, y: y + 0.5 }))[0], p.x, p.y);
    }
  }
  if (v.ghost) {
    g.strokeStyle = C.shadow;
    g.lineWidth = 1;
    g.beginPath();
    for (let i = 0; i <= s.width; i++) { const a = toScreen(i, 0), b = toScreen(i, s.height); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); }
    for (let i = 0; i <= s.height; i++) { const a = toScreen(0, i), b = toScreen(s.width, i); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); }
    g.stroke();
  }

  // Santa's cheer
  const santa = lerpPos(v, SANTA_ID, s.santa.pos);
  const sp = toScreen(santa.x, santa.y);
  const away = santaAway(s);
  for (let i = 0; i < (away ? 0 : 16); i++) {
    const a = (i / 16) * Math.PI * 2 + (v.still ? 0 : v.time * 0.25);
    g.globalAlpha = 0.75;
    stamp(g, sprites.star()[version(v, i)], sp.x + Math.cos(a) * CHEER_RADIUS * 45.25, sp.y + Math.sin(a) * CHEER_RADIUS * 22.6, 0.75);
  }
  g.globalAlpha = 1;

  const chosen = v.selected?.kind === 'ribbon' ? v.selected.id : undefined;
  const nodeOn = v.selected?.kind === 'node' ? v.selected.ref : v.hover;
  const strong = (r: Ribbon): boolean => r.id === chosen || (!!nodeOn && (sameNode(r.from, nodeOn) || sameNode(r.to, nodeOn)));
  for (const r of s.ribbons) drawRibbon(g, ribbonCurve(s, r), ribbonItem(s, r), strong(r), v, r.id);

  const glows = (ref: NodeRef): boolean =>
    (!!v.hover && sameNode(v.hover, ref)) || (v.selected?.kind === 'node' && sameNode(v.selected.ref, ref))
    || !!v.drag?.valid.some((n) => sameNode(n, ref));
  const things: { depth: number; draw: () => void }[] = [];
  for (const b of s.buildings) {
    const ref: NodeRef = { kind: 'building', id: b.id };
    things.push({ depth: b.at.x + b.at.y + b.size, draw: () => drawBuilding(g, s, b, v, glows(ref), away && b.kind === 'sleigh') });
  }
  for (const src of s.sources) {
    const glow = glows({ kind: 'source', id: src.id });
    for (const t of src.tiles) things.push({ depth: t.x + t.y + 1, draw: () => drawSource(g, s, src, t, glow, v) });
  }
  for (const e of s.elves) {
    const p = lerpPos(v, e.id, e.pos);
    things.push({ depth: p.x + p.y, draw: () => drawElf(g, s, e, p, v) });
  }
  if (!away) things.push({ depth: santa.x + santa.y, draw: () => drawSanta(g, s, santa, v) });
  things.sort((a, b) => a.depth - b.depth);
  for (const t of things) t.draw();
  drawFog(g, s, v.time, v.still, v.melting);
  if (dark || mood() > 0) {
    onlyInDark(g, (to) => drawDarkFog(to, s, v.time, v.still, v.melting), mood());
    dim(g, v, away ? undefined : sp, CHEER_RADIUS);
    watchers(g, s, v);
  }
  v.effects.draw(g, v.time);

  if (v.ghost) {
    const size = BUILDINGS[v.ghost.kind].size;
    g.globalAlpha = 0.7;
    g.fillStyle = v.ghost.ok ? C.spruce : C.berry;
    poly(g, diamond(v.ghost.at.x, v.ghost.at.y, size));
    g.fill();
    g.globalAlpha = 1;
    g.strokeStyle = C.pencil;
    g.lineWidth = 2.5;
    g.stroke();
    const m = toScreen(v.ghost.at.x + size / 2, v.ghost.at.y + size / 2);
    g.fillStyle = C.paper;
    if (v.ghost.ok) stamp(g, sprites.building(v.ghost.kind, 'plan')[version(v, 0)], m.x, m.y);
    label(g, v.ghost.ok ? BUILDING_NAMES[v.ghost.kind] : '✕', m.x, m.y - (v.ghost.ok ? HEIGHTS[v.ghost.kind] + 8 : 26), 16);
  }

  // The evening comes before the signs, which must stay easy to read.
  evening(g, s, v);
  darkness(g, v, sp);
  if (dark) for (const d of s.dark) drawEdge(g, d, v);
  for (const m of s.mares) drawMare(g, s, m, v);
  for (const b of s.buildings) drawSigns(g, b, v);
  for (const r of s.ribbons) drawTag(g, s, r, strong(r));

  for (const n of v.hint) {
    const c = nodeCenter(s, n);
    if (!c) continue;
    const p = toScreen(c.x, c.y);
    const y = p.y - 78 + Math.sin(v.time * 5) * 6;
    g.fillStyle = C.mustard;
    g.strokeStyle = C.pencil;
    g.lineWidth = 3;
    poly(g, [[-7, -24], [7, -24], [7, -4], [17, -4], [0, 16], [-17, -4], [-7, -4]].map(([dx, dy]) => ({ x: p.x + dx, y: y + dy })));
    g.fill(); g.stroke();
  }

  if (v.drag) {
    drawRibbon(g, ribbonCurve(s, v.drag), undefined, true, v, 7);
    for (const n of v.drag.valid) {
      const c = nodeCenter(s, n)!;
      const p = toScreen(c.x, c.y);
      const wave = Math.sin(v.time * 7) * 4;
      g.strokeStyle = C.pencil;
      g.lineWidth = 2.5;
      g.beginPath(); g.moveTo(p.x, p.y - 44); g.lineTo(p.x, p.y - 84); g.stroke(); // a small flag
      g.fillStyle = C.mustard;
      poly(g, [{ x: p.x, y: p.y - 84 }, { x: p.x + 24, y: p.y - 76 + wave }, { x: p.x, y: p.y - 66 }]);
      g.fill(); g.stroke();
    }
  }
}

// ---------------------------------------------------------------- what is under the pointer

function insidePoly(p: Vec, pts: Vec[]): boolean {
  let hit = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const a = pts[i];
    const b = pts[j];
    if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) hit = !hit;
  }
  return hit;
}

export interface Hit { ribbon?: number; node?: NodeRef }

/** What is under a point of the screen. A finger is not exact: it also finds what is within `reach` pixels, the nearest first. */
export function pick(s: GameState, v: View, view: Vec, reach = 0): Hit {
  const exact = pickAt(s, v, view);
  if (!reach || exact.node || exact.ribbon !== undefined) return exact;
  for (const r of [reach / 2, reach]) {
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      const near = pickAt(s, v, { x: view.x + Math.cos(a) * r, y: view.y + Math.sin(a) * r });
      if (near.node || near.ribbon !== undefined) return near;
    }
  }
  return exact;
}

function pickAt(s: GameState, v: View, view: Vec): Hit {
  const p = viewToWorld(v.camera, v.width, v.height, view);
  for (const r of [...s.ribbons].reverse()) {
    const t = ribbonTag(s, r);
    if (t && Math.abs(p.x - t.x) <= 23 && Math.abs(p.y - t.y) <= 14) return { ribbon: r.id };
  }
  const hits: { depth: number; node: NodeRef }[] = [];
  for (const b of s.buildings) {
    const base = diamond(b.at.x, b.at.y, b.size);
    const top = diamond(b.at.x, b.at.y, b.size, bodyOf(b));
    if (insidePoly(p, [top[0], top[1], base[1], base[2], base[3], top[3]])) hits.push({ depth: b.at.x + b.at.y + b.size, node: { kind: 'building', id: b.id } });
  }
  for (const src of s.sources) {
    for (const t of src.tiles) {
      const c = toScreen(t.x + 0.5, t.y + 0.5);
      const h = src.item === 'wood' ? 54 : 34;
      if (Math.abs(p.x - c.x) <= 24 && p.y <= c.y + 12 && p.y >= c.y - h) hits.push({ depth: t.x + t.y + 1, node: { kind: 'source', id: src.id } });
    }
  }
  hits.sort((a, b) => b.depth - a.depth);
  if (hits.length) return { node: hits[0].node };
  for (const r of s.ribbons) {
    if (ribbonCurve(s, r).some((q) => Math.hypot(q.x - p.x, q.y - p.y) < 11)) return { ribbon: r.id };
  }
  return {};
}
