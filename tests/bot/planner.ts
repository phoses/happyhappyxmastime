import { BUILDINGS, type BuildableId } from '../../src/data/buildings';
import type { ItemId, RawId, Stock, ToyId } from '../../src/data/items';
import type { LevelDef } from '../../src/data/levels';
import { BLUEPRINTS } from '../../src/data/toys';
import { affordable, canPlace, execute, type Command } from '../../src/sim/commands';
import { elvesOn, idleElves } from '../../src/sim/elves';
import { doorTiles, fieldTo } from '../../src/sim/flow';
import { building, count, distance, index, newGame, nodeCenter, ofKind, sum, walkable, type GameState, type NodeRef, type Vec } from '../../src/sim/state';
import { step } from '../../src/sim/step';
import { available, storehouse } from '../../src/sim/stock';
import { bld, checkBooks, kind } from '../books';

const MAKER: Partial<Record<ItemId, BuildableId>> = { plank: 'sawmill', paint: 'paintkitchen', cloth: 'spinnery', tin: 'stove', cog: 'cogworks', dread: 'kettle' };
const RAWS: ItemId[] = ['wood', 'ore', 'wool', 'berry', 'gloom'];

interface Site { name: string; kind: BuildableId; makes: ItemId; near: () => Vec; ref?: NodeRef }
interface Link { from: string; to: string; item: ItemId; id?: number; toy?: ToyId }

/**
 * Plays any level the way a careful person would: factories by their sources, workshops by the sleigh,
 * every ribbon once, then spare elves to wherever the most carrying is left. One command every `pace` seconds.
 */
export function playPlanned(level: LevelDef, pace: number, watch = false, until = Infinity, santa = true): GameState {
  const s = newGame(level);
  const sleigh = kind(s, 'sleigh');
  const store = kind(s, 'storehouse');
  const home = nodeCenter(s, sleigh)!;
  const toys = Object.keys(s.goal.minimums) as ToyId[];

  const walk = (a: NodeRef, b: NodeRef): number => {
    const f = fieldTo(s, b);
    return Math.min(...doorTiles(s, a).map((t) => f[index(s, t.x, t.y)]));
  };
  const nearest = (item: RawId, to: NodeRef): NodeRef =>
    s.sources.filter((x) => x.item === item).map((x): NodeRef => ({ kind: 'source', id: x.id }))
      .sort((a, b) => walk(a, to) - walk(b, to))[0];
  const towards = (a: Vec, b: Vec, far: number): Vec => {
    const d = Math.hypot(b.x - a.x, b.y - a.y);
    return { x: a.x + ((b.x - a.x) / d) * far, y: a.y + ((b.y - a.y) / d) * far };
  };

  /** Toys still to be made, by kind. */
  const missing = (): Map<ToyId, number> => {
    const have = ofKind(s, 'sleigh')!.input;
    const left = new Map(toys.map((t) => [t, Math.max(0, s.goal.minimums[t]! - count(have, t))]));
    const extra = s.goal.total - sum(have) - [...left.values()].reduce((a, b) => a + b, 0);
    if (extra > 0) left.set(toys[0], left.get(toys[0])! + extra);
    return left;
  };

  // What to build: enough of each factory to get through the whole list in about 100 seconds.
  const demand = new Map<ItemId, number>();
  const need = (item: ItemId, n: number): void => {
    demand.set(item, (demand.get(item) ?? 0) + n);
    const recipe = item in BLUEPRINTS ? BLUEPRINTS[item as ToyId] : MAKER[item] && BUILDINGS[MAKER[item]!].recipe;
    if (recipe) for (const [i, k] of Object.entries(recipe.in) as [ItemId, number][]) need(i, k * n);
  };
  for (const [t, n] of missing()) need(t, n);
  // Materials for the buildings themselves.
  need('plank', 12);
  if (demand.has('dread')) need('tin', 6);
  if (demand.has('tin')) need('ore', 6);

  const sites: Site[] = [];
  const links: Link[] = [];
  const sources = new Map<string, NodeRef>([['sleigh', sleigh], ['store', store]]);
  for (const item of RAWS) if (demand.has(item)) sources.set(item, nearest(item as RawId, sleigh));
  sources.set('fuel', nearest('wood', store));
  const at = (name: string): NodeRef | undefined => sources.get(name) ?? sites.find((x) => x.name === name)?.ref;

  const factories: [ItemId, ItemId][] = [['plank', 'wood'], ['paint', 'berry'], ['cloth', 'wool'], ['tin', 'ore'], ['cog', 'tin'], ['dread', 'gloom']];
  for (const [item, from] of factories) {
    if (!demand.has(item)) continue;
    const def = BUILDINGS[MAKER[item]!];
    const copies = Math.ceil((demand.get(item)! * def.recipe!.seconds) / 100);
    for (let i = 0; i < copies; i++) {
      const name = `${item}${i}`;
      const supplier = from === 'tin' ? `tin${i % Math.max(1, Math.ceil((demand.get('tin')! * 3) / 100))}` : from;
      sites.push({ name, kind: MAKER[item]!, makes: item, near: () => towards(nodeCenter(s, at(supplier)!)!, home, from === 'tin' ? 3.5 : 4) });
      links.push({ from: supplier, to: name, item: from });
    }
  }
  const makers = (item: ItemId): string[] => sites.filter((x) => x.makes === item && !(item in BLUEPRINTS)).map((x) => x.name);
  const turn = new Map<ItemId, number>();
  let n = 0;
  for (const t of toys) {
    const copies = Math.ceil((demand.get(t)! * BLUEPRINTS[t].seconds) / 130);
    for (let i = 0; i < copies; i++) {
      const name = `${t}#${i}`;
      const inputs = Object.keys(BLUEPRINTS[t].in) as ItemId[];
      const from = inputs.map((item) => {
        if (item === 'wool') return 'wool';
        const m = makers(item);
        const k = turn.get(item) ?? 0;
        turn.set(item, k + 1);
        return m[k % m.length];
      });
      const spread = n++;
      sites.push({
        name, kind: 'workshop', makes: t,
        near: () => {
          const c = from.map((f) => nodeCenter(s, at(f)!)!).reduce((a, b) => ({ x: a.x + b.x / from.length, y: a.y + b.y / from.length }), { x: 0, y: 0 });
          return towards(home, c, 5 + (spread % 2));
        },
      });
      inputs.forEach((item, k) => links.push({ from: from[k], to: name, item, toy: t }));
      links.push({ from: name, to: 'sleigh', item: t });
    }
  }
  // The hardest toy first, together with everything it needs.
  const order: Site[] = [];
  const costOf = (x: Site): Stock => BUILDINGS[x.kind].cost;
  /** Building material that is still missing from the storehouse. */
  const short = (item: ItemId): number =>
    order.filter((x) => !x.ref).reduce((a, x) => a + count(costOf(x), item), 0) - available(storehouse(s), item);
  const visit = (x: Site): void => {
    if (order.includes(x)) return;
    for (const item of Object.keys(costOf(x)) as ItemId[]) {
      const maker = sites.find((y) => y.makes === item);
      if (maker && maker !== x) visit(maker);
    }
    for (const l of links.filter((y) => y.to === x.name)) {
      const before = sites.find((y) => y.name === l.from);
      if (before) visit(before);
    }
    order.push(x);
  };
  sites.filter((x) => x.kind === 'workshop').reverse().forEach(visit);
  sites.forEach(visit);
  for (const [item, from] of [['cloth', 'cloth0'], ['tin', 'tin0'], ['ore', 'ore'], ['plank', 'plank0'], ['wood', 'fuel']] as [ItemId, string][]) {
    if (short(item) > 0) links.unshift({ from, to: 'store', item });
  }

  const spot = (x: Site): Vec | undefined => {
    const c = x.near();
    let best: { at: Vec; d: number } | undefined;
    for (let y = 1; y < s.height - 2; y++) {
      for (let xx = 1; xx < s.width - 2; xx++) {
        const d = Math.hypot(xx + 1 - c.x, y + 1 - c.y);
        if (d > 9 || (best && d >= best.d)) continue;
        // Leaves a lane around every building.
        let clear = true;
        for (let dy = -1; dy < 3 && clear; dy++) for (let dx = -1; dx < 3 && clear; dx++) clear = walkable(s, xx + dx, y + dy);
        if (clear && canPlace(s, x.kind, { x: xx, y }).ok) best = { at: { x: xx, y }, d };
      }
    }
    return best?.at;
  };

  /** Seconds of carrying that a ribbon still has in front of it. */
  const work = (l: Link): number => {
    const from = at(l.from)!;
    const to = at(l.to)!;
    let items: number;
    if (l.to === 'store') {
      items = Math.max(0, short(l.item)) * 2; // everything else waits for this
    } else {
      const left = missing();
      const wanted = (name: string, item: ItemId): number => {
        if (name === 'store') return Math.max(0, short(item));
        if (name === 'sleigh') return left.get(item as ToyId)! / Math.max(1, sites.filter((x) => x.makes === item).length);
        const x = sites.find((y) => y.name === name)!;
        const recipe = x.kind === 'workshop' ? BLUEPRINTS[x.makes as ToyId] : BUILDINGS[x.kind].recipe!;
        const out = links.filter((y) => y.from === name).reduce((a, y) => a + wanted(y.to, x.makes), 0);
        return out * count(recipe.in, item);
      };
      items = wanted(l.to, l.item);
    }
    return (items / 2) * ((2 * walk(from, to)) / 3 + (from.kind === 'source' ? 3.6 : 0.8));
  };

  const untied = (l: Link): boolean => l.id === undefined && !!at(l.from) && !!at(l.to) && !(l.toy && missing().get(l.toy) === 0) && !(l.to === 'store' && short(l.item) <= 0);

  const next = (): Command | undefined => {
    // Nightmares first: Santa walks to wherever one is about to sit.
    const near = (p: Vec | undefined, q: Vec): boolean => !!p && distance(p, q) < 3;
    const mare = [...s.mares].sort((a, b) => distance(a.pos, s.santa.pos) - distance(b.pos, s.santa.pos))[0];
    if (mare && santa) {
      const c = nodeCenter(s, bld(mare.target))!;
      if (!near(s.santa.pos, c) && !near(s.santa.target, c)) return { do: 'moveSanta', to: doorTiles(s, bld(mare.target)).sort((a, b) => distance(a, s.santa.pos) - distance(b, s.santa.pos))[0] };
    }
    // The storehouse has enough: its ribbon would only take half of everything.
    const idleLine = links.find((l) => l.to === 'store' && l.id !== undefined && short(l.item) <= 0);
    if (idleLine) return { do: 'removeRibbon', ribbon: idleLine.id! };
    // Finished with one kind of toy: stop feeding its workshops, so that the parts go to the others.
    const left = missing();
    const spare = links.find((l) => l.toy && l.id !== undefined && left.get(l.toy) === 0);
    if (spare) return { do: 'removeRibbon', ribbon: spare.id! };
    const link = links.find(untied);
    if (link) return { do: 'ribbon', from: at(link.from)!, to: at(link.to)!, item: link.item };
    const site = order.find((x) => !x.ref);
    if (site && affordable(s, site.kind)) {
      const p = spot(site);
      if (!p) throw new Error(`level ${level.id}: no room for ${site.name}`);
      return { do: 'place', kind: site.kind, at: p };
    }
    const loads = links.filter((l) => l.id !== undefined).map((l) => {
      const crew = elvesOn(s, l.id!).length;
      return { l, crew, now: work(l) };
    });
    if (!loads.length) return undefined;
    const busiest = loads.reduce((a, b) => (b.now / (b.crew + 0.5) > a.now / (a.crew + 0.5) ? b : a));
    if (idleElves(s).length > (site ? 2 : 0)) return busiest.now > 0 ? { do: 'ribbonElves', ribbon: busiest.l.id!, delta: 1 } : undefined;
    const calm = loads.filter((x) => x.crew > 0 && x !== busiest).sort((a, b) => a.now / a.crew - b.now / b.crew)[0];
    if (calm && calm.now / calm.crew < 0.4 * (busiest.now / (busiest.crew + 1))) return { do: 'ribbonElves', ribbon: calm.l.id!, delta: -1 };
    return undefined;
  };

  const pending = new Map<number, ToyId>();
  while (!s.result && s.tick < until) {
    if (s.tick >= 100 && s.tick % Math.round(pace * 20) === 0) {
      const print = [...pending][0];
      let c: Command | undefined;
      if (print) {
        pending.delete(print[0]);
        c = { do: 'blueprint', building: print[0], toy: print[1] };
      } else c = next();
      if (c) {
        const r = execute(s, c);
        if (!r.ok) throw new Error(`level ${level.id}, ${s.tick / 20} s: ${JSON.stringify(c)} ${r.reason}`);
        if (c.do === 'place') {
          const site = order.find((x) => !x.ref)!;
          site.ref = bld(r.id!);
          if (site.kind === 'workshop' && building(s, r.id!)!.recipe!.out !== site.makes) pending.set(r.id!, site.makes as ToyId);
        } else if (c.do === 'ribbon') links.find(untied)!.id = r.id!;
        else if (c.do === 'removeRibbon') delete links.find((l) => l.id === c.ribbon)!.id;
      }
    }
    step(s);
    if (watch) checkBooks(s);
  }
  return s;
}
