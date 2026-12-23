import { expect, it } from 'vitest';
import { EVE_TICK, YEAR_TICKS } from '../../src/data/tuning';
import { yearPlan, type Road } from '../../src/data/years';
import { keep, leaveVillage, load, store, villageIn, yearAgain, type Save } from '../../src/save';
import { yearOf } from '../../src/sim/calendar';
import { newGame, type GameState } from '../../src/sim/state';
import { pack } from '../../src/sim/village';
import { practice, run } from '../helpers';

function memory(text?: string) {
  let kept = text ?? null;
  return { getItem: () => kept, setItem: (_: string, v: string) => { kept = v; } };
}
const settings = { music: 0.7, effects: 0.8, calm: false };
const START: Save = { villages: {}, starts: {}, settings };
function village(road: Road, seconds: number): GameState {
  const s = newGame(yearPlan(road, 1), road);
  run(s, seconds);
  return s;
}

it('starts fresh when the save is missing or broken', () => {
  for (const text of [undefined, '', '{', 'null', '7', '[]', '{"villages":5}', '{"villages":{"nightmare":{"tick":3}}}', '{"road":"x","roads":{"nightmare":{"unlocked":3,"villages":{"3":{}}}}}', '{"roads":5}']) {
    expect(load(memory(text)), String(text)).toEqual(START);
  }
});

it('each difficulty has a village of its own, saved at any moment', () => {
  const m = memory();
  const [a, b] = [village('christmas', 12), village('nightmare', 310)];
  store(m, keep(keep(load(m), a), b));
  const s = load(m);
  expect(s.road).toBe('nightmare');
  expect(villageIn(s, 'christmas')).toEqual({ ...a, events: [] });
  expect(villageIn(s, 'nightmare')).toMatchObject({ tick: 6200, past: b.past });
  expect(yearOf(villageIn(s, 'nightmare')!)).toBe(2);
});

it('a lost year starts again from its first morning, also after a visit to the save', () => {
  const m = memory();
  const s = village('nightmare', 300);
  const morning = structuredClone(s);
  store(m, keep(load(m), s));
  run(s, 100);
  store(m, keep(load(m), s));
  while (s.tick < YEAR_TICKS + EVE_TICK) run(s, 0.05);
  store(m, yearAgain(load(m), s));
  expect(villageIn(load(m), 'nightmare')).toEqual({ ...morning, events: [] });
});

it('without a kept first morning only the calendar goes back', () => {
  const s = village('nightmare', 300 + EVE_TICK / 20);
  expect(s.past).toHaveLength(2);
  const back = villageIn(yearAgain(START, s), 'nightmare')!;
  expect(back).toMatchObject({ tick: YEAR_TICKS, goal: { total: yearPlan('nightmare', 2).total } });
  expect(back.past).toHaveLength(1);
  run(back, 10);
});

it('the practice place is never saved', () => {
  expect(keep(START, practice())).toBe(START);
});

it('a broken village is left out, and the other one stays', () => {
  const s = JSON.parse(JSON.stringify(keep(keep(START, village('christmas', 5)), village('nightmare', 5))));
  s.villages.nightmare.snow = 'x';
  expect(Object.keys(load(memory(JSON.stringify(s))).villages)).toEqual(['christmas']);
});

it('leaving a village keeps the other one', () => {
  const s = keep(keep(START, village('christmas', 5)), village('nightmare', 5));
  const after = leaveVillage(s, 'nightmare');
  expect(after.villages).toEqual({ christmas: s.villages.christmas });
  expect(leaveVillage(keep(START, village('nightmare', 0)), 'nightmare')).toMatchObject({ villages: {}, starts: {} });
  expect(villageIn(after, 'nightmare')).toBeUndefined();
});

it('a village from when there were levels goes on as a year', () => {
  const s = village('nightmare', 300);
  const { road: _, past: __, tick: ___, goal: ____, ...old } = pack(s);
  const text = JSON.stringify({ road: 'nightmare', settings, roads: { christmas: { unlocked: 2, best: {}, villages: {} }, nightmare: { unlocked: 3, best: { 2: { stars: 2, toys: 20 } }, villages: { 3: { ...old, level: 3, tick: 0 } } } } });
  const back = load(memory(text));
  expect(back.road).toBe('nightmare');
  expect(Object.keys(back.villages)).toEqual(['nightmare']);
  const v = villageIn(back, 'nightmare')!;
  expect(v).toMatchObject({ tick: YEAR_TICKS, past: [], goal: { total: yearPlan('nightmare', 2).total } });
  run(v, 10);
});

it('survives a browser that refuses to store', () => {
  expect(() => store({ setItem: () => { throw new Error('full'); } }, START)).not.toThrow();
});

it('remembers settings next to a village, and ignores broken ones', () => {
  const m = memory();
  const mine = { music: 0, effects: 0.35, calm: true };
  store(m, keep({ ...START, settings: mine }, village('christmas', 1)));
  expect(load(m).settings).toEqual(mine);
  expect(load(memory('{"settings":{"music":7,"effects":"loud","calm":1}}')).settings).toEqual(settings);
});
