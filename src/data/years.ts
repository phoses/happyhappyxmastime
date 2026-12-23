import type { BuildableId } from './buildings';
import type { ToyId } from './items';
import { drawMap, unfold } from './maps';
import { elfSeconds } from './toys';

/** What a year brings: the wish list, the world as far as it can be seen, and trouble. */
export interface Plan {
  /** How many elves live in the village, without the ones from cabins. */
  elves: number;
  minimums: Partial<Record<ToyId, number>>;
  total: number;
  buildings: BuildableId[];
  seed: number;
  /** One character per tile, see technic.md section 4. */
  map: string[];
  /** Toys the workshops can make, if not just the ones on the wish letter. */
  toys?: ToyId[];
  /** Wood in the storehouse at the start, if not the usual amount. */
  wood?: number;
  /** When blizzards begin, in seconds since New Year. */
  storms?: number[];
  /** When nightmares set out, in seconds. */
  mares?: number[];
  /** When a late letter asks for more, in seconds. */
  letter?: number;
}

// New buildings are added at the end, so that the number keys always mean the same.
const TOPS: BuildableId[] = ['sawmill', 'paintkitchen', 'workshop'];
const MOST: BuildableId[] = [
  'sawmill', 'paintkitchen', 'workshop', 'spinnery', 'stove', 'cogworks', 'cabin',
];
const ALL: BuildableId[] = [...MOST, 'kettle'];

/**
 * The whole game is played here. Every New Year the fog clears from a new piece of the world. The village is in the
 * middle, so the world opens in every direction.
 */
const WORLD = drawMap({
  size: 58, store: [23, 30], sleigh: [29, 29], santa: [26, 33],
  wood: [[19, 22, 9], [11, 41, 9], [37, 43, 9], [38, 7, 9], [51, 21, 8]],
  berry: [[29, 18, 7], [20, 8, 7], [19, 46, 7], [50, 41, 7]],
  wool: [[36, 26, 7], [7, 31, 8], [26, 6, 7], [47, 52, 8]],
  ore: [[39, 17, 8], [9, 13, 8], [50, 29, 9], [30, 52, 8]],
  gloom: [[28, 44, 8], [46, 34, 8], [42, 49, 8]],
  lake: [[14, 33, 3.2, 4.5], [31, 11, 2.6, 1.6], [42, 40, 2, 3], [47, 45, 3.2, 1.8]],
  deep: [[14, 17, 4.5, 4], [44, 25, 3, 4], [24, 48, 4, 2.5], [44, 12, 4, 3]],
});
/** What can be seen from the first year, and what comes out of the fog in each year after it. */
const STAGES = unfold(WORLD, [
  [[27, 27, 13, 12.5]], // the village clearing
  [[38, 18, 8, 7]], // the ore hill
  [[12, 34, 10, 12]], // the lake, with sheep and spruces behind it
  [[13, 14, 11, 10]], // the deep snow
  [[27, 44, 13, 8]], // the gloom marsh
  [[47, 29, 8, 11]], // the far hill
  [[30, 8, 13, 7]], // the high meadow
  [[46, 47, 10, 9]], // beyond the river
  [[28, 29, 23, 23], [44, 13, 5, 6], [33, 51, 9, 4.5]], // everything there is
]);

type Dream = Omit<Plan, 'map' | 'toys' | 'seed'>;
const NIGHTMARE: Dream[] = [
  { elves: 7, minimums: { top: 8, teddy: 8 }, total: 18, buildings: [...TOPS, 'spinnery'] },
  { elves: 10, minimums: { teddy: 12, train: 10 }, total: 25, buildings: MOST, mares: [100, 180] },
  { elves: 13, minimums: { teddy: 14, train: 12, spider: 12 }, total: 40, buildings: MOST, mares: [90, 150, 210] },
  { elves: 16, minimums: { train: 14, musicbox: 13, spider: 15 }, total: 44, buildings: MOST, mares: [80, 130, 180, 230] },
  { elves: 19, minimums: { teddy: 19, musicbox: 18, doll: 19 }, total: 58, buildings: ALL, storms: [90, 180], mares: [70, 120, 170, 220] },
  { elves: 22, minimums: { robot: 14, doll: 22, jack: 20 }, total: 60, buildings: ALL, mares: [70, 110, 150, 190, 230] },
  { elves: 25, minimums: { teddy: 28, robot: 18, jack: 30 }, total: 76, buildings: ALL, letter: 120, mares: [60, 100, 140, 180, 220, 250] },
  { elves: 28, minimums: { musicbox: 25, doll: 32, heart: 26 }, total: 86, buildings: ALL, storms: [80, 150, 220], mares: [60, 95, 130, 165, 200, 235] },
  { elves: 32, minimums: { teddy: 21, spider: 21, doll: 21, jack: 21, heart: 21 }, total: 112, buildings: ALL, storms: [70, 200], letter: 150, mares: [50, 80, 110, 140, 165, 190, 215, 240, 260] },
];

/** The same world on a good night: no nightmares, no gloom, more elves and shorter letters. */
type Gentle = Pick<Plan, 'minimums'> & Pick<Partial<Plan>, 'storms' | 'letter'>;
const CASUAL: Gentle[] = [
  { minimums: { top: 7, teddy: 7 } },
  { minimums: { teddy: 10, train: 9 } },
  { minimums: { top: 14, teddy: 14, train: 15 } },
  { minimums: { teddy: 15, train: 15, musicbox: 14 } },
  { minimums: { teddy: 17, train: 17, musicbox: 14 }, storms: [120] },
  { minimums: { teddy: 18, train: 16, robot: 15 } },
  { minimums: { top: 18, teddy: 22, robot: 21 }, letter: 120 },
  { minimums: { teddy: 21, train: 21, musicbox: 20 }, storms: [150] },
  { minimums: { top: 16, teddy: 16, train: 16, musicbox: 11, robot: 10 }, storms: [90, 210] },
];
const EXTRA_ELVES = 2;
const sumOf = (minimums: Plan['minimums']): number => Object.values(minimums).reduce((a, b) => a + b, 0);

/** Optional, and in a place of its own. */
export const TUTORIAL: Plan = {
  elves: 5, minimums: { top: 10 }, total: 10, buildings: TOPS, seed: 101,
  map: drawMap({
    size: 18, store: [5, 11], sleigh: [10, 11], santa: [8, 14],
    wood: [[4, 5, 7]], berry: [[12, 4, 5]], clear: [[8.5, 8.5, 9.6, 9.6]],
  }),
};

/** Workshops may make every toy that has been wished for so far: the village keeps what it has learned. */
function written(dreams: Dream[], maps: string[][]): Plan[] {
  const learned = new Set<ToyId>();
  return dreams.map((dream, i): Plan => {
    for (const toy of Object.keys(dream.minimums) as ToyId[]) learned.add(toy);
    return { ...dream, seed: 102 + i, map: maps[i], toys: [...learned] };
  });
}

/** The difficulties. The player chooses one before the first year, and each has a village of its own. */
export const ROAD_IDS = ['christmas', 'nightmare'] as const;
export type Road = (typeof ROAD_IDS)[number];
const WRITTEN: Record<Road, Plan[]> = {
  nightmare: written(NIGHTMARE, STAGES),
  christmas: written(CASUAL.map((gentle, i): Dream => ({
    ...gentle, elves: NIGHTMARE[i].elves + EXTRA_ELVES, total: sumOf(gentle.minimums),
    buildings: NIGHTMARE[i].buildings.filter((b) => b !== 'kettle'),
  })), STAGES.map((map) => map.map((row) => row.replaceAll('G', '.')))),
};
/** So many years are written by hand, and open the world. The ones after them follow a rule. */
export const WRITTEN_YEARS = STAGES.length;

/** How much carrying a wish list takes. Toys that only the total asks for are counted as the easiest kind. */
export function effort({ minimums, total }: Pick<Plan, 'minimums' | 'total'>): number {
  const kinds = Object.keys(minimums) as ToyId[];
  return kinds.reduce((a, t) => a + minimums[t]! * elfSeconds(t), 0) + (total - sumOf(minimums)) * Math.min(...kinds.map(elfSeconds));
}

/** Every later year asks for this much more work than the one before. */
const GROWTH = 1.07;
const LATER_ELVES = 2;
/** More elves than this only stand in each other's way. */
export const MOST_ELVES = 60;
/** The order in which the wishes of the last written year are joined by more of the old ones. */
const RETURNING: Record<Road, ToyId[]> = { christmas: [], nightmare: ['musicbox', 'train', 'robot', 'top'] };

function later(road: Road, year: number): Plan {
  const last = WRITTEN[road][WRITTEN_YEARS - 1];
  const n = year - WRITTEN_YEARS;
  const kinds = [...(Object.keys(last.minimums) as ToyId[]), ...RETURNING[road].slice(0, n)];
  const minimums = Object.fromEntries(kinds.map((t) => [t, 0])) as Record<ToyId, number>;
  const target = effort(last) * GROWTH ** n;
  // One of each in turn, until the sleigh is heavy enough.
  let work = 0;
  for (let i = 0; work < target; i++) {
    const toy = kinds[i % kinds.length];
    minimums[toy]++;
    work += elfSeconds(toy);
  }
  const evenly = (count: number, from: number, to: number): number[] => Array.from({ length: count }, (_, i) => Math.round(from + ((to - from) * i) / (count - 1)));
  return {
    ...last, seed: 101 + year, elves: Math.min(MOST_ELVES, last.elves + LATER_ELVES * n), minimums, total: sumOf(minimums),
    storms: evenly(2 + (n % 2), 70, 220), letter: 90 + (n % 3) * 30,
    ...(last.mares && { mares: evenly(Math.min(16, last.mares.length + n), 45, 265) }),
  };
}

const kept = new Map<string, Plan>();
/** The first year is 1, and there is no last one. `npm run balance` shows how hard they are for the simulated player. */
export function yearPlan(road: Road, year: number): Plan {
  if (year <= WRITTEN_YEARS) return WRITTEN[road][year - 1];
  const key = `${road}${year}`;
  if (!kept.has(key)) kept.set(key, later(road, year));
  return kept.get(key)!;
}
