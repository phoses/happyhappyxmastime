import type { Recipe, ToyId } from './items';

/** mechanics.md section 8. The level decides which of them are wished for. */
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
