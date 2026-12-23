import type { ItemId } from '../data/items';
import type { Dream } from '../mood';
import { stamp } from './crayon';
import { sprites } from './sprites';

/** Draws an item centred on a point, about `size` pixels wide. */
export function drawItem(g: CanvasRenderingContext2D, item: ItemId, x: number, y: number, size: number, variant = 0, stage?: Dream): void {
  stamp(g, sprites.item(item, stage)[variant], x, y, size / 20);
}
