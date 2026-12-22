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
}

export function drawMap(p: MapPlan): string[] {
  const n = p.size;
  const map = Array.from({ length: n }, () => Array<string>(n).fill('.'));
  const each = (use: (x: number, y: number) => void): void => {
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) use(x, y);
  };
  const ellipse = (sign: string, list: [number, number, number, number][] = []): void => {
    for (const [cx, cy, rx, ry] of list) {
      each((x, y) => {
        const a = Math.atan2(y - cy, x - cx);
        // An uneven shore: nobody digs a perfectly oval lake.
        const edge = 1 + 0.13 * Math.sin(a * 3 + cx) + 0.09 * Math.sin(a * 5 + cy);
        if (Math.hypot((x - cx) / rx, (y - cy) / ry) <= edge) map[y][x] = sign;
      });
    }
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
  // Trees in the corners frame the picture.
  const frame = n < 20 ? 3 : 6;
  grove('W', [[0, 0, frame], [n - 1, 0, frame], [0, n - 1, frame], [n - 1, n - 1, frame]]);
  grove('W', p.wood);
  grove('B', p.berry);
  grove('S', p.wool);
  grove('O', p.ore);
  grove('G', p.gloom);
  for (const [sign, [x, y]] of [['H', p.store], ['X', p.sleigh], ['@', p.santa]] as const) map[y][x] = sign;
  return map.map((row) => row.join(''));
}
