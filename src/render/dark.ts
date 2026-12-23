import { DARK_START, GLOOM_REACH } from '../data/tuning';
import { depthAt } from '../sim/dread';
import type { GameState, Vec } from '../sim/state';
import { dreamAt, type Dream } from '../mood';
import { random } from './crayon';
import { toScreen } from './iso';
import type { View } from './scene';

/** How a thing at this place looks. */
export const dreamOf = (s: GameState, p: Vec): Dream => dreamAt(depthAt(s, p));

/** A circle of one tile on the map is this wide on the picture, and half as high. */
export const TILE_CIRCLE = 45.25;
/** The mask is small, because its edges are soft anyway. */
const SMALL = 0.25;

interface Sheet { canvas: HTMLCanvasElement; g: CanvasRenderingContext2D }
function sheet(): Sheet {
  const canvas = document.createElement('canvas');
  return { canvas, g: canvas.getContext('2d')! };
}
function clean({ canvas, g }: Sheet, w: number, h: number): void {
  if (canvas.width !== w || canvas.height !== h) Object.assign(canvas, { width: w, height: h });
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalCompositeOperation = 'source-over';
  g.globalAlpha = 1;
  g.clearRect(0, 0, w, h);
}

let disc: Sheet | undefined;
/** A round spot that is solid in the middle and soft at the rim. */
function spot(): HTMLCanvasElement {
  if (disc) return disc.canvas;
  disc = sheet();
  clean(disc, 128, 128);
  const soft = disc.g.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [at, a] of [[0, 1], [0.5, 0.96], [0.75, 0.6], [1, 0]]) soft.addColorStop(at, `rgba(0,0,0,${a})`);
  disc.g.fillStyle = soft;
  disc.g.fillRect(0, 0, 128, 128);
  return disc.canvas;
}

let mask: Sheet;
let haze: Sheet;
let page: Sheet;

/** Every dark place: around nightmares, where they have been, and around the gloom. */
function places(s: GameState): { at: Vec; size: number }[] {
  return [...s.dark, ...s.sources.filter((x) => x.item === 'gloom').map((x) => ({ at: x.center, size: GLOOM_REACH }))];
}

/** Paints where it is dark, as seen by the camera, for the functions below. False when none of it is in the picture. */
export function findDark(s: GameState, v: View): boolean {
  const all = places(s).map((d) => {
    const p = toScreen(d.at.x, d.at.y);
    return { ...d, x: (p.x - v.camera.x) * v.camera.zoom + v.width / 2, y: (p.y - v.camera.y) * v.camera.zoom + v.height / 2, r: d.size * TILE_CIRCLE * v.camera.zoom };
  }).filter((d) => d.x + d.r * 1.3 > 0 && d.x - d.r * 1.3 < v.width && d.y + d.r * 0.8 > 0 && d.y - d.r * 0.8 < v.height);
  mask ??= sheet();
  clean(mask, Math.ceil(v.width * SMALL), Math.ceil(v.height * SMALL));
  const { g } = mask;
  g.setTransform(SMALL, 0, 0, SMALL, 0, 0);
  const put = (x: number, y: number, r: number): void => { g.drawImage(spot(), x - r, y - r / 2, r * 2, r); };
  for (const d of all) {
    put(d.x, d.y, d.r * 1.12);
    if (d.size > 2) {
      const solid = d.r * 0.8;
      g.beginPath();
      g.ellipse(d.x, d.y, solid, solid / 2, 0, 0, Math.PI * 2);
      g.fill();
    }
    // The rim is ragged, and it breathes.
    const r = random(Math.round(d.at.x * 91 + d.at.y * 17));
    const count = Math.round(6 + Math.min(d.size, 14) * 2.5);
    for (let i = 0; i < count; i++) {
      const a = ((i + r()) / count) * Math.PI * 2;
      const breath = v.still ? 0 : Math.sin(v.time * 0.9 + i * 2.1) * 0.03;
      const out = d.r * (0.78 + r() * 0.16 + breath);
      put(d.x + Math.cos(a) * out, d.y + (Math.sin(a) * out) / 2, d.r * Math.min(0.4, (0.7 + r() * 0.7) / Math.max(DARK_START - 1, d.size)));
    }
  }
  return all.length > 0;
}

/** Draws something, and keeps only what lies in the dark. `all` from 0 to 1 lets some of it be seen everywhere. */
export function onlyInDark(g: CanvasRenderingContext2D, draw: (g: CanvasRenderingContext2D) => void, all = 0): void {
  page ??= sheet();
  clean(page, g.canvas.width, g.canvas.height);
  page.g.save();
  page.g.setTransform(g.getTransform());
  draw(page.g);
  page.g.restore();
  page.g.setTransform(1, 0, 0, 1, 0, 0);
  page.g.globalCompositeOperation = 'destination-in';
  if (all > 0) {
    haze ??= sheet();
    clean(haze, mask.canvas.width, mask.canvas.height);
    haze.g.drawImage(mask.canvas, 0, 0);
    haze.g.fillStyle = `rgba(0,0,0,${all})`;
    haze.g.fillRect(0, 0, haze.canvas.width, haze.canvas.height);
  }
  page.g.drawImage(all > 0 ? haze.canvas : mask.canvas, 0, 0, g.canvas.width, g.canvas.height);
  g.save();
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.drawImage(page.canvas, 0, 0);
  g.restore();
}

/** The light goes out in the dark, except around Santa. */
export function dim(g: CanvasRenderingContext2D, v: View, santa: Vec | undefined, reach: number): void {
  haze ??= sheet();
  clean(haze, mask.canvas.width, mask.canvas.height);
  const h = haze.g;
  h.drawImage(mask.canvas, 0, 0);
  if (santa) {
    h.setTransform(SMALL, 0, 0, SMALL, 0, 0);
    h.globalCompositeOperation = 'destination-out';
    h.globalAlpha = 0.85;
    const r = reach * TILE_CIRCLE * v.camera.zoom * 1.2;
    h.drawImage(spot(), (santa.x - v.camera.x) * v.camera.zoom + v.width / 2 - r, (santa.y - v.camera.y) * v.camera.zoom + v.height / 2 - r / 2, r * 2, r);
    h.globalAlpha = 1;
    h.setTransform(1, 0, 0, 1, 0, 0);
  }
  h.globalCompositeOperation = 'source-in';
  h.fillStyle = '#C9BCE0';
  h.fillRect(0, 0, haze.canvas.width, haze.canvas.height);
  g.save();
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalCompositeOperation = 'multiply';
  g.drawImage(haze.canvas, 0, 0, g.canvas.width, g.canvas.height);
  g.restore();
}
