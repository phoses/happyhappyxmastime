export const RAW = ['wood', 'ore', 'wool', 'berry', 'gloom'] as const;
export const PARTS = ['plank', 'tin', 'cloth', 'paint', 'cog', 'dread'] as const;
export const TOYS = ['top', 'teddy', 'train', 'musicbox', 'robot', 'spider', 'doll', 'jack', 'heart'] as const;
export const ITEMS = [...RAW, ...PARTS, ...TOYS] as const;

export type RawId = (typeof RAW)[number];
export type ToyId = (typeof TOYS)[number];
export type ItemId = (typeof ITEMS)[number];
export type Stock = Partial<Record<ItemId, number>>;

export interface Recipe {
  in: Stock;
  out: ItemId;
  seconds: number;
}

export function isToy(item: ItemId): item is ToyId {
  return (TOYS as readonly string[]).includes(item);
}
