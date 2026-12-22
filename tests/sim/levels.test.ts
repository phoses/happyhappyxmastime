import { expect, it } from 'vitest';
import { ROAD_IDS, ROADS } from '../../src/data/levels';
import { levelNews } from '../../src/data/strings';
import { distances, keepsMapConnected, walk } from '../../src/sim/flow';
import { storming } from '../../src/sim/hazards';
import { count, newGame, ofKind, tileOf } from '../../src/sim/state';
import { step } from '../../src/sim/step';
import { PAR } from '../bot/balance';
import { must, run, TEST_LEVEL } from '../helpers';

const ALL = ROAD_IDS.flatMap((road) => ROADS[road].map((level) => ({ road, id: level.id, level })));

it.each(ROAD_IDS)('%s: every level is bigger, busier and harder than the one before', (road) => {
  const LEVELS = ROADS[road];
  for (let i = 1; i < LEVELS.length; i++) {
    expect(LEVELS[i].map.length).toBeGreaterThan(LEVELS[i - 1].map.length);
    expect(LEVELS[i].elves).toBeGreaterThan(LEVELS[i - 1].elves);
    expect(PAR[road][i]).toBeGreaterThan(PAR[road][i - 1]);
  }
});

it('the Christmas road shares the first level, and is easier and free of nightmares after it', () => {
  const { christmas, nightmare } = ROADS;
  expect(christmas).toHaveLength(nightmare.length);
  expect(christmas[0]).toBe(nightmare[0]);
  for (let i = 1; i < christmas.length; i++) {
    const l = christmas[i];
    expect(PAR.christmas[i]).toBeLessThan(PAR.nightmare[i]);
    expect(l.mares).toBeUndefined();
    expect(l.buildings).not.toContain('kettle');
    expect(l.map.join('')).not.toContain('G');
    for (const toy of Object.keys(l.minimums)) expect(['top', 'teddy', 'train', 'musicbox', 'robot']).toContain(toy);
    expect(levelNews(l.id, 'christmas')).not.toEqual(levelNews(l.id, 'nightmare'));
  }
});

it.each(ALL)('$road level $id: everything can be reached, and the letter explains it', ({ road, level: l }) => {
  const s = newGame(l);
  expect(s.elves.length).toBe(l.elves);
  expect(keepsMapConnected(s, [tileOf(s.santa.pos)])).toBe(true);
  expect(levelNews(l.id, road).length).toBeGreaterThan(0);
  for (const toy of Object.keys(l.minimums)) expect(s.toys).toContain(toy);
});

it.each(ALL)('$road level $id: doing nothing loses', ({ level: l }) => {
  const s = newGame(l);
  while (!s.result) step(s);
  expect(s.tick).toBe(6000);
  expect(s.result.won).toBe(false);
});

it('a blizzard slows elves down, except on paths', () => {
  const reach = (stormy: boolean, path: boolean): number => {
    const s = newGame({ ...TEST_LEVEL, storms: stormy ? [0] : [] });
    if (path) for (const t of s.tiles) t.path = true;
    const w = { pos: { x: 2.5, y: 5.5 } };
    walk(s, w, distances(s, [{ x: 14, y: 5 }]), 3, 1, true);
    return w.pos.x - 2.5;
  };
  expect(reach(true, false)).toBeCloseTo(reach(false, false) * 0.7);
  expect(reach(true, true)).toBeCloseTo(reach(false, true));
});

it('blizzards are announced, last 20 seconds and end', () => {
  const s = newGame({ ...TEST_LEVEL, storms: [10] });
  const seen: string[] = [];
  run(s, 40, () => { for (const e of s.events) if (e.type === 'storm') seen.push(`${e.phase} ${Math.floor(s.tick / 20)}`); });
  expect(seen).toEqual(['soon 5', 'begins 10', 'ends 30']);
  expect(storming(s)).toBe(false);
});

it('a late letter asks for more of the toy that is made most, without changing the level itself', () => {
  const level = { ...TEST_LEVEL, minimums: { top: 5, teddy: 5 }, total: 12, letter: 3 };
  const s = newGame(level);
  ofKind(s, 'sleigh')!.input.teddy = 2;
  run(s, 5);
  expect(s.goal).toEqual({ minimums: { top: 5, teddy: 9 }, total: 16 });
  expect(level.minimums).toEqual({ top: 5, teddy: 5 });
  must(s, { do: 'moveSanta' });
  step(s);
  expect(count(s.goal.minimums, 'teddy')).toBe(9);
});
