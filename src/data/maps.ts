/** Maps are described by what is on them, and turned into one character per tile (technic.md section 4). */
export interface MapPlan {
  size: number;
  store: [number, number];
  sleigh: [number, number];
  santa: [number, number];
  /** x, y and number of tiles. */
  wood: [number, number, number][];
  berry: [number, number, number][];
  wool?: [number, number, number][];
  ore?: [number, number, number][];
  gloom?: [number, number, number][];
  /** Ellipses: x, y, half width, half height. */
  lake?: [number, number, number, number][];
  deep?: [number, number, number, number][];
  /** The clearings that can be seen, also as ellipses. Everything else lies in the snow fog. Left out: no fog at all. */
  clear?: [number, number, number, number][];
}

/** A tile that is still hidden in the snow fog. */
export const FOG = '?';
type Ellipse = [number, number, number, number];

/** Is this tile inside the ellipse? The edge is uneven: nobody digs a perfectly oval lake, and fog has no corners. */
function within([cx, cy, rx, ry]: Ellipse, x: number, y: number): boolean {
  const a = Math.atan2(y - cy, x - cx);
  const edge = 1 + 0.13 * Math.sin(a * 3 + cx) + 0.09 * Math.sin(a * 5 + cy);
  return Math.hypot((x - cx) / rx, (y - cy) / ry) <= edge;
}

export function drawMap(p: MapPlan): string[] {
  const n = p.size;
  const map = Array.from({ length: n }, () => Array<string>(n).fill('.'));
  const each = (use: (x: number, y: number) => void): void => {
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) use(x, y);
  };
  const ellipse = (sign: string, list: Ellipse[] = []): void => {
    for (const e of list) each((x, y) => { if (within(e, x, y)) map[y][x] = sign; });
  };
  ellipse(':', p.deep);
  ellipse('~', p.lake);
  const grove = (sign: string, list: [number, number, number][] = []): void => {
    for (const [cx, cy, tiles] of list) {
      const near: { x: number; y: number; d: number }[] = [];
      each((x, y) => near.push({ x, y, d: Math.hypot(x - cx - 0.2, (y - cy + 0.3) * 1.15) }));
      near.sort((a, b) => a.d - b.d).slice(0, tiles).forEach((t) => { map[t.y][t.x] = sign; });
    }
  };
  grove('W', p.wood);
  grove('B', p.berry);
  grove('S', p.wool);
  grove('O', p.ore);
  grove('G', p.gloom);
  for (const [sign, [x, y]] of [['H', p.store], ['X', p.sleigh], ['@', p.santa]] as const) map[y][x] = sign;
  if (p.clear) each((x, y) => { if (!p.clear!.some((e) => within(e, x, y))) map[y][x] = FOG; });
  return map.map((row) => row.join(''));
}

/** A tile and the eight around it, as far as they are on the map. */
const around = (w: number, h: number) => (x: number, y: number): [number, number][] => {
  const out: [number, number][] = [];
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (x + dx >= 0 && y + dy >= 0 && x + dx < w && y + dy < h) out.push([x + dx, y + dy]);
  return out;
};

/** The tiles of every grove, herd, hill and puddle. */
export function groves(world: string[]): [number, number][][] {
  const [w, h] = [world[0].length, world.length];
  const reach = around(w, h);
  const out: [number, number][][] = [];
  const seen = new Set<number>();
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (!'WOSBG'.includes(world[y][x]) || seen.has(y * w + x)) continue;
      const grove: [number, number][] = [[x, y]];
      seen.add(y * w + x);
      for (const [a, b] of grove) {
        for (const [c, d] of reach(a, b)) {
          if (world[d][c] !== world[y][x] || seen.has(d * w + c)) continue;
          seen.add(d * w + c);
          grove.push([c, d]);
        }
      }
      out.push(grove);
    }
  }
  return out;
}

/**
 * One world, seen through less and less fog: the first map shows the first group of clearings, the second map
 * those and the second group, and so on. A grove always comes out of the fog whole, with room to walk around it.
 */
export function unfold(world: string[], stages: Ellipse[][]): string[][] {
  const [w, h] = [world[0].length, world.length];
  const opens = world.map((row, y) => [...row].map((_, x) => {
    const i = stages.findIndex((list) => list.some((e) => within(e, x, y)));
    return i < 0 ? Infinity : i;
  }));
  const reach = around(w, h);
  for (const grove of groves(world)) {
    const first = Math.min(...grove.map(([a, b]) => opens[b][a]));
    for (const [a, b] of grove) for (const [c, d] of reach(a, b)) opens[d][c] = Math.min(opens[d][c], first);
  }
  return stages.map((_, i) => world.map((row, y) => [...row].map((sign, x) => (opens[y][x] <= i ? sign : FOG)).join('')));
}
