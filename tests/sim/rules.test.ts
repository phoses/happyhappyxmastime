import { describe, expect, it } from 'vitest';
import { DARK_FEAR, DARK_HEAL, DARK_MAX, DARK_SPREAD, DARK_START, GLOOM_REACH } from '../../src/data/tuning';
import { depthAt, isDark } from '../../src/sim/dread';
import { moraleAt } from '../../src/sim/flow';
import { EVE_TICK, YEAR_TICKS } from '../../src/data/tuning';
import type { Plan } from '../../src/data/years';
import { dateAt, santaAway, starsFor, yearOf } from '../../src/sim/calendar';
import { judge } from '../../src/sim/result';
import { execute } from '../../src/sim/commands';
import { elvesOn } from '../../src/sim/elves';
import { add, building, count, newGame, nodeCenter, ofKind, type GameState } from '../../src/sim/state';
import { bld, checkBooks, finished, kind, practice, must, run, src, TEST_PLAN } from '../helpers';

const rich = (s: GameState): GameState => {
  for (const i of ['wood', 'plank', 'ore', 'tin', 'cloth'] as const) {
    add(ofKind(s, 'storehouse')!.output, i, 100);
    add(s.ledger.gained, i, 100);
  }
  return s;
};

describe('building', () => {
  it('costs materials and is finished by idle elves', () => {
    const s = practice();
    const id = must(s, { do: 'place', kind: 'sawmill', at: { x: 8, y: 8 } });
    expect(count(ofKind(s, 'storehouse')!.output, 'wood')).toBe(8);
    expect(execute(s, { do: 'place', kind: 'paintkitchen', at: { x: 11, y: 8 } })).toMatchObject({ reason: 'noMaterials' });
    run(s, 15);
    expect(finished(s, id)).toBe(true);
  });

  it('refuses bad places and missing materials', () => {
    const s = practice();
    const at = (x: number, y: number) => execute(s, { do: 'place', kind: 'sawmill', at: { x, y } });
    expect(at(23, 10)).toMatchObject({ reason: 'outside' });
    expect(at(4, 6)).toMatchObject({ reason: 'occupied' });
    expect(execute(s, { do: 'place', kind: 'stove', at: { x: 8, y: 8 } })).toMatchObject({ reason: 'notAvailable' });
    ofKind(s, 'storehouse')!.output.wood = 5;
    expect(at(8, 8)).toMatchObject({ reason: 'noMaterials' });
  });

  it('refuses a building that walls off a source', () => {
    const s = newGame({ ...TEST_PLAN, map: [
      '~~~~~~~~~~~~', '~W.........~', '~~..~~~~~~~~', '~~.........~', '~~..H.X....~', '~~.........~', '~~.........~', '~~..@......~', '~~~~~~~~~~~~',
    ] });
    expect(execute(s, { do: 'place', kind: 'sawmill', at: { x: 2, y: 2 } })).toMatchObject({ reason: 'blocksWay' });
  });

  it('is finished even when every elf has a ribbon', () => {
    const s = rich(practice());
    const mill = must(s, { do: 'place', kind: 'sawmill', at: { x: 8, y: 8 } });
    run(s, 15);
    const r = must(s, { do: 'ribbon', from: src(s, 'wood'), to: kind(s, 'storehouse') });
    for (let i = 0; i < 4; i++) { run(s, 0.1); must(s, { do: 'ribbonElves', ribbon: r, delta: 1 }); }
    run(s, 1);
    expect(elvesOn(s, r)).toHaveLength(5);
    const site = must(s, { do: 'place', kind: 'paintkitchen', at: { x: 14, y: 7 } });
    run(s, 40);
    expect(finished(s, mill) && finished(s, site)).toBe(true);
    expect(elvesOn(s, r)).toHaveLength(5);
  });

  it('two cabins bring four elves, a third is refused', () => {
    const s = newGame(TEST_PLAN);
    rich(s);
    must(s, { do: 'place', kind: 'cabin', at: { x: 6, y: 5 } });
    must(s, { do: 'place', kind: 'cabin', at: { x: 9, y: 5 } });
    expect(execute(s, { do: 'place', kind: 'cabin', at: { x: 12, y: 5 } })).toMatchObject({ reason: 'cabinLimit' });
    run(s, 30);
    expect(s.elves).toHaveLength(10);
  });
});

describe('ribbons', () => {
  it('gathers wood and brings it to the storehouse', () => {
    const s = practice();
    must(s, { do: 'ribbon', from: src(s, 'wood'), to: kind(s, 'storehouse') });
    run(s, 30, checkBooks);
    expect(count(ofKind(s, 'storehouse')!.output, 'wood')).toBeGreaterThan(14);
  });

  it('refuses pointless ribbons and asks when several items fit', () => {
    const s = rich(newGame(TEST_PLAN));
    const mill = must(s, { do: 'place', kind: 'sawmill', at: { x: 6, y: 4 } });
    expect(execute(s, { do: 'ribbon', from: src(s, 'berry'), to: bld(mill) })).toMatchObject({ reason: 'notWanted' });
    expect(execute(s, { do: 'ribbon', from: kind(s, 'storehouse'), to: bld(mill) })).toMatchObject({ ok: true });
    const shop = must(s, { do: 'place', kind: 'workshop', at: { x: 9, y: 4 } });
    expect(execute(s, { do: 'ribbon', from: kind(s, 'storehouse'), to: bld(shop) })).toMatchObject({ reason: 'chooseItem', options: ['plank', 'paint'] });
  });

  it('a ribbon with no elves is served by helpers, who go home afterwards', () => {
    const s = practice();
    const mill = must(s, { do: 'place', kind: 'sawmill', at: { x: 8, y: 8 } });
    run(s, 15);
    const a = must(s, { do: 'ribbon', from: src(s, 'wood'), to: bld(mill) });
    run(s, 0.1);
    for (let i = 0; i < 4; i++) { must(s, { do: 'ribbonElves', ribbon: a, delta: 1 }); run(s, 0.1); }
    const b = must(s, { do: 'ribbon', from: bld(mill), to: kind(s, 'storehouse') });
    let helped = false;
    run(s, 60, (x) => { checkBooks(x); helped ||= x.elves.some((e) => e.task?.kind === 'haul' && e.task.helping); });
    expect(helped).toBe(true);
    expect(elvesOn(s, b)).toHaveLength(0);
    expect(elvesOn(s, a)).toHaveLength(5);
    expect(count(ofKind(s, 'storehouse')!.output, 'plank')).toBeGreaterThan(3);
  });

  it('well-trodden snow becomes a path', () => {
    const s = practice();
    const r = must(s, { do: 'ribbon', from: src(s, 'wood'), to: kind(s, 'storehouse') });
    for (let i = 0; i < 4; i++) { run(s, 0.1); must(s, { do: 'ribbonElves', ribbon: r, delta: 1 }); }
    run(s, 60);
    expect(s.tiles.some((t) => t.path)).toBe(true);
  });
});

describe('taking turns', () => {
  /** A sawmill with two lines: a workshop close by and the storehouse. */
  const split = (wantedB: number): { s: GameState; got: () => [number, number] } => {
    const s = rich(newGame({ ...TEST_PLAN, elves: 10 }));
    const mill = must(s, { do: 'place', kind: 'sawmill', at: { x: 5, y: 4 } });
    run(s, 15);
    const near = must(s, { do: 'place', kind: 'sawmill', at: { x: 9, y: 4 } });
    run(s, 15);
    must(s, { do: 'ribbon', from: src(s, 'wood'), to: bld(mill) });
    run(s, 0.1);
    for (let i = 0; i < 3; i++) { must(s, { do: 'ribbonElves', ribbon: s.ribbons[0].id, delta: 1 }); run(s, 0.1); }
    // Two storehouses do not exist, so the near line goes to a workshop that is emptied all the time.
    must(s, { do: 'demolish', building: near });
    const shop = must(s, { do: 'place', kind: 'workshop', at: { x: 8, y: 5 } });
    run(s, 15);
    const a = must(s, { do: 'ribbon', from: bld(mill), to: bld(shop) });
    must(s, { do: 'ribbonElves', ribbon: a, delta: 1 });
    const b = must(s, { do: 'ribbon', from: bld(mill), to: kind(s, 'storehouse') });
    if (!wantedB) must(s, { do: 'ribbonElves', ribbon: b, delta: -1 });
    const start = count(ofKind(s, 'storehouse')!.output, 'plank');
    let eaten = 0;
    run(s, 90, () => {
      const box = building(s, shop)!;
      const n = count(box.input, 'plank');
      if (n) { add(box.input, 'plank', -n); eaten += n; }
    });
    return { s, got: () => [eaten, count(ofKind(s, 'storehouse')!.output, 'plank') - start] };
  };

  it('shares goods evenly between two ribbons, also when one has no elves of its own', () => {
    for (const crew of [1, 0]) {
      const [a, b] = split(crew).got();
      expect(a + b).toBeGreaterThan(20);
      expect(Math.abs(a - b), `${a} and ${b}`).toBeLessThanOrEqual(6);
    }
  });

  it('gives everything to one line when the other is full', () => {
    const s = rich(newGame(TEST_PLAN));
    const mill = must(s, { do: 'place', kind: 'sawmill', at: { x: 5, y: 4 } });
    const shop = must(s, { do: 'place', kind: 'workshop', at: { x: 8, y: 5 } });
    run(s, 25);
    must(s, { do: 'ribbon', from: src(s, 'wood'), to: bld(mill) });
    must(s, { do: 'ribbon', from: bld(mill), to: bld(shop) });
    must(s, { do: 'ribbon', from: bld(mill), to: kind(s, 'storehouse') });
    const before = count(ofKind(s, 'storehouse')!.output, 'plank');
    run(s, 80, checkBooks);
    expect(count(building(s, shop)!.input, 'plank')).toBe(3);
    expect(count(ofKind(s, 'storehouse')!.output, 'plank') - before).toBeGreaterThan(12);
  });
});

describe('nightmares', () => {
  const haunted = (): { s: GameState; mill: number } => {
    const s = rich(newGame({ ...TEST_PLAN, mares: [20] }));
    const mill = must(s, { do: 'place', kind: 'sawmill', at: { x: 5, y: 4 } });
    must(s, { do: 'ribbon', from: src(s, 'wood'), to: bld(mill) });
    must(s, { do: 'moveSanta', to: { x: 14, y: 6 } });
    run(s, 35);
    return { s, mill };
  };

  it('stop the factory they sit on until Santa comes', () => {
    const { s, mill } = haunted();
    expect(building(s, mill)!.haunted).toBe(true);
    const planks = count(building(s, mill)!.output, 'plank');
    run(s, 20, checkBooks);
    expect(count(building(s, mill)!.output, 'plank')).toBe(planks);
    must(s, { do: 'moveSanta', to: { x: 5, y: 7 } });
    run(s, 8);
    expect(s.mares).toHaveLength(0);
    expect(building(s, mill)!.haunted).toBe(false);
    run(s, 10, checkBooks);
    expect(count(building(s, mill)!.output, 'plank')).toBeGreaterThan(planks);
  });

  it('turn everything around them dark, further and further, until they are chased away', () => {
    const { s, mill } = haunted();
    const home = nodeCenter(s, bld(mill))!;
    const size = (): number => s.dark[0]?.size ?? 0;
    expect(size()).toBeGreaterThanOrEqual(DARK_START);
    expect(isDark(s, home)).toBe(true);
    expect(depthAt(s, { x: home.x + size() + 0.5, y: home.y })).toBeLessThan(0);
    // Elves are slow in there, whether Santa cheers elsewhere or not.
    expect(moraleAt(s, home)).toBe(DARK_FEAR);
    const before = size();
    run(s, 25);
    expect(size() - before).toBeCloseTo(25 * DARK_SPREAD, 1);
    must(s, { do: 'moveSanta', to: { x: 5, y: 7 } });
    while (s.mares.length) run(s, 0.05);
    const most = size();
    run(s, 5);
    expect(most - size()).toBeCloseTo(5 * DARK_HEAL, 1);
    run(s, most / DARK_HEAL);
    expect(s.dark).toEqual([]);
    expect(isDark(s, home)).toBe(false);
  });

  it('never take more than their share of the world, however long they sit', () => {
    const { s } = haunted();
    run(s, 300);
    expect(s.dark[0].size).toBe(DARK_MAX);
  });

  it('make workshops in the dark turn out odd toys, which stay odd all the way to the postcard', () => {
    const s = rich(newGame({ ...TEST_PLAN, minimums: { teddy: 90 }, total: 90 }));
    add(ofKind(s, 'storehouse')!.output, 'paint', 100);
    add(s.ledger.gained, 'paint', 100);
    const shop = must(s, { do: 'place', kind: 'workshop', at: { x: 8, y: 6 } });
    must(s, { do: 'blueprint', building: shop, toy: 'top' });
    for (const item of ['plank', 'paint'] as const) must(s, { do: 'ribbon', from: kind(s, 'storehouse'), to: bld(shop), item });
    while (count(building(s, shop)!.output, 'top') < 2) run(s, 0.05, checkBooks);
    expect(building(s, shop)!.odd).toEqual({});
    const good = count(building(s, shop)!.output, 'top');
    s.dark.push({ at: nodeCenter(s, bld(shop))!, size: 9 });
    run(s, 10, checkBooks);
    const odd = count(building(s, shop)!.odd, 'top');
    expect(odd).toBe(count(building(s, shop)!.output, 'top') - good);
    expect(odd).toBeGreaterThan(0);
    s.dark = [];
    must(s, { do: 'ribbon', from: bld(shop), to: kind(s, 'sleigh') });
    run(s, 60, checkBooks);
    const sleigh = ofKind(s, 'sleigh')!;
    expect(count(sleigh.odd, 'top')).toBeGreaterThanOrEqual(odd);
    expect(count(sleigh.input, 'top')).toBeGreaterThan(count(sleigh.odd, 'top'));
    const loaded = { ...sleigh.odd };
    let flown: unknown;
    s.tick = EVE_TICK - 1;
    run(s, 0.05, (x) => { for (const e of x.events) if (e.type === 'christmas') flown = e.odd; });
    expect(flown).toEqual(loaded);
    expect(sleigh.odd).toEqual({});
  });

  it('come from the gloom: around it the dark never heals', () => {
    const s = newGame(TEST_PLAN);
    const c = nodeCenter(s, src(s, 'gloom'))!;
    run(s, 30);
    expect(isDark(s, c)).toBe(true);
    expect(isDark(s, { x: c.x, y: c.y - GLOOM_REACH - 0.1 })).toBe(false);
    expect(s.dark).toEqual([]);
  });

  it('move on when their factory is taken down', () => {
    const { s, mill } = haunted();
    must(s, { do: 'demolish', building: mill });
    run(s, 10, checkBooks);
    expect(s.mares[0].target).toBe(ofKind(s, 'storehouse')!.id);
  });
});

describe('the year', () => {
  it('goes from 1.1 to 31.12, and Christmas Eve begins on time', () => {
    expect(dateAt(0)).toEqual({ day: 1, month: 1 });
    expect(dateAt(EVE_TICK - 1)).toEqual({ day: 23, month: 12 });
    expect(dateAt(EVE_TICK)).toEqual({ day: 24, month: 12 });
    expect(dateAt(YEAR_TICKS - 1)).toEqual({ day: 31, month: 12 });
    const days = new Set(Array.from({ length: YEAR_TICKS }, (_, i) => { const d = dateAt(i); return `${d.day}.${d.month}`; }));
    expect(days.size).toBe(365);
  });

  it('needs both variety and total, and counts only the sleigh', () => {
    const s = newGame({ ...TEST_PLAN, minimums: { top: 2, teddy: 2 }, total: 6 });
    const sleigh = ofKind(s, 'sleigh')!;
    add(sleigh.input, 'top', 9);
    expect(judge(s)).toMatchObject({ full: false, stars: 0, missing: [{ toy: 'teddy', count: 2 }] });
    delete sleigh.input.top;
    add(sleigh.input, 'top', 2);
    add(sleigh.input, 'teddy', 2);
    expect(judge(s)).toMatchObject({ full: false, missing: [], missingTotal: 2 });
    s.elves[0].carry = { item: 'top', count: 2 };
    expect(judge(s).full).toBe(false);
    add(sleigh.input, 'top', 2);
    expect(judge(s).full).toBe(true);
  });

  it('gives more stars for a list that is full before December and before November', () => {
    const at = (day: number): number => Math.ceil((day * YEAR_TICKS) / 365);
    expect([at(303), at(304), at(333), at(334), EVE_TICK].map(starsFor)).toEqual([3, 2, 2, 1, 1]);
    expect(starsFor(undefined)).toBe(0);
  });

  it('notices when the last wish lands in the sleigh, not before, and goes on', () => {
    const s = rich(practice());
    const shop = must(s, { do: 'place', kind: 'workshop', at: { x: 8, y: 8 } });
    run(s, 20);
    add(ofKind(s, 'sleigh')!.input, 'top', 9);
    add(building(s, shop)!.output, 'top', 1);
    add(s.ledger.gained, 'top', 10);
    run(s, 5, checkBooks);
    expect(s.filled).toBeUndefined();
    must(s, { do: 'ribbon', from: bld(shop), to: kind(s, 'sleigh') });
    let told = 0;
    run(s, 30, () => { checkBooks(s); told += s.events.filter((e) => e.type === 'filled').length; });
    expect(told).toBe(1);
    expect(s.tick).toBe(55 * 20);
    expect(s.filled).toBeLessThan(s.tick);
  });
});

describe('Christmas', () => {
  /** A small place at work, some seconds before Christmas Eve. */
  function december(plan: Partial<Plan> = {}): GameState {
    const s = rich(newGame({ ...TEST_PLAN, ...plan }));
    const mill = must(s, { do: 'place', kind: 'sawmill', at: { x: 5, y: 4 } });
    must(s, { do: 'ribbon', from: src(s, 'wood'), to: bld(mill) });
    must(s, { do: 'ribbon', from: bld(mill), to: kind(s, 'storehouse') });
    run(s, 20);
    s.tick = EVE_TICK - 40;
    add(ofKind(s, 'sleigh')!.input, 'top', 3);
    add(s.ledger.gained, 'top', 3);
    return s;
  }

  it('Santa leaves with the toys while the elves work on, and is back at New Year', () => {
    const s = december();
    run(s, 1, checkBooks);
    expect(santaAway(s)).toBe(false);
    run(s, 1, checkBooks);
    expect(s.events).toContainEqual({ type: 'christmas', toys: { top: 3 }, odd: {}, result: expect.objectContaining({ full: true, toys: 3, stars: 1 }) });
    expect(santaAway(s)).toBe(true);
    expect(ofKind(s, 'sleigh')!.input).toEqual({});
    expect(s.past).toEqual([{ toys: 3, wished: 1, stars: 1 }]);
    const planks = count(s.ledger.gained, 'plank');
    run(s, 6, checkBooks);
    expect(count(s.ledger.gained, 'plank')).toBeGreaterThan(planks);
    expect(execute(s, { do: 'place', kind: 'paintkitchen', at: { x: 10, y: 5 } })).toMatchObject({ ok: true });
    expect(yearOf(s)).toBe(1);
    run(s, 1, checkBooks);
    expect(yearOf(s)).toBe(2);
    expect(santaAway(s)).toBe(false);
  });

  it('he also leaves when the list is not full, and nothing ends', () => {
    const s = december({ minimums: { teddy: 5 }, total: 5 });
    run(s, 2, checkBooks);
    expect(s.past).toEqual([{ toys: 3, wished: 5, stars: 0 }]);
    run(s, 30, checkBooks);
    expect(yearOf(s)).toBe(2);
  });

  it('he does not walk, cheer or scare anybody while he is away', () => {
    const s = december();
    run(s, 2);
    const before = { ...s.santa.pos };
    s.mares.push({ id: 999, pos: { ...before }, target: ofKind(s, 'sawmill')!.id, scared: 0 });
    must(s, { do: 'moveSanta', dir: { x: 0, y: 1 } });
    run(s, 3);
    expect(s.santa.pos).toEqual(before);
    expect(s.mares).toHaveLength(1);
    run(s, 5);
    expect(s.santa.pos).not.toEqual(before);
  });

  it('toys that arrive while he is away wait for next year', () => {
    const s = december();
    run(s, 3);
    add(ofKind(s, 'sleigh')!.input, 'top', 2);
    add(s.ledger.gained, 'top', 2);
    expect(s.filled).toBeUndefined();
    run(s, 6, checkBooks);
    expect(ofKind(s, 'sleigh')!.input).toEqual({ top: 2 });
    expect(s.filled).toBe(0);
  });
});

it('a workshop changes blueprint after the current toy and returns what it cannot use', () => {
  const s = rich(newGame(TEST_PLAN));
  const id = must(s, { do: 'place', kind: 'workshop', at: { x: 6, y: 4 } });
  run(s, 20);
  const b = building(s, id)!;
  for (const i of ['plank', 'paint'] as const) { add(b.input, i, 2); add(s.ledger.gained, i, 2); }
  run(s, 1);
  must(s, { do: 'blueprint', building: id, toy: 'teddy' });
  expect(b.recipe!.out).toBe('top');
  run(s, 5, checkBooks);
  expect(b.recipe!.out).toBe('teddy');
  expect(b.output.top).toBe(1);
  expect(ofKind(s, 'storehouse')!.output).toMatchObject({ plank: 93, paint: 1 });
});
