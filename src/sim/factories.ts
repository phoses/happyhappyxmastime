import { isToy, type ItemId } from '../data/items';
import { OUTPUT_LIMIT, TICKS_PER_SECOND } from '../data/tuning';
import { isDark } from './dread';
import { add, count, nodeCenter, sum, type Building, type GameState } from './state';
import { accepts, storehouse } from './stock';

export type FactoryState = 'none' | 'building' | 'working' | 'hungry' | 'full' | 'haunted';

const outputFull = (b: Building): boolean => sum(b.output) >= OUTPUT_LIMIT;

export function missingItems(b: Building): ItemId[] {
  if (!b.recipe) return [];
  return (Object.keys(b.recipe.in) as ItemId[]).filter((i) => count(b.input, i) < count(b.recipe!.in, i));
}

export function factoryState(b: Building): FactoryState {
  if (b.workLeft > 0) return 'building';
  if (!b.recipe) return 'none';
  if (b.haunted) return 'haunted';
  if (b.working) return 'working';
  return outputFull(b) ? 'full' : 'hungry';
}

/** Takes the new blueprint into use and sends ingredients it cannot use to the storehouse. */
export function switchRecipe(s: GameState, b: Building): void {
  if (!b.nextRecipe) return;
  b.recipe = b.nextRecipe;
  delete b.nextRecipe;
  for (const item of Object.keys(b.input) as ItemId[]) {
    if (accepts(b, item)) continue;
    add(storehouse(s).output, item, count(b.input, item));
    delete b.input[item];
  }
}

export function updateFactory(s: GameState, b: Building): void {
  if (b.workLeft > 0 || !b.recipe || b.haunted) return;
  if (!b.working) {
    switchRecipe(s, b);
    if (outputFull(b) || missingItems(b).length) return;
    for (const item of Object.keys(b.recipe.in) as ItemId[]) {
      const n = count(b.recipe.in, item);
      add(b.input, item, -n);
      add(s.ledger.used, item, n);
    }
    b.working = true;
    b.progress = 0;
  }
  b.progress++;
  if (b.progress < b.recipe.seconds * TICKS_PER_SECOND) return;
  add(b.output, b.recipe.out, 1);
  if (isToy(b.recipe.out) && isDark(s, nodeCenter(s, { kind: 'building', id: b.id })!)) add(b.odd, b.recipe.out, 1);
  add(s.ledger.gained, b.recipe.out, 1);
  s.events.push({ type: 'produced', building: b.id, item: b.recipe.out });
  b.working = false;
  b.progress = 0;
}
