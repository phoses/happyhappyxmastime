import { expect, it } from 'vitest';
import { effort, MOST_ELVES, ROAD_IDS, WRITTEN_YEARS, yearPlan } from '../../src/data/years';
import { yearNews } from '../../src/data/strings';
import { EVE_TICK } from '../../src/data/tuning';
import { distances, keepsMapConnected, walk } from '../../src/sim/flow';
import { storming } from '../../src/sim/hazards';
import { count, newGame, ofKind, tileOf } from '../../src/sim/state';
import { step } from '../../src/sim/step';
import { must, run, TEST_PLAN } from '../helpers';

const YEARS = Array.from({ length: 40 }, (_, i) => i + 1);
const EACH = ROAD_IDS.flatMap((road) => YEARS.slice(0, WRITTEN_YEARS + 3).map((year) => ({ road, year })));

it.each(ROAD_IDS)('%s: every year asks for more toys and more work than the one before, for ever', (road) => {
  for (const year of YEARS.slice(1)) {
    const [before, now] = [yearPlan(road, year - 1), yearPlan(road, year)];
    expect(now.total, `year ${year}`).toBeGreaterThan(before.total);
    expect(effort(now), `year ${year}`).toBeGreaterThan(effort(before));
    if (before.elves < MOST_ELVES) expect(now.elves).toBeGreaterThan(before.elves);
    expect(now.elves).toBeLessThanOrEqual(MOST_ELVES);
    expect(Object.values(now.minimums).reduce((a, b) => a + b, 0)).toBeLessThanOrEqual(now.total);
  }
});

it('Casual is easier every year, and free of nightmares', () => {
  for (const year of YEARS) {
    const [casual, nightmare] = [yearPlan('christmas', year), yearPlan('nightmare', year)];
    expect(effort(casual)).toBeLessThan(effort(nightmare));
    expect(casual.elves).toBeGreaterThanOrEqual(nightmare.elves);
    expect(casual.mares).toBeUndefined();
    expect(casual.buildings).not.toContain('kettle');
    expect(casual.map.join('')).not.toContain('G');
    for (const toy of Object.keys(casual.minimums)) expect(['top', 'teddy', 'train', 'musicbox', 'robot']).toContain(toy);
    // The first letter is the same: nothing gives the nightmare away.
    if (year === 1) expect(yearNews(year, 'christmas')).toEqual(yearNews(year, 'nightmare'));
    else expect(yearNews(year, 'christmas')).not.toEqual(yearNews(year, 'nightmare'));
  }
});

it.each(EACH)('$road, year $year: everything can be reached, and trouble comes before Christmas', ({ road, year }) => {
  const plan = yearPlan(road, year);
  const s = newGame(plan, road);
  expect(keepsMapConnected(s, [tileOf(s.santa.pos)])).toBe(true);
  expect(yearNews(year, road).length).toBeGreaterThan(0);
  for (const toy of Object.keys(plan.minimums)) expect(s.toys).toContain(toy);
  for (const t of [...(plan.storms ?? []), ...(plan.mares ?? []), plan.letter ?? 0]) expect(t * 20).toBeLessThan(EVE_TICK - 400);
});

it.each(ROAD_IDS)('%s: doing nothing fills no list, but the years go by', (road) => {
  const s = newGame(yearPlan(road, 1), road);
  run(s, 610);
  expect(s.past).toEqual([1, 2].map((y) => ({ toys: 0, wished: yearPlan(road, y).total, stars: 0 })));
  expect(s.goal.minimums).toEqual(yearPlan(road, 3).minimums);
});

it('a blizzard slows elves down, except on paths', () => {
  const reach = (stormy: boolean, path: boolean): number => {
    const s = newGame({ ...TEST_PLAN, storms: stormy ? [0] : [] });
    if (path) for (const t of s.tiles) t.path = true;
    const w = { pos: { x: 2.5, y: 5.5 } };
    walk(s, w, distances(s, [{ x: 14, y: 5 }]), 3, 1, true);
    return w.pos.x - 2.5;
  };
  expect(reach(true, false)).toBeCloseTo(reach(false, false) * 0.7);
  expect(reach(true, true)).toBeCloseTo(reach(false, true));
});

it('blizzards are announced, last 20 seconds and end', () => {
  const s = newGame({ ...TEST_PLAN, storms: [10] });
  const seen: string[] = [];
  run(s, 40, () => { for (const e of s.events) if (e.type === 'storm') seen.push(`${e.phase} ${Math.floor(s.tick / 20)}`); });
  expect(seen).toEqual(['soon 5', 'begins 10', 'ends 30']);
  expect(storming(s)).toBe(false);
});

it('a late letter asks for more of the toy that is made most, without changing the plan itself', () => {
  const plan = { ...TEST_PLAN, minimums: { top: 5, teddy: 5 }, total: 12, letter: 3 };
  const s = newGame(plan);
  ofKind(s, 'sleigh')!.input.teddy = 2;
  run(s, 5);
  expect(s.goal).toEqual({ minimums: { top: 5, teddy: 9 }, total: 16 });
  expect(plan.minimums).toEqual({ top: 5, teddy: 5 });
  must(s, { do: 'moveSanta' });
  step(s);
  expect(count(s.goal.minimums, 'teddy')).toBe(9);
});

it('a late letter opens a full list again', () => {
  const s = newGame({ ...TEST_PLAN, minimums: { top: 2 }, total: 2, letter: 3 });
  ofKind(s, 'sleigh')!.input.top = 3;
  run(s, 2);
  expect(s.filled).toBeDefined();
  run(s, 2);
  expect(s.filled).toBeUndefined();
});
