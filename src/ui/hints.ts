import { BUILDINGS, type BuildableId } from '../data/buildings';
import { HINT_AFTER, STEP_AFTER, TICKS_PER_SECOND } from '../data/tuning';
import { affordable } from '../sim/commands';
import { idleElves } from '../sim/elves';
import { factoryState } from '../sim/factories';
import { count, ofKind, sameNode, type GameState, type NodeRef } from '../sim/state';
import { available, storehouse } from '../sim/stock';

export type HintId =
  | 'sawmill' | 'wood' | 'store' | 'saving' | 'fuel' | 'paintkitchen' | 'workshop' | 'berries' | 'planks' | 'paint' | 'sleigh' | 'waiting';
export interface Hint { id: HintId; points: NodeRef[]; build?: BuildableId }
/** The steps of the introduction, in order. */
export const STEPS: HintId[] = ['sawmill', 'wood', 'store', 'paintkitchen', 'workshop', 'berries', 'planks', 'paint', 'sleigh'];

/** The next thing a new player should do in the practice place, or nothing. See mechanics.md section 14. */
export function nextHint(s: GameState): Hint | undefined {
  const node = (kind: Parameters<typeof ofKind>[1]): NodeRef | undefined => {
    const b = ofKind(s, kind);
    return b && { kind: 'building', id: b.id };
  };
  const source = (item: string): NodeRef[] => {
    const found = s.sources.filter((x) => x.item === item).sort((a, b) => b.tiles.length - a.tiles.length)[0];
    return found ? [{ kind: 'source', id: found.id }] : [];
  };
  const tied = (from: NodeRef[] | 'wood' | 'berry', to: NodeRef): boolean =>
    s.ribbons.some((r) => sameNode(r.to, to) && (typeof from === 'string' ? r.item === from : from.some((f) => sameNode(f, r.from))));

  const mill = node('sawmill');
  if (!mill) return { id: 'sawmill', points: source('wood'), build: 'sawmill' };
  if (!tied('wood', mill)) return { id: 'wood', points: [...source('wood'), mill] };
  const kitchen = node('paintkitchen');
  const store = node('storehouse')!;
  if (!kitchen && !tied([mill], store)) return { id: 'store', points: [mill, store] };
  /** What to do while the storehouse cannot pay for the next building. */
  const saving = (kind: BuildableId): Hint | undefined => {
    if (affordable(s, kind)) return undefined;
    if (available(storehouse(s), 'wood') < count(BUILDINGS[kind].cost, 'wood')) return tied('wood', store) ? undefined : { id: 'fuel', points: [...source('wood'), store] };
    return tied([mill], store) ? { id: 'saving', points: [] } : { id: 'store', points: [mill, store] };
  };
  if (!kitchen) return saving('paintkitchen') ?? { id: 'paintkitchen', points: source('berry'), build: 'paintkitchen' };
  const shop = node('workshop');
  if (!shop) return saving('workshop') ?? { id: 'workshop', points: [], build: 'workshop' };
  if (!tied('berry', kitchen)) return { id: 'berries', points: [...source('berry'), kitchen] };
  if (!tied([mill], shop)) return { id: 'planks', points: [mill, shop] };
  if (!tied([kitchen], shop)) return { id: 'paint', points: [kitchen, shop] };
  const sleigh = node('sleigh')!;
  if (!tied([shop], sleigh)) return { id: 'sleigh', points: [shop, sleigh] };
  const hungry = s.buildings.filter((b) => factoryState(b) === 'hungry');
  if (hungry.length && idleElves(s).length) return { id: 'waiting', points: hungry.map((b) => ({ kind: 'building', id: b.id })) };
  return undefined;
}

/** The steps of the introduction come at once; later advice waits until it seems to be needed. */
export class HintTimer {
  private id?: HintId;
  private since = 0;

  reset(): void {
    delete this.id;
    this.since = 0;
  }

  update(s: GameState): Hint | undefined {
    const hint = nextHint(s);
    if (hint?.id !== this.id) {
      this.id = hint?.id;
      this.since = s.tick;
    }
    const wait = hint?.id === 'waiting' ? HINT_AFTER : STEP_AFTER;
    return hint && s.tick - this.since >= wait * TICKS_PER_SECOND ? hint : undefined;
  }
}
