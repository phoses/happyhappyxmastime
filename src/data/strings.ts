import { toyStage, type Stage } from '../mood';
import type { BuildingId } from './buildings';
import type { Road } from './levels';
import type { ItemId, RawId } from './items';
import type { ReasonId } from '../sim/state';
import type { HintId } from '../ui/hints';

const ITEM_NAMES: Record<ItemId, string> = {
  wood: 'wood', ore: 'ore', wool: 'wool', berry: 'berries', gloom: 'gloom',
  plank: 'planks', tin: 'tin', cloth: 'cloth', paint: 'paint', cog: 'cogs', dread: 'bottled dread',
  top: 'spinning tops', teddy: 'teddy bears', train: 'toy trains', musicbox: 'music boxes', robot: 'robots',
  spider: 'cuddly spiders', doll: 'dolls that blink', jack: 'jack-in-the-coffins', heart: 'beating tin hearts',
};
/** The same toys, once the dream has got hold of them. */
const TWISTED_NAMES: Partial<Record<ItemId, [string, string]>> = {
  top: ['staring tops', 'screaming tops'],
  teddy: ['three-eyed teddies', 'teddies that bite'],
  train: ['trains with teeth', 'hungry trains'],
  musicbox: ['weeping music boxes', 'music boxes that know your name'],
  robot: ['sleepwalking robots', 'robots that never sleep'],
};
export function itemName(item: ItemId, stage: Stage = toyStage()): string {
  return stage ? TWISTED_NAMES[item]?.[stage - 1] ?? ITEM_NAMES[item] : ITEM_NAMES[item];
}

export const BUILDING_NAMES: Record<BuildingId, string> = {
  sawmill: 'Sawmill', paintkitchen: 'Paint kitchen', stove: 'Tin stove', spinnery: 'Spinnery',
  cogworks: 'Cogworks', workshop: 'Toy workshop', cabin: 'Elf cabin', kettle: 'Dread kettle', storehouse: 'Storehouse', sleigh: 'Sleigh',
};

export const SOURCE_NAMES: Record<RawId, string> = {
  wood: 'Spruce grove', ore: 'Frosty rock', wool: 'Snow sheep', berry: 'Winterberry bush', gloom: 'Gloom puddle',
};

export const REASONS: Record<ReasonId, string> = {
  outside: 'That is off the edge of the paper.',
  occupied: 'Something is already there.',
  blocksWay: 'That would block the way.',
  notAvailable: 'We cannot build that here.',
  noMaterials: 'The storehouse does not have the materials for that yet.',
  cabinLimit: 'Two cabins are plenty.',
  cannotDemolish: 'That one stays.',
  notWanted: 'They have no use for that there.',
  chooseItem: 'What should the elves carry?',
  exists: 'There is already a ribbon there.',
  noIdleElf: 'Every elf is busy. Free one from another ribbon first.',
  missing: 'It is not there any more.',
  over: 'It is already Christmas Eve!',
};

export const UI = {
  title: 'Happy Happy Christmas Time',
  motto: 'Five minutes to Christmas Eve. Every toy goes by elf.',
  play: 'Play',
  mapTitle: 'Which door today?',
  choiceTitle: 'Which way now?',
  choiceText: 'You know how it works. From here the road splits in two. You can change your mind on the level map at any time.',
  roads: 'Difficulty',
  toMap: 'Level map',
  next: 'Next level',
  skip: 'Skip',
  newDoor: 'New!',
  locked: 'Locked',
  allDoneChristmas: 'That was the last door. Merry Christmas! If you dare, there is another road.',
  allDone: 'Santa wakes up. It is the first of December, and it is snowing. It was only a dream. One of the sheep is still staring.',
  hurry: 'Only 30 seconds left!',
  stormSoon: 'A blizzard is coming!',
  stormOver: 'The blizzard is over.',
  letterCame: (n: number, what: string) => `A late letter: ${n} more ${what}, please!`,
  wholeMap: 'Whole map',
  step: (n: number, of: number) => `Step ${n} of ${of}. `,
  notNeeded: 'The workshop does not need this for its blueprint.',
  start: 'Start',
  retry: 'Try again',
  again: 'Play again',
  paused: 'Paused',
  resume: 'Carry on',
  settings: 'Settings',
  music: 'Music',
  effects: 'Sounds',
  calm: 'Calm lines, less movement',
  muteTip: 'M turns all sound off and on.',
  muted: 'Sound off',
  unmuted: 'Sound on',
  cancel: 'Cancel',
  idle: 'Idle elves',
  mareComes: 'A nightmare is coming! Send Santa to meet it.',
  mareSits: 'A nightmare sits on a factory. Walk Santa close to it!',
  haunted: 'A nightmare sits on it. Walk Santa here!',
  total: 'Total',
  remove: 'Remove',
  demolish: 'Demolish',
  elves: 'Elves',
  letterIntro: 'Dear Santa, before the 24th we wish for:',
  atLeast: (n: number) => `at least ${n} toys in all`,
  won: 'Off we go!',
  wonText: (n: number) => [`${n} toys are flying out into the world.`, `${n} toys are flying out into the world. Some of them wave back.`, `${n} things are flying out into the world. Lock the windows.`][toyStage()],
  early: (day: number, time: string) => `Everything was ready on ${day}.12, with ${time} left.`,
  lost: 'Almost!',
  lostText: 'The sleigh stays home this year. What was missing:',
  short: (n: number, what: string) => `${n} ${what} short`,
  shortTotal: (n: number) => `${n} toys short of the total`,
  building: 'Being built',
  working: 'Working',
  resting: 'Ready',
  full: 'Output full: carry something away!',
  hungry: (what: string) => `Waiting for ${what}`,
  dragHint: 'Drag from here to where it should go.',
};

export const ROAD_TEXT: Record<Road, { name: string; level: string; about: string[] }> = {
  christmas: { name: 'Christmas', level: 'Easy', about: ['Ordinary toys, friendly snow.', 'More elves and shorter wish letters.'] },
  nightmare: { name: 'Nightmare', level: 'Hard', about: ['The toys grow teeth. So do the houses.', 'Something sits on your factories, and every level is a little worse.'] },
};

/** What the wish letters explain on the Christmas road. */
const CHRISTMAS_NEWS: Record<number, string[]> = {
  2: [
    'Snow sheep give wool. The spinnery turns wool into cloth.',
    'A teddy needs 2 cloth and 1 wool, straight from the sheep. Click a workshop to choose its blueprint.',
    'Ribbons that leave the same place take turns. When you have built enough, untie the storehouse, or it keeps getting its half.',
    'You start with little wood: tie a ribbon from the spruces to the storehouse.',
  ],
  3: [
    'Ore → tin stove → cogworks makes cogs for the trains. The stove is built of planks and ore, the cogworks of planks and tin.',
    'An elf cabin brings two more elves.',
  ],
  4: ['The lake cannot be crossed, but it is lovely to look at.', 'V shows the whole map.'],
  5: ['A music box needs 1 plank, 2 cogs and 1 cloth.', 'Elves are slow in deep snow until they have trodden a path through it.'],
  6: ['A blizzard slows everybody down for 20 seconds, except on trodden paths. Elves near Santa work faster.'],
  7: ['A robot needs 2 tin, 2 cogs and 1 paint. It has a heart on its chest.'],
  8: ['Somebody is still writing! At two minutes a late letter asks for four more toys.'],
  9: ['The river has two crossings. Ore and wool are on the far side.'],
  10: ['Everything you have learned, in one night. The whole world is waiting.', 'Two blizzards are on their way.'],
};

/** What the wish letter explains at the start of a level. */
export const levelNews = (level: number, road: Road): string[] => (road === 'christmas' && CHRISTMAS_NEWS[level]) || NIGHTMARE_NEWS[level];
const NIGHTMARE_NEWS: Record<number, string[]> = {
  1: [
    'This is a practice morning. A yellow note tells you what to do, one step at a time.',
    'The sleigh leaves as soon as all the wishes are on board.',
  ],
  2: [
    'Snow sheep give wool. The spinnery turns wool into cloth. One of the sheep has been staring at the house.',
    'A teddy needs 2 cloth and 1 wool, straight from the sheep. Click a workshop to choose its blueprint.',
    'Ribbons that leave the same place take turns. When you have built enough, untie the storehouse, or it keeps getting its half.',
    'You start with little wood: tie a ribbon from the spruces to the storehouse.',
  ],
  3: [
    'Ore → tin stove → cogworks makes cogs for the trains. The stove is built of planks and ore, the cogworks of planks and tin.',
    'Something drifts in from the edge of the paper and sits on a factory. The factory stops, and elves nearby are frightened.',
    'Only Santa can chase it away: walk close (WASD) and stay for a second.',
  ],
  4: [
    'The children have begun to wish for spiders. A cuddly spider needs 1 cloth, 2 cogs and 1 paint.',
    'The lake cannot be crossed. Do not look into it for long.',
    'V shows the whole map.',
  ],
  5: [
    'A music box needs 1 plank, 2 cogs and 1 cloth. Nobody has taught them that song.',
    'Elves are slow in deep snow until they have trodden a path through it.',
  ],
  6: [
    'Gloom puddles have opened in the snow. A dread kettle boils 2 gloom into 1 bottled dread. Build it of planks and tin.',
    'A doll needs 1 cloth, 1 plank and 1 dread. It blinks when it is ready.',
    'Blizzards slow everybody down for 20 seconds, except on trodden paths.',
  ],
  7: [
    'A robot needs 2 tin, 2 cogs and 1 paint. A jack-in-the-coffin needs 2 planks, 1 cog and 1 dread.',
    'There are more nightmares now. Do not let Santa wander too far from the factories.',
  ],
  8: [
    'Somebody is still writing. At two minutes a late letter asks for four more toys.',
    'The handwriting is yours.',
  ],
  9: [
    'The river has two crossings. Ore, wool and tin are on the far side.',
    'A tin heart needs 1 tin, 1 paint and 2 dread. It is already beating when you put it in the box.',
  ],
  10: [
    'You have been here before. It was snowing then.',
    'Everything comes tonight: blizzards, a late letter, and nightmares without end.',
    'They are still afraid of one thing. It wears a red coat.',
  ],
};

export const HINTS: Record<HintId, string> = {
  sawmill: 'Toys need planks. Pick the sawmill below, then click the snow near the spruces.',
  wood: 'Drag from the spruces to the sawmill. An elf starts carrying along the ribbon.',
  store: 'Buildings need planks too. Tie a ribbon from the sawmill to the storehouse.',
  paintkitchen: 'Toys need paint too. Build a paint kitchen near the berries.',
  workshop: 'Now build a toy workshop close to the sleigh.',
  berries: 'Tie a ribbon from the berries to the paint kitchen.',
  planks: 'Tie a ribbon from the sawmill to the toy workshop. The two ribbons take turns with the planks.',
  paint: 'Tie a ribbon from the paint kitchen to the toy workshop.',
  sleigh: 'Last one: tie a ribbon from the toy workshop to the sleigh.',
  saving: 'Planks are on their way to the storehouse. Elves near Santa work faster: walk with WASD, or click the snow.',
  fuel: 'Not enough wood. Tie a ribbon from the spruces to the storehouse.',
  waiting: 'You have an idle elf. Click a ribbon and press + to give it a job.',
};
