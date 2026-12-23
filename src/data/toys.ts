import { BUILDINGS } from './buildings';
import type { ItemId, Recipe, ToyId } from './items';

/** mechanics.md section 8. The year decides which of them are wished for. */
export const BLUEPRINTS: Record<ToyId, Recipe> = {
  top: { in: { plank: 1, paint: 1 }, out: 'top', seconds: 4 },
  teddy: { in: { cloth: 2, wool: 1 }, out: 'teddy', seconds: 6 },
  train: { in: { plank: 2, cog: 1, paint: 1 }, out: 'train', seconds: 8 },
  musicbox: { in: { plank: 1, cog: 2, cloth: 1 }, out: 'musicbox', seconds: 10 },
  robot: { in: { tin: 2, cog: 2, paint: 1 }, out: 'robot', seconds: 12 },
  // The ones that nobody remembers wishing for.
  spider: { in: { cloth: 1, cog: 2, paint: 1 }, out: 'spider', seconds: 8 },
  doll: { in: { cloth: 1, plank: 1, dread: 1 }, out: 'doll', seconds: 8 },
  jack: { in: { plank: 2, cog: 1, dread: 1 }, out: 'jack', seconds: 10 },
  heart: { in: { tin: 1, paint: 1, dread: 2 }, out: 'heart', seconds: 12 },
};

const RECIPES = [...Object.values(BUILDINGS).flatMap((b) => b.recipe ?? []), ...Object.values(BLUEPRINTS)];
const GATHER = 3.8;
const CARRY = 2.3;
/** Elf time for one item, brought to where it is needed, with every leg 6 tiles long. mechanics.md section 12. */
export function elfSeconds(item: ItemId): number {
  const recipe = RECIPES.find((r) => r.out === item);
  if (!recipe) return GATHER;
  return (Object.entries(recipe.in) as [ItemId, number][]).reduce((a, [i, n]) => a + n * elfSeconds(i), CARRY);
}
