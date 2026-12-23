import { CHEER_BOOST, CHEER_RADIUS, DARK_FEAR, DEEP_SNOW_FACTOR, PATH_AFTER_STEPS, PATH_BOOST, STORM_FACTOR } from '../data/tuning';
import { santaAway } from './calendar';
import { isDark } from './dread';
import { storming } from './hazards';
import {
  building, distance, footprint, index, middle, tileOf, walkable,
  type GameState, type NodeRef, type Vec,
} from './state';

/** Walking distance from every tile to one destination. */
export type Field = Float64Array;

const NEIGHBOURS: readonly [number, number][] = [
  [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1],
];

// Only a cache: everything in it can be recalculated from the state.
const cache = new WeakMap<GameState, { version: number; fields: Map<string, Field> }>();

export function terrainSpeed(s: GameState, x: number, y: number): number {
  const t = s.tiles[index(s, x, y)];
  if (t.path) return PATH_BOOST;
  return t.terrain === 'deep' ? DEEP_SNOW_FACTOR : 1;
}

/** How fast elves do anything here: faster near Santa, slower in the dark. */
export const moraleAt = (s: GameState, p: Vec): number =>
  (!santaAway(s) && distance(p, s.santa.pos) <= CHEER_RADIUS ? CHEER_BOOST : 1) * (isDark(s, p) ? DARK_FEAR : 1);

function occupiedBy(s: GameState, ref: NodeRef): Vec[] {
  if (ref.kind === 'source') return s.sources.find((x) => x.id === ref.id)?.tiles ?? [];
  const b = building(s, ref.id);
  return b ? footprint(b.at, b.size) : [];
}

/** Walkable tiles from which a building or source can be reached by hand. */
export function doorTiles(s: GameState, ref: NodeRef): Vec[] {
  const out: Vec[] = [];
  const seen = new Set<number>();
  for (const t of occupiedBy(s, ref)) {
    for (const [dx, dy] of NEIGHBOURS.slice(0, 4)) {
      const x = t.x + dx;
      const y = t.y + dy;
      if (!walkable(s, x, y) || seen.has(index(s, x, y))) continue;
      seen.add(index(s, x, y));
      out.push({ x, y });
    }
  }
  return out;
}

function canStep(s: GameState, x: number, y: number, dx: number, dy: number): boolean {
  if (!walkable(s, x + dx, y + dy)) return false;
  // No squeezing diagonally between two corners.
  return dx === 0 || dy === 0 || (walkable(s, x + dx, y) && walkable(s, x, y + dy));
}

function stepCost(s: GameState, x: number, y: number, dx: number, dy: number): number {
  const length = dx !== 0 && dy !== 0 ? Math.SQRT2 : 1;
  return (length / 2) * (1 / terrainSpeed(s, x, y) + 1 / terrainSpeed(s, x + dx, y + dy));
}

// The heap lives in plain number arrays, which is several times faster than one object per entry.
let heapD = new Float64Array(4096);
let heapI = new Int32Array(4096);

/** Dijkstra from the goal tiles outwards, with a binary heap. */
export function distances(s: GameState, goals: Vec[]): Field {
  const n = s.width * s.height;
  const dist = new Float64Array(n).fill(Infinity);
  // Each tile is pushed at most once per neighbour.
  if (heapD.length < n * 9) {
    heapD = new Float64Array(n * 9);
    heapI = new Int32Array(n * 9);
  }
  let size = 0;
  const push = (d: number, i: number): void => {
    let c = size++;
    while (c > 0) {
      const p = (c - 1) >> 1;
      if (heapD[p] <= d) break;
      heapD[c] = heapD[p];
      heapI[c] = heapI[p];
      c = p;
    }
    heapD[c] = d;
    heapI[c] = i;
  };
  const removeTop = (): void => {
    const d = heapD[--size];
    const i = heapI[size];
    let p = 0;
    for (;;) {
      let c = p * 2 + 1;
      if (c >= size) break;
      if (c + 1 < size && heapD[c + 1] < heapD[c]) c++;
      if (d <= heapD[c]) break;
      heapD[p] = heapD[c];
      heapI[p] = heapI[c];
      p = c;
    }
    heapD[p] = d;
    heapI[p] = i;
  };

  // Looked up once per tile instead of once per step.
  const free = new Uint8Array(n);
  const cost = new Float64Array(n);
  for (let y = 0; y < s.height; y++) {
    for (let x = 0; x < s.width; x++) {
      const i = y * s.width + x;
      if (!walkable(s, x, y)) continue;
      free[i] = 1;
      cost[i] = 1 / terrainSpeed(s, x, y);
    }
  }
  const open = (x: number, y: number): boolean => x >= 0 && y >= 0 && x < s.width && y < s.height && free[y * s.width + x] === 1;

  for (const g of goals) {
    dist[index(s, g.x, g.y)] = 0;
    push(0, index(s, g.x, g.y));
  }
  while (size > 0) {
    const d = heapD[0];
    const i = heapI[0];
    removeTop();
    if (d > dist[i]) continue;
    const x = i % s.width;
    const y = Math.floor(i / s.width);
    for (const [dx, dy] of NEIGHBOURS) {
      if (!open(x + dx, y + dy)) continue;
      const slanted = dx !== 0 && dy !== 0;
      if (slanted && !(open(x + dx, y) && open(x, y + dy))) continue;
      const j = i + dy * s.width + dx;
      const nd = d + ((slanted ? Math.SQRT2 : 1) / 2) * (cost[i] + cost[j]);
      if (nd < dist[j]) {
        dist[j] = nd;
        push(nd, j);
      }
    }
  }
  return dist;
}

export function fieldTo(s: GameState, to: NodeRef | { kind: 'tile'; at: Vec }): Field {
  let c = cache.get(s);
  if (!c || c.version !== s.mapVersion) {
    c = { version: s.mapVersion, fields: new Map() };
    cache.set(s, c);
  }
  const key = to.kind === 'tile' ? `t${to.at.x},${to.at.y}` : `${to.kind}${to.id}`;
  let f = c.fields.get(key);
  if (!f) {
    f = distances(s, to.kind === 'tile' ? [to.at] : doorTiles(s, to));
    c.fields.set(key, f);
  }
  return f;
}

export function fieldDistance(s: GameState, f: Field, p: Vec): number {
  const t = tileOf(p);
  return f[index(s, t.x, t.y)];
}

/**
 * Moves a walker towards the zero of a distance field, from tile centre to tile centre.
 * Returns true once it stands on a goal tile.
 */
export function walk(
  s: GameState, w: { pos: Vec; next?: Vec }, f: Field, speed: number, seconds: number, tread: boolean,
): boolean {
  let left = seconds;
  const storm = tread && storming(s); // Santa does not mind the weather
  while (left > 1e-9) {
    if (w.next && !walkable(s, w.next.x, w.next.y)) delete w.next;
    const at = tileOf(w.pos);
    if (!w.next) {
      const centred = distance(w.pos, middle(at)) < 1e-6;
      const here = f[index(s, at.x, at.y)];
      if (!centred) {
        w.next = at;
      } else if (here === 0) {
        return true;
      } else {
        let best = Infinity;
        for (const [dx, dy] of NEIGHBOURS) {
          if (!canStep(s, at.x, at.y, dx, dy)) continue;
          const d = f[index(s, at.x + dx, at.y + dy)] + stepCost(s, at.x, at.y, dx, dy);
          if (d < best) {
            best = d;
            w.next = { x: at.x + dx, y: at.y + dy };
          }
        }
        if (!w.next || best === Infinity) {
          delete w.next;
          return false;
        }
      }
    }
    const goal = middle(w.next);
    const gap = distance(w.pos, goal);
    const slow = storm && !s.tiles[index(s, at.x, at.y)].path ? STORM_FACTOR : 1;
    const pace = speed * terrainSpeed(s, at.x, at.y) * slow;
    const reach = pace * left;
    if (reach >= gap) {
      w.pos = goal;
      left -= gap / pace;
      if (tread) s.tiles[index(s, w.next.x, w.next.y)].steps++;
      delete w.next;
    } else {
      w.pos = { x: w.pos.x + ((goal.x - w.pos.x) / gap) * reach, y: w.pos.y + ((goal.y - w.pos.y) / gap) * reach };
      left = 0;
    }
  }
  return false;
}

/** Turns well-trodden snow into paths. Runs once a second, so distances change rarely and predictably. */
export function updatePaths(s: GameState): void {
  let changed = false;
  for (const t of s.tiles) {
    if (!t.path && t.steps >= PATH_AFTER_STEPS) {
      t.path = true;
      changed = true;
    }
  }
  if (changed) s.mapVersion++;
}

/** Would everything still be reachable if these tiles were built on? */
export function keepsMapConnected(s: GameState, covered: Vec[]): boolean {
  const blocked = new Set(covered.map((t) => index(s, t.x, t.y)));
  const free = (x: number, y: number): boolean => walkable(s, x, y) && !blocked.has(index(s, x, y));
  const doors = (tiles: Vec[]): Vec[] =>
    tiles.flatMap((t) => NEIGHBOURS.slice(0, 4).map(([dx, dy]) => ({ x: t.x + dx, y: t.y + dy }))).filter((t) => free(t.x, t.y));

  const places: Vec[][] = [
    ...s.buildings.map((b) => footprint(b.at, b.size)), ...s.sources.map((x) => x.tiles), covered,
  ].map(doors);
  const start = places[0][0];
  if (!start) return false;

  const reached = new Set<number>([index(s, start.x, start.y)]);
  const queue = [start];
  while (queue.length) {
    const { x, y } = queue.pop()!;
    for (const [dx, dy] of NEIGHBOURS.slice(0, 4)) {
      const j = index(s, x + dx, y + dy);
      if (!free(x + dx, y + dy) || reached.has(j)) continue;
      reached.add(j);
      queue.push({ x: x + dx, y: y + dy });
    }
  }
  const people = [s.santa.pos, ...s.elves.map((e) => e.pos)].map(tileOf).filter((t) => free(t.x, t.y));
  return places.every((d) => d.some((t) => reached.has(index(s, t.x, t.y))))
    && people.every((t) => reached.has(index(s, t.x, t.y)));
}
