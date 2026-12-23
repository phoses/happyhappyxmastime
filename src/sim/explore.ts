import { FOG, groves } from '../data/maps';
import { WRITTEN_YEARS, yearPlan, type Road } from '../data/years';
import { SIGHT_FAR, SIGHT_NEAR } from '../data/tuning';
import { distances } from './flow';
import { distance, findSources, index, inside, middle, terrainOf, tileOf, tilesNear, walkable, type GameState, type Vec } from './state';

/** The whole world of a difficulty: everything that can ever come out of the fog. */
export const worldRows = (road: Road): string[] => yearPlan(road, WRITTEN_YEARS).map;

/** For every tile of a world the grove that stands on it. */
const known = new WeakMap<string[], Map<number, Vec[]>>();
function groveMap(world: string[]): Map<number, Vec[]> {
  let m = known.get(world);
  if (!m) {
    m = new Map();
    for (const grove of groves(world)) {
      const tiles = grove.map(([x, y]) => ({ x, y }));
      for (const t of tiles) m.set(t.y * world[0].length + t.x, tiles);
    }
    known.set(world, m);
  }
  return m;
}

/**
 * The fog gives way where Santa walks. He clears a good piece at a time, so that the map does not change at every step.
 * Only ground that can be reached on foot is cleared: a grove nobody can get to would block all building.
 */
export function explore(s: GameState): void {
  if (!s.road) return; // the practice place ends where its fog begins
  const world = worldRows(s.road);
  if (world.length !== s.height || world[0].length !== s.width) return;
  const from = s.santa.pos;
  const here = tileOf(from);
  const foggy = (x: number, y: number): boolean => s.tiles[index(s, x, y)].terrain === 'fog';
  const hidden = (x: number, y: number): boolean => inside(s, x, y) && foggy(x, y) && world[y][x] !== FOG;
  let near = false;
  for (let dy = -SIGHT_NEAR; dy <= SIGHT_NEAR; dy++) for (let dx = -SIGHT_NEAR; dx <= SIGHT_NEAR; dx++) near ||= hidden(here.x + dx, here.y + dy);
  if (!near) return;

  const cleared = new Set<number>();
  const found: Vec[][] = [];
  const all = groveMap(world);
  const clear = (x: number, y: number): void => {
    const i = index(s, x, y);
    if (cleared.has(i)) return;
    cleared.add(i);
    const grove = all.get(i);
    if (grove && !found.includes(grove)) found.push(grove);
  };

  near = false;
  const seen = new Set([index(s, here.x, here.y)]);
  const queue = [{ ...here, water: false }];
  for (const t of queue) {
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const [x, y] = [t.x + dx, t.y + dy];
      if (!inside(s, x, y) || seen.has(index(s, x, y)) || world[y][x] === FOG) continue;
      const far = distance(middle({ x, y }), from);
      const land = terrainOf(world[y][x]);
      // He sees across a lake, but not the shore behind it.
      if (far > SIGHT_FAR || (t.water && land !== 'lake')) continue;
      seen.add(index(s, x, y));
      if (foggy(x, y)) {
        near ||= far <= SIGHT_NEAR;
        clear(x, y);
      }
      if (land === 'lake') queue.push({ x, y, water: true });
      else if (foggy(x, y) ? land !== 'source' : walkable(s, x, y)) queue.push({ x, y, water: false });
    }
  }
  if (!near) return;
  // Neither do scraps of fog stay behind, with clear ground on three sides.
  const open = (x: number, y: number): boolean => inside(s, x, y) && (!foggy(x, y) || cleared.has(index(s, x, y)));
  const tidy = (x: number, y: number): void => {
    if (!hidden(x, y) || cleared.has(index(s, x, y))) return;
    if ([[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([dx, dy]) => open(x + dx, y + dy)).length >= 3) clear(x, y);
  };
  // Both lists grow while they are gone through.
  let done = 0;
  for (const i of cleared) {
    // A grove always comes out of the fog whole, with room to walk around it.
    for (; done < found.length; done++) {
      for (const t of found[done]) for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (hidden(t.x + dx, t.y + dy)) clear(t.x + dx, t.y + dy);
    }
    const [x, y] = [i % s.width, Math.floor(i / s.width)];
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) tidy(x + dx, y + dy);
  }

  const rows = world.join('');
  // A new list of tiles tells the drawing that the ground has changed.
  s.tiles = s.tiles.map((t, i) => (cleared.has(i) ? { ...t, terrain: terrainOf(rows[i]) } : t));
  s.mapVersion++;
  findSources(s, s.tiles.map((t, i) => (t.terrain === 'fog' ? FOG : rows[i])).join(''));
  s.events.push({ type: 'cleared' });
  if (s.santa.seek) headFor(s, s.santa.seek);
}

/** Sends Santa to a tile. If it still lies in the fog he goes as close as he can, and further when the fog has cleared. */
export function headFor(s: GameState, to: Vec): boolean {
  delete s.santa.target;
  delete s.santa.seek;
  if (walkable(s, to.x, to.y)) {
    s.santa.target = to;
    return true;
  }
  if (!inside(s, to.x, to.y) || s.tiles[index(s, to.x, to.y)].terrain !== 'fog') return false;
  const ways = distances(s, [tileOf(s.santa.pos)]);
  const target = tilesNear(s, middle(to)).find((t) => ways[index(s, t.x, t.y)] < Infinity);
  if (!target) return false;
  s.santa.target = target;
  s.santa.seek = to;
  return true;
}
