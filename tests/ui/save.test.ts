import { expect, it } from 'vitest';
import { LEVELS } from '../../src/data/levels';
import { canChoose, load, nextLevel, record, store, type Save } from '../../src/save';
import type { Result } from '../../src/sim/state';

function memory(text?: string) {
  let kept = text ?? null;
  return { getItem: () => kept, setItem: (_: string, v: string) => { kept = v; } };
}
const result = (won: boolean, stars: number, delivered: number): Result => ({ won, stars, secondsLeft: 0, delivered, missing: [], missingTotal: 0 });
const settings = { music: 0.7, effects: 0.8, calm: false };
const none = { unlocked: 1, best: {} };
const START: Save = { roads: { christmas: none, nightmare: none }, settings };

it('starts fresh when the save is missing or broken', () => {
  for (const text of [undefined, '', '{', 'null', '7', '[]', '{"unlocked":99}', '{"unlocked":"3","best":5}', '{"best":{"1":{"stars":9,"toys":-1}}}', '{"roads":5}', '{"road":"x","roads":{"nightmare":{"unlocked":-1,"best":null}}}']) {
    expect(load(memory(text)), String(text)).toEqual(START);
  }
});

it('the first level opens both roads, and after it each has its own progress', () => {
  const m = memory();
  expect(canChoose(load(m))).toBe(false);
  store(m, record(load(m), 'christmas', 1, result(true, 2, 25)));
  const both = { unlocked: 2, best: { 1: { stars: 2, toys: 25 } } };
  expect(load(m)).toEqual({ roads: { christmas: both, nightmare: both }, settings });
  expect(canChoose(load(m))).toBe(true);
  store(m, { ...record(load(m), 'nightmare', 2, result(true, 1, 22)), road: 'nightmare' });
  const s = load(m);
  expect(s.road).toBe('nightmare');
  expect(s.roads.christmas).toEqual(both);
  expect(s.roads.nightmare.unlocked).toBe(3);
  expect([nextLevel(s.roads.christmas), nextLevel(s.roads.nightmare)]).toEqual([1, 2]);
});

it('keeps progress from before there were two roads', () => {
  const s = load(memory('{"unlocked":3,"best":{"1":{"stars":3,"toys":10},"2":{"stars":1,"toys":20}}}'));
  expect(s.roads.christmas).toEqual({ unlocked: 3, best: { 1: { stars: 3, toys: 10 }, 2: { stars: 1, toys: 20 } } });
  expect(s.roads.nightmare).toEqual({ unlocked: 2, best: { 1: { stars: 3, toys: 10 } } });
  expect(s.road).toBeUndefined();
});

it('keeps the best result, and a loss changes nothing', () => {
  const a = record(START, 'nightmare', 1, result(true, 3, 40));
  const b = record(a, 'nightmare', 1, result(true, 1, 21));
  expect(b.roads.nightmare.best[1]).toEqual({ stars: 3, toys: 40 });
  expect(record(b, 'nightmare', 2, result(false, 0, 3))).toBe(b);
  expect(record({ ...START, roads: { christmas: none, nightmare: { unlocked: LEVELS.length, best: {} } } }, 'nightmare', LEVELS.length, result(true, 1, 46)).roads.nightmare.unlocked).toBe(LEVELS.length);
});

it('survives a browser that refuses to store', () => {
  expect(() => store({ setItem: () => { throw new Error('full'); } }, START)).not.toThrow();
});

it('remembers settings through a win, and ignores broken ones', () => {
  const m = memory();
  const mine = { music: 0, effects: 0.35, calm: true };
  store(m, record({ ...START, settings: mine }, 'christmas', 1, result(true, 1, 21)));
  expect(load(m).settings).toEqual(mine);
  expect(load(memory('{"settings":{"music":7,"effects":"loud","calm":1}}')).settings).toEqual(settings);
});
