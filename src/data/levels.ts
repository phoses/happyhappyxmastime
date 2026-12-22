import type { BuildableId } from './buildings';
import type { ToyId } from './items';
import { drawMap } from './maps';

export interface LevelDef {
  id: number;
  name: string;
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
  /** When blizzards begin, in seconds. */
  storms?: number[];
  /** When nightmares set out, in seconds. */
  mares?: number[];
  /** When a late letter asks for more, in seconds. */
  letter?: number;
}

// New buildings are added at the end, so that the number keys mean the same in every level.
const TOPS: BuildableId[] = ['sawmill', 'paintkitchen', 'workshop'];
const MOST: BuildableId[] = [
  'sawmill', 'paintkitchen', 'workshop', 'spinnery', 'stove', 'cogworks', 'cabin',
];
const ALL: BuildableId[] = [...MOST, 'kettle'];

/** The nightmare road, mechanics.md section 11. `npm run balance` shows how hard each level is for the simulated player. */
export const LEVELS: LevelDef[] = [
  {
    id: 1, name: 'First Snow', elves: 5, minimums: { top: 10 }, total: 10, buildings: TOPS, seed: 101,
    map: drawMap({
      size: 18, store: [5, 11], sleigh: [10, 11], santa: [8, 14],
      wood: [[4, 5, 7]], berry: [[12, 4, 5]],
    }),
  },
  {
    id: 2, name: 'Woolly Whispers', elves: 6, minimums: { top: 10, teddy: 10 }, total: 22, buildings: [...TOPS, 'spinnery'], seed: 102,
    map: drawMap({
      size: 24, store: [8, 15], sleigh: [14, 14], santa: [11, 18],
      wood: [[5, 7, 8]], berry: [[14, 4, 6]], wool: [[20, 11, 6]],
    }),
  },
  {
    id: 3, name: 'All Aboard, Nobody Waves', elves: 8, minimums: { teddy: 8, train: 8 }, total: 18, buildings: MOST, seed: 103, mares: [100, 180],
    map: drawMap({
      size: 28, store: [9, 17], sleigh: [15, 16], santa: [13, 20],
      wood: [[5, 10, 9]], berry: [[13, 4, 6]], ore: [[23, 7, 7]], wool: [[23, 19, 6]],
    }),
  },
  {
    id: 4, name: 'The Lake Looks Back', elves: 12, minimums: { teddy: 6, train: 6, spider: 6 }, total: 20, buildings: MOST, seed: 104, mares: [90, 150, 210],
    map: drawMap({
      size: 32, store: [11, 21], sleigh: [17, 20], santa: [15, 24],
      wood: [[5, 11, 10], [26, 26, 6]], berry: [[15, 4, 7]], ore: [[27, 9, 8]], wool: [[5, 24, 7]],
      lake: [[16, 13, 6, 3.2]],
    }),
  },
  {
    id: 5, name: 'Lullaby Backwards', elves: 14, minimums: { train: 6, musicbox: 7, spider: 6 }, total: 21, buildings: MOST, seed: 105, mares: [80, 130, 180, 230],
    map: drawMap({
      size: 34, store: [12, 20], sleigh: [17, 19], santa: [16, 23],
      wood: [[6, 10, 10], [10, 29, 7]], berry: [[18, 4, 7]], ore: [[29, 10, 8]], wool: [[29, 24, 7]],
      deep: [[24, 14, 4, 5], [12, 13, 3.5, 4]],
    }),
  },
  {
    id: 6, name: 'Blizzard with Teeth', elves: 16, minimums: { teddy: 11, musicbox: 9, doll: 11 }, total: 33, buildings: ALL, seed: 106, storms: [90, 180], mares: [70, 120, 170, 220],
    map: drawMap({
      size: 36, store: [13, 21], sleigh: [19, 20], santa: [17, 24],
      wood: [[6, 11, 10], [14, 31, 8]], berry: [[17, 5, 8], [5, 24, 6]], ore: [[31, 10, 8]], wool: [[31, 25, 8]], gloom: [[27, 32, 7]],
      lake: [[21, 12, 3.5, 2]],
    }),
  },
  {
    id: 7, name: 'The Kettle Hums', elves: 18, minimums: { robot: 6, doll: 8, jack: 6 }, total: 22, buildings: ALL, seed: 107, mares: [70, 110, 150, 190, 230],
    map: drawMap({
      size: 40, store: [15, 22], sleigh: [21, 20], santa: [19, 25],
      wood: [[7, 10, 11], [9, 32, 8]], berry: [[20, 5, 8]], ore: [[34, 10, 9], [32, 31, 9]], wool: [[5, 21, 8]], gloom: [[20, 35, 8]],
      lake: [[27, 26, 3.5, 3]], deep: [[27, 14, 4, 4], [13, 14, 4, 3]],
    }),
  },
  {
    id: 8, name: 'One More Letter', elves: 20, minimums: { teddy: 10, robot: 6, jack: 10 }, total: 28, buildings: ALL, seed: 108, letter: 120, mares: [60, 100, 140, 180, 220, 250],
    map: drawMap({
      size: 42, store: [16, 24], sleigh: [22, 22], santa: [20, 27],
      wood: [[8, 9, 11], [21, 37, 9]], berry: [[23, 5, 8], [5, 28, 7]], ore: [[36, 12, 10]], wool: [[36, 29, 9]], gloom: [[13, 33, 8]],
      lake: [[14, 16, 4, 3], [30, 21, 3, 4]],
    }),
  },
  {
    id: 9, name: 'Across the Black River', elves: 22, minimums: { musicbox: 8, doll: 12, heart: 10 }, total: 32, buildings: ALL, seed: 109, storms: [80, 150, 220], mares: [60, 95, 130, 165, 200, 235],
    map: drawMap({
      size: 44, store: [13, 23], sleigh: [19, 21], santa: [17, 26],
      wood: [[7, 12, 11], [10, 35, 9]], berry: [[16, 6, 8]], ore: [[36, 12, 10]], wool: [[36, 31, 9]], gloom: [[20, 36, 9]],
      lake: [[27, 5, 2.2, 8], [27, 23, 2.2, 5.5], [27, 39, 2.2, 7]], deep: [[34, 21, 4, 4]],
    }),
  },
  {
    id: 10, name: 'The Longest Nightmare', elves: 26, minimums: { teddy: 7, spider: 7, doll: 7, jack: 7, heart: 7 }, total: 37, buildings: ALL, seed: 110, storms: [70, 200], letter: 150, mares: [50, 80, 110, 140, 165, 190, 215, 240, 260],
    map: drawMap({
      size: 48, store: [18, 26], sleigh: [24, 23], santa: [22, 29],
      wood: [[9, 11, 12], [9, 38, 10], [39, 41, 8]], berry: [[25, 5, 9], [42, 32, 7]], ore: [[41, 12, 11], [21, 43, 8]], wool: [[42, 23, 9], [5, 25, 8]], gloom: [[31, 34, 9], [14, 12, 7]],
      lake: [[24, 14, 6, 2.6], [14, 33, 3, 3.5], [35, 33, 3, 3]], deep: [[17, 17, 4, 3.5], [34, 19, 4, 4.5], [25, 37, 5, 3]],
    }),
  },
];

/** The same places on a good night: no nightmares, no gloom, more elves and shorter letters. */
type Gentle = Pick<LevelDef, 'name' | 'minimums'> & Pick<Partial<LevelDef>, 'storms' | 'letter'>;
const GENTLE: Gentle[] = [
  { name: 'Woolly Wishes', minimums: { top: 8, teddy: 8 } },
  { name: 'All Aboard', minimums: { teddy: 6, train: 6 } },
  { name: 'Frozen Lake', minimums: { top: 5, teddy: 5, train: 5 } },
  { name: 'Little Melodies', minimums: { train: 7, musicbox: 7 } },
  { name: 'First Blizzard', minimums: { teddy: 7, train: 7, musicbox: 7 }, storms: [120] },
  { name: 'Tin Friends', minimums: { train: 8, robot: 8 } },
  { name: 'One More Letter', minimums: { top: 7, teddy: 7, robot: 7 }, letter: 120 },
  { name: 'Across the River', minimums: { teddy: 8, train: 8, musicbox: 8 }, storms: [150] },
  { name: 'The Longest Night', minimums: { top: 6, teddy: 6, train: 6, musicbox: 5, robot: 5 }, storms: [90, 210] },
];
const EXTRA_ELVES = 2;

/** After the first level the player chooses one of two roads. */
export const ROAD_IDS = ['christmas', 'nightmare'] as const;
export type Road = (typeof ROAD_IDS)[number];
export const ROADS: Record<Road, LevelDef[]> = {
  nightmare: LEVELS,
  christmas: [LEVELS[0], ...GENTLE.map((gentle, i): LevelDef => {
    const { id, elves, buildings, seed, map } = LEVELS[i + 1];
    return {
      ...gentle, id, seed, elves: elves + EXTRA_ELVES,
      total: Object.values(gentle.minimums).reduce((a, b) => a + b, 0),
      buildings: buildings.filter((b) => b !== 'kettle'),
      map: map.map((row) => row.replaceAll('G', '.')),
    };
  })],
};
