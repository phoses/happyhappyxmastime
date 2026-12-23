import type { ItemId } from '../data/items';
import { itemName } from '../data/strings';
import type { Dream } from '../mood';
import { drawItem } from '../render/items';

export type Child = Node | string | false | undefined;

/** The player points with a finger, and most likely has no keyboard. */
export const byTouch = matchMedia('(pointer: coarse)');

export function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', ...children: Child[]): HTMLElementTagNameMap[K] {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  for (const c of children) if (c) n.append(c);
  return n;
}

export function button(text: Child, onClick: () => void, cls = ''): HTMLButtonElement {
  const b = el('button', cls, text);
  b.type = 'button';
  b.onclick = () => {
    onClick();
    b.blur(); // otherwise the next key press would press the button again
  };
  return b;
}

export function icon(item: ItemId, size = 26, stage?: Dream): HTMLCanvasElement {
  const c = el('canvas', 'icon');
  c.width = c.height = size * 2;
  c.style.width = c.style.height = `${size}px`;
  c.setAttribute('role', 'img');
  c.setAttribute('aria-label', itemName(item, stage));
  const g = c.getContext('2d')!;
  g.scale(2, 2);
  drawItem(g, item, size / 2, size / 2, size * 0.8, 0, stage);
  return c;
}
