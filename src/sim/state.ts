import { BUILDINGS, type BuildableId, type BuildingId } from '../data/buildings';
import { TOYS, type ItemId, type RawId, type Recipe, type Stock, type ToyId } from '../data/items';
import type { Plan, Road } from '../data/years';
import { FOG } from '../data/maps';
import { BLUEPRINTS } from '../data/toys';
import { START_WOOD, TICKS_PER_SECOND } from '../data/tuning';
import type { Patch } from './dread';
import { nextRandom } from './rng';

export interface Vec { x: number; y: number }
export type NodeRef = { kind: 'building'; id: number } | { kind: 'source'; id: number };

/** Fog is snow so thick that nobody can see or go there. Santa clears it where he walks, and so does every New Year. */
export type Terrain = 'snow' | 'deep' | 'lake' | 'source' | 'fog';
export interface Tile {
  terrain: Terrain;
  /** How many times an elf has stepped here. */
  steps: number;
  path: boolean;
  building?: number;
  source?: number;
}

export interface Source { id: number; item: RawId; tiles: Vec[]; center: Vec }

export interface Building {
  id: number;
  kind: BuildingId;
  at: Vec;
  size: number;
  /** Building work left, in ticks. Above 0 = under construction. */
  workLeft: number;
  /** Ticks without any builder. */
  alone: number;
  input: Stock;
  output: Stock;
  reservedIn: Stock;
  reservedOut: Stock;
  /** How many of the toys in here were made in the dark, and show it. */
  odd: Stock;
  recipe?: Recipe;
  /** The recipe that takes over after the current toy. */
  nextRecipe?: Recipe;
  working: boolean;
  /** A nightmare sits on it, and nothing moves. */
  haunted: boolean;
  /** Ticks spent on the current batch. */
  progress: number;
}

export interface Ribbon {
  id: number;
  from: NodeRef;
  to: NodeRef;
  item: ItemId;
  wanted: number;
  /** When somebody last set out with a load, or was promised to. Helpers go where the wait is longest. */
  served: number;
}

export interface Haul {
  kind: 'haul';
  /** Undefined when a load is being taken to the storehouse for safekeeping. */
  ribbon?: number;
  from: NodeRef;
  to: NodeRef;
  item: ItemId;
  helping: boolean;
}
export type Task = Haul | { kind: 'build'; site: number };
export type Phase = 'idle' | 'toSource' | 'wait' | 'gather' | 'load' | 'toTarget' | 'unload' | 'toSite' | 'build';
export interface Reservation { building: number; item: ItemId; count: number }

export interface Elf {
  id: number;
  pos: Vec;
  /** The tile being walked to. */
  next?: Vec;
  /** The player's standing order. Stays the same while the elf helps elsewhere. */
  job: { kind: 'idle' } | { kind: 'ribbon'; ribbon: number };
  /** What the elf is doing right now. */
  task?: Task;
  phase: Phase;
  timer: number;
  /** `odd`: how many of them were made in the dark. */
  carry?: { item: ItemId; count: number; odd?: number };
  holdIn?: Reservation;
  holdOut?: Reservation;
  look: number;
}

/** A nightmare: it flies over everything towards one building. */
export interface Mare {
  id: number;
  pos: Vec;
  target: number;
  /** Ticks it has spent close to Santa. */
  scared: number;
}

export interface Result {
  /** Every wish on the list is in the sleigh. */
  full: boolean;
  stars: number;
  toys: number;
  wished: number;
  missing: { toy: ToyId; count: number }[];
  missingTotal: number;
}
/** What is remembered of a Christmas. */
export type Past = Pick<Result, 'toys' | 'wished' | 'stars'>;

export type GameEvent =
  | { type: 'built'; building: number }
  | { type: 'produced'; building: number; item: ItemId }
  | { type: 'delivered'; item: ItemId; count: number }
  | { type: 'storm'; phase: 'soon' | 'begins' | 'ends' }
  | { type: 'letter'; toy: ToyId; count: number }
  | { type: 'mare'; phase: 'comes' | 'sits' | 'gone'; at: Vec }
  | { type: 'filled' }
  | { type: 'cleared' }
  | { type: 'christmas'; toys: Stock; odd: Stock; result: Result }
  | { type: 'newYear' };

export type ReasonId =
  | 'outside' | 'occupied' | 'blocksWay' | 'notAvailable' | 'noMaterials' | 'cabinLimit' | 'cannotDemolish'
  | 'notWanted' | 'chooseItem' | 'exists' | 'noIdleElf' | 'missing';

export interface GameState {
  /** The difficulty. The practice place has none, and wishes for the same every year. */
  road?: Road;
  /** Time since the very first New Year. The year and the date follow from it, see calendar.ts. */
  tick: number;
  width: number;
  height: number;
  tiles: Tile[];
  /** Goes up whenever walking distances may have changed. */
  mapVersion: number;
  /** `seek` is a place in the fog that he is on his way to. */
  santa: { pos: Vec; dir: Vec; target?: Vec; next?: Vec; seek?: Vec };
  elves: Elf[];
  buildings: Building[];
  sources: Source[];
  ribbons: Ribbon[];
  available: BuildableId[];
  toys: ToyId[];
  goal: { minimums: Partial<Record<ToyId, number>>; total: number };
  /** When the list became full, if it is, in ticks since New Year. */
  filled?: number;
  /** Every Christmas so far, oldest first. */
  past: Past[];
  /** Starting times of blizzards and of the late letter, in ticks since New Year. */
  storms: number[];
  letter?: number;
  /** When nightmares set out, in ticks since New Year, and the ones that are here. */
  nights: number[];
  mares: Mare[];
  /** What they have turned into a nightmare. It outlives them for a while. */
  dark: Patch[];
  cabins: number;
  nextId: number;
  rng: number;
  /** Bookkeeping that lets the tests prove no item is ever lost. */
  ledger: { gained: Stock; used: Stock };
  events: GameEvent[];
}

const SOURCE_CHARS: Record<string, RawId> = { W: 'wood', O: 'ore', S: 'wool', B: 'berry', G: 'gloom' };

export const index = (s: GameState, x: number, y: number): number => y * s.width + x;
export const inside = (s: GameState, x: number, y: number): boolean =>
  x >= 0 && y >= 0 && x < s.width && y < s.height;
export const tileOf = (p: Vec): Vec => ({ x: Math.floor(p.x), y: Math.floor(p.y) });
export const middle = (t: Vec): Vec => ({ x: t.x + 0.5, y: t.y + 0.5 });
export const distance = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.y - b.y);

export function walkable(s: GameState, x: number, y: number): boolean {
  if (!inside(s, x, y)) return false;
  const t = s.tiles[index(s, x, y)];
  return t.building === undefined && (t.terrain === 'snow' || t.terrain === 'deep');
}

export const add = (stock: Stock, item: ItemId, n: number): void => {
  const v = (stock[item] ?? 0) + n;
  if (v === 0) delete stock[item];
  else stock[item] = v;
};
export const count = (stock: Stock, item: ItemId): number => stock[item] ?? 0;
export const sum = (stock: Stock): number => Object.values(stock).reduce((a, b) => a + b, 0);

export const building = (s: GameState, id: number): Building | undefined => s.buildings.find((b) => b.id === id);
export const ofKind = (s: GameState, kind: BuildingId): Building | undefined => s.buildings.find((b) => b.kind === kind);
export const sameNode = (a: NodeRef, b: NodeRef): boolean => a.kind === b.kind && a.id === b.id;

export function nodeCenter(s: GameState, ref: NodeRef): Vec | undefined {
  if (ref.kind === 'source') return s.sources.find((x) => x.id === ref.id)?.center;
  const b = building(s, ref.id);
  return b && { x: b.at.x + b.size / 2, y: b.at.y + b.size / 2 };
}

export function footprint(at: Vec, size: number): Vec[] {
  const out: Vec[] = [];
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) out.push({ x: at.x + x, y: at.y + y });
  return out;
}

export function addBuilding(s: GameState, kind: BuildingId, at: Vec, workLeft: number): Building {
  const def = BUILDINGS[kind];
  const b: Building = {
    id: s.nextId++, kind, at: { ...at }, size: def.size, workLeft, alone: 0,
    input: {}, output: {}, reservedIn: {}, reservedOut: {}, odd: {}, working: false, haunted: false, progress: 0,
  };
  // A new workshop starts with something that is wished for right now.
  const recipe = kind === 'workshop' ? BLUEPRINTS[s.toys.find((t) => s.goal.minimums[t]) ?? s.toys[0]] : def.recipe;
  if (recipe) b.recipe = recipe;
  s.buildings.push(b);
  for (const t of footprint(at, def.size)) s.tiles[index(s, t.x, t.y)].building = b.id;
  s.mapVersion++;
  return b;
}

export function spawnElf(s: GameState, at: Vec): void {
  const r = nextRandom(s.rng);
  s.rng = r.state;
  s.elves.push({
    id: s.nextId++, pos: middle(at), job: { kind: 'idle' }, phase: 'idle', timer: 0,
    look: Math.floor(r.value * 1000),
  });
}

/** Walkable tiles in order of closeness to a point. */
export function tilesNear(s: GameState, p: Vec): Vec[] {
  const all: Vec[] = [];
  for (let y = 0; y < s.height; y++) for (let x = 0; x < s.width; x++) if (walkable(s, x, y)) all.push({ x, y });
  return all.sort((a, b) => distance(middle(a), p) - distance(middle(b), p));
}

export const terrainOf = (sign: string): Terrain =>
  sign === FOG ? 'fog' : sign === '~' ? 'lake' : sign === ':' ? 'deep' : SOURCE_CHARS[sign] ? 'source' : 'snow';

/** Touching tiles of the same resource form one source, such as a grove. Sources that are already known stay as they are. */
export function findSources(s: GameState, rows: string): void {
  for (let i = 0; i < rows.length; i++) {
    const item = SOURCE_CHARS[rows[i]];
    if (!item || s.tiles[i].source !== undefined) continue;
    const id = s.nextId++;
    const tiles: Vec[] = [];
    const queue = [i];
    s.tiles[i].source = id;
    while (queue.length) {
      const j = queue.pop()!;
      const x = j % s.width;
      const y = Math.floor(j / s.width);
      tiles.push({ x, y });
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const k = index(s, x + dx, y + dy);
        if (inside(s, x + dx, y + dy) && rows[k] === rows[i] && s.tiles[k].source === undefined) {
          s.tiles[k].source = id;
          queue.push(k);
        }
      }
    }
    const center = {
      x: tiles.reduce((a, t) => a + t.x + 0.5, 0) / tiles.length,
      y: tiles.reduce((a, t) => a + t.y + 0.5, 0) / tiles.length,
    };
    s.sources.push({ id, item, tiles, center });
  }
}

/** Everything about a state that comes from the year and not from the village. */
export function terms(plan: Plan): Pick<GameState, 'available' | 'toys' | 'goal' | 'storms' | 'nights' | 'letter'> {
  return {
    available: [...plan.buildings],
    toys: TOYS.filter((t) => (plan.toys ?? Object.keys(plan.minimums)).includes(t)),
    goal: { minimums: { ...plan.minimums }, total: plan.total },
    storms: (plan.storms ?? []).map((t) => t * TICKS_PER_SECOND),
    nights: (plan.mares ?? []).map((t) => t * TICKS_PER_SECOND),
    ...(plan.letter !== undefined && { letter: plan.letter * TICKS_PER_SECOND }),
  };
}

/** Empty snow on New Year's Day of the first year. */
export function newGame(plan: Plan, road?: Road): GameState {
  const map = plan.map;
  const width = map[0].length;
  if (map.some((row) => row.length !== width)) throw new Error('map rows differ in length');

  const s: GameState = {
    ...terms(plan), ...(road && { road }), past: [], tick: 0, width, height: map.length, tiles: [], mapVersion: 0,
    santa: { pos: { x: 0, y: 0 }, dir: { x: 0, y: 0 } },
    elves: [], buildings: [], sources: [], ribbons: [], mares: [], dark: [],
    cabins: 0, nextId: 1, rng: plan.seed, ledger: { gained: {}, used: {} }, events: [],
  };

  const rows = map.join('');
  for (const c of rows) s.tiles.push({ terrain: terrainOf(c), steps: 0, path: false });
  findSources(s, rows);

  const find = (c: string): Vec => {
    const i = rows.indexOf(c);
    if (i < 0) throw new Error(`map is missing ${c}`);
    return { x: i % width, y: Math.floor(i / width) };
  };
  const store = addBuilding(s, 'storehouse', find('H'), 0);
  const wood = plan.wood ?? START_WOOD;
  add(store.output, 'wood', wood);
  add(s.ledger.gained, 'wood', wood);
  addBuilding(s, 'sleigh', find('X'), 0);

  const start = find('@');
  s.santa.pos = middle(start);
  for (const t of tilesNear(s, middle(start)).slice(1, plan.elves + 1)) spawnElf(s, t);
  return s;
}
