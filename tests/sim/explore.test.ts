import { expect, it } from 'vitest';
import { FOG } from '../../src/data/maps';
import { YEAR_TICKS } from '../../src/data/tuning';
import { ROAD_IDS, yearPlan } from '../../src/data/years';
import { execute } from '../../src/sim/commands';
import { worldRows } from '../../src/sim/explore';
import { keepsMapConnected } from '../../src/sim/flow';
import { index, newGame, tileOf, walkable, type GameState } from '../../src/sim/state';
import { pack, unpack } from '../../src/sim/village';
import { checkBooks, must, practice, run } from '../helpers';

const clear = (s: GameState): number => s.tiles.filter((t) => t.terrain !== 'fog').length;
/** A free tile in the village: may it be built on, or is some grove out of reach? */
const SITE = [{ x: 24, y: 27 }];
const at = (s: GameState, x: number, y: number): string => s.tiles[index(s, x, y)].terrain;

it.each(ROAD_IDS)('%s: Santa clears the fog by walking into it, from the first year on', (road) => {
  const s = newGame(yearPlan(road, 1), road);
  const before = clear(s);
  run(s, 1);
  expect(clear(s)).toBe(before);
  must(s, { do: 'moveSanta', dir: { x: 1, y: 0 } });
  let pieces = 0;
  run(s, 6, () => { pieces += s.events.filter((e) => e.type === 'cleared').length; });
  expect(s.santa.pos.x).toBeGreaterThan(43);
  expect(clear(s)).toBeGreaterThan(before + 50);
  // A good piece at a time, not at every step.
  expect(pieces).toBeGreaterThan(1);
  expect(pieces).toBeLessThan(8);
});

it('a click into the fog sends Santa all the way there', () => {
  const s = newGame(yearPlan('christmas', 1), 'christmas');
  expect(at(s, 43, 19)).toBe('fog');
  must(s, { do: 'moveSanta', to: { x: 43.5, y: 19.5 } });
  run(s, 15);
  expect(tileOf(s.santa.pos)).toEqual({ x: 43, y: 19 });
  expect(s.santa.target ?? s.santa.seek).toBeUndefined();
  expect(s.sources.some((x) => x.item === 'ore')).toBe(true);
});

it('a corner that never clears is as good a place to click as any', () => {
  const s = newGame(yearPlan('christmas', 1), 'christmas');
  must(s, { do: 'moveSanta', to: { x: 0.5, y: 0.5 } });
  run(s, 40);
  expect(s.santa.target ?? s.santa.seek).toBeUndefined();
  expect(walkable(s, tileOf(s.santa.pos).x, tileOf(s.santa.pos).y)).toBe(true);
});

it.each(ROAD_IDS)('%s: wherever he goes, groves come out whole and building stays possible', (road) => {
  const world = worldRows(road);
  for (const [tx, ty] of [[50, 25], [12, 35], [13, 12], [20, 49], [46, 50], [30, 5]]) {
    const s = newGame(yearPlan(road, 1), road);
    must(s, { do: 'moveSanta', to: { x: tx + 0.5, y: ty + 0.5 } });
    run(s, 25, () => {
      if (!s.events.some((e) => e.type === 'cleared')) return;
      expect(keepsMapConnected(s, SITE), `${tx},${ty}`).toBe(true);
      // No scraps of fog in the middle of clear ground.
      s.tiles.forEach((t, i) => {
        const [x, y] = [i % s.width, Math.floor(i / s.width)];
        if (t.terrain !== 'fog' || world[y][x] === FOG || !x || !y || x === s.width - 1 || y === s.height - 1) return;
        expect([at(s, x + 1, y), at(s, x - 1, y), at(s, x, y + 1), at(s, x, y - 1)], `${x},${y}`).toContain('fog');
      });
      for (const x of s.sources) for (const t of x.tiles) for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        if ((world[t.y + dy]?.[t.x + dx] ?? FOG) !== FOG) expect(at(s, t.x + dx, t.y + dy)).not.toBe('fog');
      }
    });
    expect(clear(s)).toBeGreaterThan(550);
    // New Year opens its own piece on top, and finds no grove twice.
    s.tick = YEAR_TICKS - 1;
    run(s, 0.05, checkBooks);
    const tiles = s.sources.flatMap((x) => x.tiles.map((t) => index(s, t.x, t.y)));
    expect(new Set(tiles).size).toBe(tiles.length);
    expect(keepsMapConnected(s, SITE)).toBe(true);
  }
});

it('explored land is saved, and a village from before it could be explored is still welcome', () => {
  const s = newGame(yearPlan('nightmare', 1), 'nightmare');
  must(s, { do: 'moveSanta', to: { x: 43.5, y: 19.5 } });
  run(s, 15);
  const v = JSON.parse(JSON.stringify(pack(s)));
  expect(unpack(v)!.tiles).toEqual(s.tiles);
  expect(unpack({ ...v, seen: '1' })).toBeUndefined();
  const old = JSON.parse(JSON.stringify(pack(newGame(yearPlan('nightmare', 1), 'nightmare'))));
  delete old.seen;
  expect(clear(unpack(old)!)).toBe(clear(newGame(yearPlan('nightmare', 1), 'nightmare')));
});

it('the practice place keeps its fog', () => {
  const s = practice();
  const before = clear(s);
  execute(s, { do: 'moveSanta', dir: { x: -1, y: -1 } });
  run(s, 10);
  expect(clear(s)).toBe(before);
});
