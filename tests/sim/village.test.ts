import { expect, it } from 'vitest';
import { EVE_TICK, YEAR_TICKS } from '../../src/data/tuning';
import { ROAD_IDS, TUTORIAL, WRITTEN_YEARS, yearPlan } from '../../src/data/years';
import { yearOf } from '../../src/sim/calendar';
import { execute } from '../../src/sim/commands';
import { add, count, newGame, ofKind, type GameState } from '../../src/sim/state';
import { pack, unpack } from '../../src/sim/village';
import { bld, checkBooks, finished, kind, must, run, src } from '../helpers';

const [one, two] = [1, 2].map((y) => yearPlan('nightmare', y));

/** A small village at work: a mill, a ribbon, and tops in the sleigh. */
function lived(): { s: GameState; mill: number; ribbon: number } {
  const s = newGame(one, 'nightmare');
  const mill = must(s, { do: 'place', kind: 'sawmill', at: { x: 22, y: 25 } });
  const ribbon = must(s, { do: 'ribbon', from: src(s, 'wood'), to: bld(mill) });
  must(s, { do: 'ribbon', from: bld(mill), to: kind(s, 'storehouse') });
  run(s, 60);
  add(ofKind(s, 'sleigh')!.input, 'top', 3);
  add(s.ledger.gained, 'top', 3);
  return { s, mill, ribbon };
}
const untilNewYear = (s: GameState): void => run(s, (YEAR_TICKS - (s.tick % YEAR_TICKS)) / 20, checkBooks);

it('nothing in the village changes at New Year, except that there is more of it', () => {
  const { s, mill, ribbon } = lived();
  s.tick = YEAR_TICKS - 2;
  run(s, 0.05);
  const old = structuredClone(s);
  run(s, 0.05, checkBooks);
  expect(yearOf(s)).toBe(2);
  expect(s.goal).toEqual({ minimums: two.minimums, total: two.total });
  expect(s.events).toContainEqual({ type: 'newYear' });
  expect(finished(s, mill)).toBe(true);
  expect(s.ribbons.map((r) => r.id)).toContain(ribbon);
  expect(s.elves).toHaveLength(two.elves);
  expect(s.elves.slice(0, one.elves).map((e) => [e.id, e.job])).toEqual(old.elves.map((e) => [e.id, e.job]));
  expect(s.tiles.filter((t) => t.path).length).toBeGreaterThanOrEqual(old.tiles.filter((t) => t.path).length);
  const planks = count(ofKind(s, 'storehouse')!.output, 'plank');
  run(s, 60, checkBooks);
  expect(count(ofKind(s, 'storehouse')!.output, 'plank')).toBeGreaterThan(planks);
});

it('elves from cabins stay as well', () => {
  const { s } = lived();
  s.available.push('cabin');
  for (const item of ['plank', 'cloth'] as const) {
    add(ofKind(s, 'storehouse')!.output, item, 20);
    add(s.ledger.gained, item, 20);
  }
  must(s, { do: 'place', kind: 'cabin', at: { x: 31, y: 24 } });
  run(s, 30);
  expect(s.elves).toHaveLength(one.elves + 2);
  untilNewYear(s);
  expect(s.elves).toHaveLength(two.elves + 2);
});

it('fog cannot be built on, and clears at New Year', () => {
  const { s } = lived();
  const ore = { x: 42, y: 19 };
  expect(s.tiles[ore.y * s.width + ore.x].terrain).toBe('fog');
  expect(execute(s, { do: 'place', kind: 'sawmill', at: ore })).toMatchObject({ reason: 'outside' });
  expect(s.sources.some((x) => x.item === 'ore')).toBe(false);
  untilNewYear(s);
  expect(s.tiles[ore.y * s.width + ore.x].terrain).toBe('snow');
  expect(s.sources.some((x) => x.item === 'ore')).toBe(true);
  expect(execute(s, { do: 'place', kind: 'sawmill', at: ore })).toMatchObject({ ok: true });
});

it.each(ROAD_IDS)('%s: every year is the same place with less fog, and never a square', (road) => {
  const clear = (rows: string[]): number => rows.join('').replaceAll('?', '').length;
  for (let year = 1; year <= WRITTEN_YEARS; year++) {
    const { map } = yearPlan(road, year);
    const size = map.length;
    for (const [x, y] of [[0, 0], [size - 1, 0], [0, size - 1], [size - 1, size - 1]]) expect(map[y][x]).toBe('?');
    // The fog must not end in a straight line where the map does.
    const rim = [map[0], map[size - 1], map.map((row) => row[0]).join(''), map.map((row) => row[size - 1]).join('')].join('');
    expect(rim.replaceAll('?', '').length).toBeLessThan(size * 0.2);
    if (year === 1) continue;
    const before = yearPlan(road, year - 1).map;
    expect(clear(map)).toBeGreaterThan(clear(before) * 1.08);
    before.forEach((row, y) => [...row].forEach((c, x) => { if (c !== '?') expect(map[y][x]).toBe(c); }));
  }
  expect(yearPlan(road, WRITTEN_YEARS + 5).map).toEqual(yearPlan(road, WRITTEN_YEARS).map);
  expect(TUTORIAL.map[0][0]).toBe('?');
});

it.each([['in the middle of a year', 700], ['while Santa is away', EVE_TICK + 50], ['on New Year\'s Day', YEAR_TICKS], ['in the second year', YEAR_TICKS + 900]])('a village saved %s comes back as it was and goes on in the same way', (_, until) => {
  const { s } = lived();
  run(s, (until - s.tick) / 20);
  const v = JSON.parse(JSON.stringify(pack(s)));
  expect(JSON.stringify(v).length).toBeLessThan(40_000);
  const again = unpack(v)!;
  expect(again.goal).toEqual(s.goal);
  run(s, 60);
  run(again, 60, checkBooks);
  expect(again.elves).toEqual(s.elves);
  expect(again.buildings).toEqual(s.buildings);
  expect(again.past).toEqual(s.past);
});

it('a list that a late letter has changed is saved as it is', () => {
  const { s } = lived();
  s.goal.minimums.teddy! += 4;
  s.goal.total += 4;
  expect(unpack(JSON.parse(JSON.stringify(pack(s))))!.goal).toEqual(s.goal);
});

it('the dark is saved with the village, and a village from before it could spread is still welcome', () => {
  const { s } = lived();
  s.dark.push({ at: { x: 23, y: 26 }, size: 4.5 });
  const v = JSON.parse(JSON.stringify(pack(s)));
  expect(unpack(v)!.dark).toEqual(s.dark);
  delete v.dark;
  for (const b of v.buildings) delete b.odd;
  const old = unpack(v)!;
  expect(old.dark).toEqual([]);
  run(old, 30, checkBooks);
});

it('a village that does not fit is refused', () => {
  const v = pack(lived().s);
  expect(unpack(v)).toBeDefined();
  expect(unpack(undefined)).toBeUndefined();
  for (const bad of [
    { snow: '0' }, { buildings: [] }, { elves: [] }, { world: 1 }, { sources: 7 }, { santa: null }, { road: 'x' }, { tick: -1 }, { tick: 'x' },
    { tick: YEAR_TICKS }, { past: 3 }, { dark: 7 }, { dark: [{ size: 3 }] }, { goal: undefined }, { goal: { minimums: {}, total: 1 } }, { goal: { minimums: { heart: 1 }, total: 1 } },
  ]) {
    expect(unpack({ ...v, ...bad } as never), JSON.stringify(bad)).toBeUndefined();
  }
});
