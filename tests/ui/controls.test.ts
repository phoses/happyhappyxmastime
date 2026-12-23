import { beforeEach, expect, it, vi } from 'vitest';
import { Game } from '../../src/game';
import type { View } from '../../src/render/scene';
import { toScreen, viewToWorld, worldToView } from '../../src/render/iso';
import { nodeCenter, ofKind, type Vec } from '../../src/sim/state';

const [WIDTH, HEIGHT] = [375, 812];
type Listener = (e: object) => void;

let game: Game;
let view: View;
let controls: import('../../src/input/controls').Controls;
let fire: (type: string, x: number, y: number, pointerId?: number, pointerType?: string) => void;

beforeEach(async () => {
  vi.stubGlobal('innerWidth', WIDTH);
  vi.stubGlobal('innerHeight', HEIGHT);
  vi.stubGlobal('addEventListener', () => {});
  const { Controls } = await import('../../src/input/controls');
  const listeners: Record<string, Listener> = {};
  const canvas = { style: {}, addEventListener: (t: string, f: Listener) => { listeners[t] = f; }, setPointerCapture: () => {} };
  game = new Game();
  game.mode = 'play';
  const { x, y } = game.state.santa.pos;
  view = { camera: { ...toScreen(x, y), zoom: 1 }, width: WIDTH, height: HEIGHT } as View;
  controls = new Controls(canvas as unknown as HTMLCanvasElement, game, view);
  fire = (type, cx, cy, pointerId = 1, pointerType = 'touch') =>
    listeners[`pointer${type}`]({ clientX: cx, clientY: cy, pointerId, pointerType, button: type === 'move' ? -1 : 0, preventDefault: () => {} });
});

/** Where the storehouse is on the screen. */
const storehouse = (): Vec => {
  const c = nodeCenter(game.state, { kind: 'building', id: ofKind(game.state, 'storehouse')!.id })!;
  return worldToView(view.camera, WIDTH, HEIGHT, toScreen(c.x, c.y));
};
const orders = (): string[] => {
  const list: string[] = [];
  game.onCommand = (c) => list.push(c.do);
  return list;
};

it('one finger on open snow moves the view and gives no orders', () => {
  const list = orders();
  view.camera.x += 5000;
  const { x } = view.camera;
  fire('down', 200, 400);
  fire('move', 220, 400);
  fire('move', 260, 400);
  fire('up', 260, 400);
  expect(view.camera.x).toBe(x - 40);
  expect(controls.pan.x).toBe(-40);
  expect(list).toEqual([]);
  // The next tap is a tap again.
  fire('down', 200, 400);
  fire('up', 200, 400);
  expect(list).toEqual(['moveSanta']);
});

it('a mouse still sends Santa where the button is let go', () => {
  const list = orders();
  view.camera.x += 5000;
  fire('down', 200, 400, 1, 'mouse');
  fire('move', 260, 400, 1, 'mouse');
  fire('up', 260, 400, 1, 'mouse');
  expect(controls.pan.x).toBe(0);
  expect(list).toEqual(['moveSanta']);
});

it('the place between two fingers stays between them', () => {
  fire('down', 100, 300, 1);
  fire('down', 200, 300, 2);
  const held = viewToWorld(view.camera, WIDTH, HEIGHT, { x: 150, y: 300 });
  fire('move', 300, 360, 2);
  const now = viewToWorld(view.camera, WIDTH, HEIGHT, { x: 200, y: 330 });
  expect(view.camera.zoom).toBeGreaterThan(1.5);
  expect(now.x).toBeCloseTo(held.x);
  expect(now.y).toBeCloseTo(held.y);
});

it('a finger may miss a building by a little, a mouse may not', () => {
  // Down from the middle until the mouse has just left the building.
  const p = storehouse();
  const tap = (type: string): boolean => {
    controls.clear();
    fire('down', p.x, p.y, 1, type);
    fire('up', p.x, p.y, 1, type);
    return view.selected !== undefined;
  };
  while (tap('mouse')) p.y++;
  p.y += 3;
  expect(tap('mouse')).toBe(false);
  expect(tap('touch')).toBe(true);
});

it('a building dragged by a finger floats above it, and stands where it was seen', () => {
  controls.startBuilding('sawmill');
  fire('down', 200, 500);
  const under = { ...view.ghost!.at };
  fire('move', 200, 520);
  controls.frame(0, true);
  const seen = { ...view.ghost!.at };
  expect(seen.x + seen.y).toBeLessThan(under.x + under.y);
  let placed: Vec | undefined;
  game.onCommand = (c) => { if (c.do === 'place') placed = c.at; };
  fire('up', 200, 520);
  expect(placed).toEqual(seen);
});
