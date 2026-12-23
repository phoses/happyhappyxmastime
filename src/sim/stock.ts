import { ITEMS, isToy, type ItemId } from '../data/items';
import { INPUT_BATCHES } from '../data/tuning';
import { add, building, count, ofKind, sum, type Building, type Elf, type GameState, type NodeRef, type Ribbon } from './state';

/** Does this building want the item at all, once it is finished? */
export function accepts(b: Building, item: ItemId): boolean {
  if (b.kind === 'storehouse') return true;
  if (b.kind === 'sleigh') return isToy(item);
  return count((b.nextRecipe ?? b.recipe)?.in ?? {}, item) > 0;
}

export function roomFor(b: Building, item: ItemId): number {
  if (b.workLeft > 0 || !accepts(b, item)) return 0;
  if (b.kind === 'storehouse' || b.kind === 'sleigh') return Infinity;
  const limit = count((b.nextRecipe ?? b.recipe)!.in, item) * INPUT_BATCHES;
  return Math.max(0, limit - count(b.input, item) - count(b.reservedIn, item));
}

export const available = (b: Building, item: ItemId): number => count(b.output, item) - count(b.reservedOut, item);

export function put(b: Building, { item, count: n, odd = 0 }: NonNullable<Elf['carry']>): void {
  add(b.kind === 'storehouse' ? b.output : b.input, item, n);
  add(b.odd, item, odd);
}

/** Picks up what was promised. Toys that look back go first: nobody likes to have them in the house. */
export function take(b: Building, item: ItemId, n: number): NonNullable<Elf['carry']> {
  const odd = Math.min(n, count(b.odd, item));
  add(b.output, item, -n);
  add(b.odd, item, -odd);
  return { item, count: n, ...(odd && { odd }) };
}

/** Items that could travel from one place to another. */
export function carriable(s: GameState, from: NodeRef, to: NodeRef): ItemId[] {
  if (to.kind !== 'building') return [];
  const target = building(s, to.id);
  if (!target || (from.kind === 'building' && from.id === to.id)) return [];
  let offered: readonly ItemId[] = [];
  if (from.kind === 'source') {
    const src = s.sources.find((x) => x.id === from.id);
    if (src) offered = [src.item];
  } else {
    const b = building(s, from.id);
    if (b?.kind === 'storehouse') offered = ITEMS;
    else if (b) {
      const out = (b.nextRecipe ?? b.recipe)?.out;
      if (out) offered = [out];
    }
  }
  return offered.filter((i) => accepts(target, i));
}

/** The item a ribbon carries next. A workshop ribbon follows the blueprint and clears older toys first. */
export function ribbonItem(s: GameState, r: Ribbon): ItemId {
  if (r.from.kind !== 'building') return r.item;
  const b = building(s, r.from.id);
  if (b?.kind !== 'workshop') return r.item;
  return ITEMS.find((i) => isToy(i) && available(b, i) > 0) ?? (b.nextRecipe ?? b.recipe)?.out ?? r.item;
}

export function release(s: GameState, e: Elf): void {
  if (e.holdIn) {
    const b = building(s, e.holdIn.building);
    if (b) add(b.reservedIn, e.holdIn.item, -e.holdIn.count);
    delete e.holdIn;
  }
  if (e.holdOut) {
    const b = building(s, e.holdOut.building);
    if (b) add(b.reservedOut, e.holdOut.item, -e.holdOut.count);
    delete e.holdOut;
  }
}

export function holdIn(e: Elf, b: Building, item: ItemId, n: number): void {
  add(b.reservedIn, item, n);
  e.holdIn = { building: b.id, item, count: n };
}
export function holdOut(e: Elf, b: Building, item: ItemId, n: number): void {
  add(b.reservedOut, item, n);
  e.holdOut = { building: b.id, item, count: n };
}

/** Every copy of an item that exists somewhere right now. */
export function existing(s: GameState, item: ItemId): number {
  let n = 0;
  for (const b of s.buildings) n += count(b.input, item) + count(b.output, item);
  for (const e of s.elves) if (e.carry?.item === item) n += e.carry.count;
  return n;
}

export const storehouse = (s: GameState): Building => ofKind(s, 'storehouse')!;
export const delivered = (s: GameState): number => sum(ofKind(s, 'sleigh')!.input);
