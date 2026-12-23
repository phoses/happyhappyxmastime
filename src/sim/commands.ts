import { BUILDINGS, type BuildableId } from '../data/buildings';
import type { ItemId, Stock, ToyId } from '../data/items';
import { BLUEPRINTS } from '../data/toys';
import { DEMOLISH_REFUND, MAX_CABINS, TICKS_PER_SECOND } from '../data/tuning';
import { dropTask, elvesOn, idleElves, leaveRibbon } from './elves';
import { headFor } from './explore';
import { switchRecipe } from './factories';
import { keepsMapConnected } from './flow';
import {
  add, addBuilding, building, count, distance, footprint, index, inside, middle, sameNode, tileOf, tilesNear, walkable,
  type GameState, type NodeRef, type ReasonId, type Vec,
} from './state';
import { available, carriable, storehouse } from './stock';

export type Command =
  | { do: 'moveSanta'; dir?: Vec; to?: Vec }
  | { do: 'place'; kind: BuildableId; at: Vec }
  | { do: 'demolish'; building: number }
  | { do: 'ribbon'; from: NodeRef; to: NodeRef; item?: ItemId }
  | { do: 'ribbonElves'; ribbon: number; delta: 1 | -1 }
  | { do: 'removeRibbon'; ribbon: number }
  | { do: 'blueprint'; building: number; toy: ToyId };

export type Outcome = { ok: true; id?: number } | { ok: false; reason: ReasonId; options?: ItemId[]; id?: number };

const entries = (stock: Stock): [ItemId, number][] => Object.entries(stock) as [ItemId, number][];
const no = (reason: ReasonId): Outcome => ({ ok: false, reason });

/** Can the storehouse pay for this? */
export const affordable = (s: GameState, kind: BuildableId): boolean =>
  entries(BUILDINGS[kind].cost).every(([i, n]) => available(storehouse(s), i) >= n);

/** Also used by the interface to colour the placement preview. */
export function canPlace(s: GameState, kind: BuildableId, at: Vec): Outcome {
  const def = BUILDINGS[kind];
  if (!s.available.includes(kind)) return no('notAvailable');
  if (kind === 'cabin' && s.cabins >= MAX_CABINS) return no('cabinLimit');
  const tiles = footprint(at, def.size);
  if (tiles.some((t) => !inside(s, t.x, t.y) || s.tiles[index(s, t.x, t.y)].terrain === 'fog')) return no('outside');
  if (tiles.some((t) => !walkable(s, t.x, t.y))) return no('occupied');
  if (!affordable(s, kind)) return no('noMaterials');
  if (!keepsMapConnected(s, tiles)) return no('blocksWay');
  return { ok: true };
}

function removeRibbon(s: GameState, id: number): void {
  s.ribbons = s.ribbons.filter((r) => r.id !== id);
  for (const e of s.elves) leaveRibbon(s, e, id);
}

export function execute(s: GameState, c: Command): Outcome {
  switch (c.do) {
    case 'moveSanta': {
      s.santa.dir = c.dir ? { ...c.dir } : { x: 0, y: 0 };
      delete s.santa.target;
      delete s.santa.seek;
      delete s.santa.next;
      if (c.to) {
        const t = tileOf(c.to);
        if (!headFor(s, t)) return no('occupied');
      }
      return { ok: true };
    }
    case 'place': {
      const check = canPlace(s, c.kind, c.at);
      if (!check.ok) return check;
      const def = BUILDINGS[c.kind];
      for (const [i, n] of entries(def.cost)) {
        add(storehouse(s).output, i, -n);
        add(s.ledger.used, i, n);
      }
      if (c.kind === 'cabin') s.cabins++;
      const b = addBuilding(s, c.kind, c.at, def.work * TICKS_PER_SECOND);
      // Anyone standing on the site hops aside.
      for (const w of [s.santa, ...s.elves]) {
        const t = tileOf(w.pos);
        if (s.tiles[index(s, t.x, t.y)].building !== b.id) continue;
        w.pos = middle(tilesNear(s, w.pos)[0]);
        delete w.next;
      }
      if (s.santa.target && !walkable(s, s.santa.target.x, s.santa.target.y)) delete s.santa.target;
      return { ok: true, id: b.id };
    }
    case 'demolish': {
      const b = building(s, c.building);
      if (!b) return no('missing');
      const def = BUILDINGS[b.kind];
      if (b.kind === 'storehouse' || b.kind === 'sleigh' || (b.kind === 'cabin' && b.workLeft <= 0)) return no('cannotDemolish');
      if (b.kind === 'cabin') s.cabins--;
      const store = storehouse(s);
      if (b.working && b.recipe) {
        for (const i of Object.keys(b.recipe.in) as ItemId[]) {
          add(b.input, i, count(b.recipe.in, i));
          add(s.ledger.used, i, -count(b.recipe.in, i));
        }
      }
      for (const stock of [b.input, b.output]) {
        for (const i of Object.keys(stock) as ItemId[]) add(store.output, i, count(stock, i));
      }
      for (const i of Object.keys(b.odd) as ItemId[]) add(store.odd, i, count(b.odd, i));
      for (const [i, n] of entries(def.cost)) {
        const refund = Math.floor(n * DEMOLISH_REFUND);
        if (!refund) continue;
        add(store.output, i, refund);
        add(s.ledger.used, i, -refund);
      }
      for (const t of s.tiles) if (t.building === b.id) delete t.building;
      s.buildings = s.buildings.filter((x) => x !== b);
      s.mapVersion++;
      const ref: NodeRef = { kind: 'building', id: b.id };
      for (const r of s.ribbons.filter((x) => sameNode(x.from, ref) || sameNode(x.to, ref))) removeRibbon(s, r.id);
      for (const e of s.elves) if (e.task?.kind === 'build' && e.task.site === b.id) dropTask(s, e);
      return { ok: true };
    }
    case 'ribbon': {
      const items = carriable(s, c.from, c.to);
      if (!items.length) return no('notWanted');
      let item = c.item;
      if (item === undefined) {
        if (items.length > 1) return { ok: false, reason: 'chooseItem', options: items };
        item = items[0];
      }
      if (!items.includes(item)) return no('notWanted');
      const same = s.ribbons.find((r) => sameNode(r.from, c.from) && sameNode(r.to, c.to) && r.item === item);
      if (same) return { ok: false, reason: 'exists', id: same.id };
      const id = s.nextId++;
      s.ribbons.push({ id, from: { ...c.from }, to: { ...c.to }, item, wanted: 1, served: s.tick });
      return { ok: true, id };
    }
    case 'ribbonElves': {
      const r = s.ribbons.find((x) => x.id === c.ribbon);
      if (!r) return no('missing');
      if (c.delta > 0) {
        if (!idleElves(s).length) return no('noIdleElf');
        r.wanted++;
        return { ok: true };
      }
      if (r.wanted === 0) return { ok: true };
      r.wanted--;
      const crew = elvesOn(s, r.id);
      if (crew.length > r.wanted) leaveRibbon(s, crew.find((e) => !e.carry) ?? crew[0], r.id);
      return { ok: true };
    }
    case 'removeRibbon':
      if (!s.ribbons.some((r) => r.id === c.ribbon)) return no('missing');
      removeRibbon(s, c.ribbon);
      return { ok: true };
    case 'blueprint': {
      const b = building(s, c.building);
      if (!b || b.kind !== 'workshop') return no('missing');
      if (!s.toys.includes(c.toy)) return no('notAvailable');
      b.nextRecipe = BLUEPRINTS[c.toy];
      if (!b.working) switchRecipe(s, b);
      return { ok: true };
    }
  }
}

/** Santa's free walking, sliding along obstacles. */
export function moveFreely(s: GameState, step: number): void {
  const { dir, pos } = s.santa;
  const length = distance(dir, { x: 0, y: 0 });
  if (length === 0) return;
  const reach = 0.25;
  const dx = (dir.x / length) * step;
  const dy = (dir.y / length) * step;
  const free = (x: number, y: number): boolean => walkable(s, Math.floor(x), Math.floor(y));
  if (dx && free(pos.x + dx + Math.sign(dx) * reach, pos.y)) pos.x += dx;
  if (dy && free(pos.x, pos.y + dy + Math.sign(dy) * reach)) pos.y += dy;
}
