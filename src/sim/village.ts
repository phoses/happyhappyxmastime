import type { ItemId } from '../data/items';
import { ROAD_IDS, yearPlan, type Plan } from '../data/years';
import { CABIN_ELVES, PATH_AFTER_STEPS, YEAR_TICKS } from '../data/tuning';
import { seasonOf, yearOf } from './calendar';
import { worldRows } from './explore';
import { judge } from './result';
import { add, count, findSources, footprint, index, middle, nodeCenter, ofKind, spawnElf, terms, terrainOf, tilesNear, type GameState, type Tile } from './state';

/** Notices the moment when the last wish lands in the sleigh. A late letter can open the list again. */
export function checkList(s: GameState): void {
  const { full } = judge(s);
  if (!full) delete s.filled;
  else if (s.filled === undefined) {
    s.filled = seasonOf(s);
    s.events.push({ type: 'filled' });
  }
}

/** 24.12: Santa flies off with everything that is in the sleigh, full list or not. The elves do not even look up. */
export function christmas(s: GameState): void {
  const result = judge(s);
  const sleigh = ofKind(s, 'sleigh')!;
  const toys = sleigh.input;
  for (const i of Object.keys(toys) as ItemId[]) add(s.ledger.used, i, count(toys, i));
  const { odd } = sleigh;
  sleigh.input = {};
  sleigh.odd = {};
  delete s.filled;
  s.past.push({ toys: result.toys, wished: result.wished, stars: result.stars });
  // He will get off where he got on.
  s.santa.pos = middle(tilesNear(s, nodeCenter(s, { kind: 'building', id: sleigh.id })!)[0]);
  delete s.santa.target;
  delete s.santa.seek;
  delete s.santa.next;
  s.events.push({ type: 'christmas', toys, odd, result });
}

/** 1.1: Santa is back with a longer list, more of the world has come out of the fog, and new elves have moved in. */
export function newYear(s: GameState): void {
  s.events.push({ type: 'newYear' });
  if (!s.road) return; // the practice place stays as it is
  const plan = yearPlan(s.road, yearOf(s));
  delete s.letter;
  Object.assign(s, terms(plan));

  const rows = plan.map.join('');
  if (s.tiles.some((t, i) => t.terrain === 'fog' && terrainOf(rows[i]) !== 'fog')) {
    // A new list of tiles tells the drawing that the ground has changed.
    s.tiles = s.tiles.map((t, i) => (t.terrain === 'fog' ? { ...t, terrain: terrainOf(rows[i]) } : t));
    s.mapVersion++;
    findSources(s, rows);
  }

  const home = nodeCenter(s, { kind: 'building', id: ofKind(s, 'sleigh')!.id })!;
  const cabins = s.buildings.filter((b) => b.kind === 'cabin' && b.workLeft <= 0).length;
  const newcomers = plan.elves + cabins * CABIN_ELVES - s.elves.length;
  if (newcomers > 0) for (const t of tilesNear(s, home).slice(0, newcomers)) spawnElf(s, t);
}

/** A village in the save. The tiles are most of a state and nearly all of them follow from the year. */
export interface Village extends Omit<GameState, 'tiles' | 'events'> {
  /** The map it was built on. Another map makes the village useless. */
  world: number;
  /** One character per tile: how trodden the snow is, as a digit in base 36. */
  snow: string;
  /** One character per tile: 1 where the fog has cleared. Villages from before Santa could clear it have none. */
  seen?: string;
}

const TRODDEN = PATH_AFTER_STEPS;
/** A short fingerprint of a map. */
function worldOf({ map }: Plan): number {
  let h = 7;
  for (const row of map) for (let i = 0; i < row.length; i++) h = (Math.imul(h, 31) + row.charCodeAt(i)) | 0;
  return h;
}

/** Works at any moment of the year. */
export function pack(s: GameState): Village {
  const { tiles, events: _, ...rest } = s;
  return {
    ...structuredClone(rest), world: worldOf(yearPlan(s.road!, yearOf(s))),
    snow: tiles.map((t) => (t.path ? TRODDEN : Math.min(TRODDEN - 1, t.steps)).toString(36)).join(''),
    seen: tiles.map((t) => (t.terrain === 'fog' ? 0 : 1)).join(''),
  };
}

/** Undefined when the village does not fit the world, for example because the save is broken. */
export function unpack(v: Village | undefined): GameState | undefined {
  try {
    if (!v || !ROAD_IDS.includes(v.road!) || !Number.isInteger(v.tick) || v.tick < 0) return undefined;
    const plan = yearPlan(v.road!, Math.floor(v.tick / YEAR_TICKS) + 1);
    if (v.world !== worldOf(plan)) return undefined;
    const { world: _, snow, seen, ...rest } = structuredClone(v);
    const rows = plan.map.join('');
    if (snow.length !== rows.length || (seen !== undefined && seen.length !== rows.length)) return undefined;
    const everything = worldRows(v.road!).join('');
    const tiles = [...rows].map((c, i): Tile => {
      const steps = parseInt(snow[i], 36) || 0;
      return { terrain: terrainOf(seen?.[i] === '1' ? everything[i] : c), steps, path: steps >= TRODDEN };
    });
    // Villages from before the dark could spread know nothing of it.
    rest.dark ??= [];
    for (const b of rest.buildings) b.odd ??= {};
    // A late letter may have changed the list, so that comes from the save.
    const s: GameState = { ...rest, ...terms(plan), goal: rest.goal, tiles, events: [] };
    for (const b of s.buildings) for (const t of footprint(b.at, b.size)) tiles[index(s, t.x, t.y)].building = b.id;
    for (const x of s.sources) for (const t of x.tiles) tiles[index(s, t.x, t.y)].source = x.id;
    const stands = (p: { x: number; y: number }): boolean => tiles[index(s, Math.floor(p.x), Math.floor(p.y))] !== undefined;
    const known = new Set([...s.buildings, ...s.sources].map((x) => x.id));
    const sound = ofKind(s, 'storehouse') && ofKind(s, 'sleigh') && stands(s.santa.pos) && s.elves.length > 0
      && s.elves.every((e) => stands(e.pos)) && s.ribbons.every((r) => known.has(r.from.id) && known.has(r.to.id))
      && Array.isArray(s.past) && s.dark.every((d) => Number.isFinite(d.size + d.at.x + d.at.y)) && s.goal.total > 0 && Object.keys(s.goal.minimums).length > 0 && Object.keys(s.goal.minimums).every((t) => s.toys.some((x) => x === t));
    return sound ? s : undefined;
  } catch {
    return undefined;
  }
}
