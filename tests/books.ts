import { ITEMS } from '../src/data/items';
import { building, count, type GameState, type NodeRef } from '../src/sim/state';
import { existing } from '../src/sim/stock';

export const bld = (id: number): NodeRef => ({ kind: 'building', id });
export const kind = (s: GameState, k: string): NodeRef => bld(s.buildings.find((b) => b.kind === k)!.id);

/** Nothing disappears, nothing is reserved twice, nobody stands in a wall. */
export function checkBooks(s: GameState): void {
  for (const i of ITEMS) {
    const expected = count(s.ledger.gained, i) - count(s.ledger.used, i);
    if (existing(s, i) !== expected) throw new Error(`tick ${s.tick}: ${i} ${existing(s, i)}, expected ${expected}`);
    for (const b of s.buildings) {
      const inn = s.elves.reduce((n, e) => n + (e.holdIn?.building === b.id && e.holdIn.item === i ? e.holdIn.count : 0), 0);
      const out = s.elves.reduce((n, e) => n + (e.holdOut?.building === b.id && e.holdOut.item === i ? e.holdOut.count : 0), 0);
      if (count(b.reservedIn, i) !== inn || count(b.reservedOut, i) !== out) throw new Error(`tick ${s.tick}: reservations of ${i} at ${b.kind} are off`);
      if (count(b.odd, i) < 0 || count(b.odd, i) > count(b.input, i) + count(b.output, i)) throw new Error(`tick ${s.tick}: ${count(b.odd, i)} odd ${i} at ${b.kind}`);
      if (count(b.output, i) < out) throw new Error(`tick ${s.tick}: ${i} promised twice at ${b.kind}`);
    }
  }
  for (const e of s.elves) {
    if (!Number.isFinite(e.pos.x + e.pos.y)) throw new Error(`elf ${e.id} is lost`);
    if (s.tiles[Math.floor(e.pos.y) * s.width + Math.floor(e.pos.x)].building !== undefined) throw new Error(`elf ${e.id} is inside a building`);
  }
}

export const finished = (s: GameState, id: number): boolean => (building(s, id)?.workLeft ?? 1) <= 0;
