import type { ItemId } from '../data/items';

/** Colours that begin with "!" stay bright however dark the mood gets. */
export const GLOW = '!#FFE36B';
export const EMBER = '!#E8402F';
export const VOID = '!#1B1422';
export const TOOTH = '!#F6EEDA';

/** style.md section 2 */
export const C = {
  paper: '#FBF6E9', shadow: '#C9DCEB', ice: '#8FC4DE', pencil: '#3B3440', santa: '#D8412F', spruce: '#3F7D4E',
  mustard: '#EDB230', wood: '#B87A45', tin: '#8E9AAB', berry: '#8E3B7A', wool: '#F2A9B0', white: '#FFFFFF', skin: '#F6D3B8',
};

export const ITEM_COLORS: Record<ItemId, string> = {
  wood: C.wood, ore: C.tin, wool: C.white, berry: C.berry, gloom: '#5B4A70',
  plank: C.mustard, tin: C.tin, cloth: C.wool, paint: C.berry, cog: C.tin, dread: '#7A4BB0',
  top: C.spruce, teddy: C.wood, train: C.ice, musicbox: C.wool, robot: C.tin,
  spider: '#6E5A7E', doll: C.wool, jack: C.berry, heart: C.santa,
};
