import { describe, expect, it } from 'vitest';
import { calendarDay, judge } from '../../src/sim/result';
import { execute } from '../../src/sim/commands';
import { elvesOn } from '../../src/sim/elves';
import { add, building, count, newGame, ofKind, type GameState } from '../../src/sim/state';
import { bld, checkBooks, finished, kind, level1, must, run, src, TEST_LEVEL } from '../helpers';

const rich = (s: GameState): GameState => {
  for (const i of ['wood', 'plank', 'ore', 'tin', 'cloth'] as const) {
    add(ofKind(s, 'storehouse')!.output, i, 100);
    add(s.ledger.gained, i, 100);
  }
  return s;
};

describe('building', () => {
  it('costs materials and is finished by idle elves', () => {
    const s = level1();
    const id = must(s, { do: 'place', kind: 'sawmill', at: { x: 8, y: 8 } });
    expect(count(ofKind(s, 'storehouse')!.output, 'wood')).toBe(8);
    expect(execute(s, { do: 'place', kind: 'paintkitchen', at: { x: 11, y: 8 } })).toMatchObject({ reason: 'noMaterials' });
    run(s, 15);
    expect(finished(s, id)).toBe(true);
  });

  it('refuses bad places and missing materials', () => {
    const s = level1();
    const at = (x: number, y: number) => execute(s, { do: 'place', kind: 'sawmill', at: { x, y } });
    expect(at(23, 10)).toMatchObject({ reason: 'outside' });
    expect(at(4, 6)).toMatchObject({ reason: 'occupied' });
    expect(execute(s, { do: 'place', kind: 'stove', at: { x: 8, y: 8 } })).toMatchObject({ reason: 'notAvailable' });
    ofKind(s, 'storehouse')!.output.wood = 5;
    expect(at(8, 8)).toMatchObject({ reason: 'noMaterials' });
  });

  it('refuses a building that walls off a source', () => {
    const s = newGame({ ...TEST_LEVEL, map: [
      '~~~~~~~~~~~~', '~W.........~', '~~..~~~~~~~~', '~~.........~', '~~..H.X....~', '~~.........~', '~~.........~', '~~..@......~', '~~~~~~~~~~~~',
    ] });
    expect(execute(s, { do: 'place', kind: 'sawmill', at: { x: 2, y: 2 } })).toMatchObject({ reason: 'blocksWay' });
  });

  it('is finished even when every elf has a ribbon', () => {
    const s = rich(level1());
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
    const s = newGame(TEST_LEVEL);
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
    const s = level1();
    must(s, { do: 'ribbon', from: src(s, 'wood'), to: kind(s, 'storehouse') });
    run(s, 30, checkBooks);
    expect(count(ofKind(s, 'storehouse')!.output, 'wood')).toBeGreaterThan(14);
  });

  it('refuses pointless ribbons and asks when several items fit', () => {
    const s = rich(newGame(TEST_LEVEL));
    const mill = must(s, { do: 'place', kind: 'sawmill', at: { x: 6, y: 4 } });
    expect(execute(s, { do: 'ribbon', from: src(s, 'berry'), to: bld(mill) })).toMatchObject({ reason: 'notWanted' });
    expect(execute(s, { do: 'ribbon', from: kind(s, 'storehouse'), to: bld(mill) })).toMatchObject({ ok: true });
    const shop = must(s, { do: 'place', kind: 'workshop', at: { x: 9, y: 4 } });
    expect(execute(s, { do: 'ribbon', from: kind(s, 'storehouse'), to: bld(shop) })).toMatchObject({ reason: 'chooseItem', options: ['plank', 'paint'] });
  });

  it('a ribbon with no elves is served by helpers, who go home afterwards', () => {
    const s = level1();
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
    const s = level1();
    const r = must(s, { do: 'ribbon', from: src(s, 'wood'), to: kind(s, 'storehouse') });
    for (let i = 0; i < 4; i++) { run(s, 0.1); must(s, { do: 'ribbonElves', ribbon: r, delta: 1 }); }
    run(s, 60);
    expect(s.tiles.some((t) => t.path)).toBe(true);
  });
});

describe('taking turns', () => {
  /** A sawmill with two lines: a workshop close by and the storehouse. */
  const split = (wantedB: number): { s: GameState; got: () => [number, number] } => {
    const s = rich(newGame({ ...TEST_LEVEL, elves: 10 }));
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
    const s = rich(newGame(TEST_LEVEL));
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
    const s = rich(newGame({ ...TEST_LEVEL, mares: [20] }));
    const mill = must(s, { do: 'place', kind: 'sawmill', at: { x: 5, y: 4 } });
    must(s, { do: 'ribbon', from: src(s, 'wood'), to: bld(mill) });
    must(s, { do: 'moveSanta', to: { x: 14, y: 14 } });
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

  it('move on when their factory is taken down', () => {
    const { s, mill } = haunted();
    must(s, { do: 'demolish', building: mill });
    run(s, 10, checkBooks);
    expect(s.mares[0].target).toBe(ofKind(s, 'storehouse')!.id);
  });
});

describe('time and result', () => {
  it('shows the 24th only at the very end', () => {
    expect(calendarDay(0)).toBe(1);
    expect(calendarDay(5999)).toBe(23);
    expect(calendarDay(6000)).toBe(24);
  });

  it('needs both variety and total, and counts only the sleigh', () => {
    const s = newGame({ ...TEST_LEVEL, minimums: { top: 2, teddy: 2 }, total: 6 });
    const sleigh = ofKind(s, 'sleigh')!;
    add(sleigh.input, 'top', 9);
    expect(judge(s)).toMatchObject({ won: false, stars: 0, missing: [{ toy: 'teddy', count: 2 }] });
    delete sleigh.input.top;
    add(sleigh.input, 'top', 2);
    add(sleigh.input, 'teddy', 2);
    expect(judge(s)).toMatchObject({ won: false, missing: [], missingTotal: 2 });
    s.elves[0].carry = { item: 'top', count: 2 };
    expect(judge(s).won).toBe(false);
    add(sleigh.input, 'top', 2);
    expect(judge(s).won).toBe(true);
  });

  it('gives more stars for more time left', () => {
    const s = level1();
    add(ofKind(s, 'sleigh')!.input, 'top', 20);
    const starsAt = (secondsLeft: number): number => {
      s.tick = 6000 - secondsLeft * 20;
      return judge(s).stars;
    };
    expect([0, 19, 20, 44, 45, 299].map(starsAt)).toEqual([1, 1, 2, 2, 3, 3]);
  });

  it('ends the level when the last wish lands in the sleigh, not before', () => {
    const s = rich(level1());
    const shop = must(s, { do: 'place', kind: 'workshop', at: { x: 8, y: 8 } });
    run(s, 20);
    add(ofKind(s, 'sleigh')!.input, 'top', 9);
    add(building(s, shop)!.output, 'top', 1);
    add(s.ledger.gained, 'top', 10);
    run(s, 5, checkBooks);
    expect(s.result).toBeUndefined();
    must(s, { do: 'ribbon', from: bld(shop), to: kind(s, 'sleigh') });
    run(s, 30, checkBooks);
    expect(s.result).toMatchObject({ won: true, stars: 3, delivered: 10 });
    expect(s.events).toContainEqual({ type: 'finished' });
    expect(s.tick).toBeLessThan(6000);
  });

  it('refuses everything once the level is over', () => {
    const s = level1();
    run(s, 301);
    expect(s.tick).toBe(6000);
    expect(s.result?.won).toBe(false);
    expect(execute(s, { do: 'place', kind: 'sawmill', at: { x: 8, y: 8 } })).toMatchObject({ reason: 'over' });
  });
});

it('a workshop changes blueprint after the current toy and returns what it cannot use', () => {
  const s = rich(newGame(TEST_LEVEL));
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
