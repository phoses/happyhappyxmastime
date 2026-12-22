import type { Recipe, Stock } from './items';

export const BUILDABLE = [
  'sawmill', 'paintkitchen', 'stove', 'spinnery', 'cogworks', 'workshop', 'cabin', 'kettle',
] as const;
export type BuildableId = (typeof BUILDABLE)[number];
export type BuildingId = BuildableId | 'storehouse' | 'sleigh';

export interface BuildingDef {
  size: number;
  /** Materials taken from the storehouse when it is placed. */
  cost: Stock;
  /** Work-seconds needed to build it. */
  work: number;
  recipe?: Recipe;
}

/** mechanics.md section 7. Footprints must stay square: the draw order depends on it. */
export const BUILDINGS: Record<BuildingId, BuildingDef> = {
  sawmill: { size: 2, cost: { wood: 6 }, work: 8, recipe: { in: { wood: 1 }, out: 'plank', seconds: 2 } },
  paintkitchen: { size: 2, cost: { wood: 4, plank: 4 }, work: 8, recipe: { in: { berry: 1 }, out: 'paint', seconds: 2 } },
  stove: { size: 2, cost: { plank: 4, ore: 6 }, work: 10, recipe: { in: { ore: 2 }, out: 'tin', seconds: 3 } },
  spinnery: { size: 2, cost: { wood: 4, plank: 6 }, work: 10, recipe: { in: { wool: 2 }, out: 'cloth', seconds: 3 } },
  cogworks: { size: 2, cost: { plank: 6, tin: 4 }, work: 12, recipe: { in: { tin: 1 }, out: 'cog', seconds: 2 } },
  workshop: { size: 2, cost: { wood: 4, plank: 8 }, work: 12 },
  cabin: { size: 2, cost: { plank: 8, cloth: 4 }, work: 10 },
  kettle: { size: 2, cost: { plank: 4, tin: 6 }, work: 12, recipe: { in: { gloom: 2 }, out: 'dread', seconds: 3 } },
  storehouse: { size: 2, cost: {}, work: 0 },
  sleigh: { size: 3, cost: {}, work: 0 },
};
