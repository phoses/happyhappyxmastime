import type { Dream } from '../mood';
import type { BuildingId } from './buildings';
import type { Road } from './years';
import type { ItemId, RawId } from './items';
import type { ReasonId } from '../sim/state';
import type { HintId } from '../ui/hints';

const ITEM_NAMES: Record<ItemId, string> = {
  wood: 'wood', ore: 'ore', wool: 'wool', berry: 'berries', gloom: 'gloom',
  plank: 'planks', tin: 'tin', cloth: 'cloth', paint: 'paint', cog: 'cogs', dread: 'bottled dread',
  top: 'spinning tops', teddy: 'teddy bears', train: 'toy trains', musicbox: 'music boxes', robot: 'robots',
  spider: 'cuddly spiders', doll: 'dolls that blink', jack: 'jack-in-the-coffins', heart: 'beating tin hearts',
};
/** The same toys, once the nightmare has got hold of them: a little, and all the way. */
const TWISTED_NAMES: Partial<Record<ItemId, [string, string]>> = {
  top: ['staring tops', 'screaming tops'],
  teddy: ['three-eyed teddies', 'teddies that bite'],
  train: ['trains with teeth', 'hungry trains'],
  musicbox: ['weeping music boxes', 'music boxes that know your name'],
  robot: ['sleepwalking robots', 'robots that never sleep'],
};
export function itemName(item: ItemId, stage: Dream = 0): string {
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
  outside: 'The snow is too thick there.',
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
};

export const UI = {
  title: 'Happy Happy Christmas Time',
  motto: 'Another year, another list. Every toy goes by elf.',
  play: 'Play',
  tutorial: 'Tutorial',
  toGame: 'To the real game',
  choiceTitle: 'How brave are you?',
  choiceText: 'On 24.12 Santa flies off with the toys, and the list has to be full by then. The elves work on, and on New Year’s Day he is back with a longer list. Each difficulty has a village of its own.',
  carryOn: (road: string, year: number) => `Carry on: ${road}, year ${year}`,
  difficulty: 'Difficulty',
  villageAt: (year: number, date: string) => `Your village: year ${year}, ${date}`,
  noVillage: 'Begins on empty snow',
  back: 'Back',
  newHere: 'New here?',
  newVillage: (road: string) => `New village on ${road}`,
  newVillageSure: (road: string, year: number) => `Leave your ${road} village for good? It is in year ${year}.`,
  newVillageYes: 'Yes, leave it',
  restart: 'Start over',
  restartSure: (road: string, year: number) => `Start over from year 1? Your ${road} village is in year ${year}, and it will be gone for good.`,
  restartYes: 'Yes, start over',
  menu: 'Main menu',
  year: (n: number) => `Year ${n}`,
  practice: 'Practice',
  countdown: (time: string) => `${time} to 24.12`,
  skip: '▶▶ 24.12',
  skipTip: 'Fast forward to 24.12 (N)',
  stopSkip: '❚❚ Stop',
  letter: 'Letter',
  away: 'Santa is out delivering. Back on 1.1.',
  hurry: 'Only 30 seconds to Christmas Eve!',
  filled: 'The list is full! Work ahead, or skip to 24.12.',
  newYear: 'Happy New Year! Santa is back with a longer list.',
  stormSoon: 'A blizzard is coming!',
  stormOver: 'The blizzard is over.',
  letterCame: (n: number, what: string) => `A late letter: ${n} more ${what}, please!`,
  wholeMap: 'Whole map',
  map: 'Map',
  placing: (what: string) => `${what}: tap a place, or drag it there.`,
  step: (n: number, of: number) => `Step ${n} of ${of}. `,
  notNeeded: 'The workshop does not need this for its blueprint.',
  start: 'Start',
  gotIt: 'Got it',
  close: 'Close',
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
  mareSits: 'A nightmare sits on a factory, and it is spreading. Walk Santa close to it!',
  mareGone: 'It has fled! The snow begins to heal.',
  haunted: 'A nightmare sits on it. Walk Santa here!',
  dark: 'The nightmare has reached this place. Elves are slow here.',
  darkWorkshop: 'The nightmare has reached this place. Elves are slow here, and the toys come out wrong.',
  total: 'Total',
  remove: 'Remove',
  demolish: 'Demolish',
  elves: 'Elves',
  letterIntro: 'Dear Santa, before the 24th we wish for:',
  atLeast: (n: number) => `at least ${n} toys in all`,
  practiceDone: 'The list is full!',
  practiceText: 'That is all there is to it. In the real game nobody stops: the village grows, and every year the list is longer.',
  gameOver: 'Game over',
  gameOverText: (year: number) => `Santa had to leave in year ${year}, and the list was not full.`,
  yearAgain: (year: number) => `Start year ${year} again`,
  christmasOf: (year: number) => `Christmas, year ${year}`,
  /** `odd` of them were made in the dark. */
  flown: (n: number, odd: number) => {
    if (n === 0) return 'The sleigh is empty this year. Santa waves all the same.';
    const all = n === 1 ? 'One toy is flying out into the world.' : `${n} toys are flying out into the world.`;
    if (odd === 0) return all;
    const some = odd === n ? (n === 1 ? 'It bites.' : 'All of them bite.') : odd === 1 ? 'One of them bites.' : `${odd} of them bite.`;
    return `${all} ${some}${odd >= n / 2 ? ' Lock the windows.' : ''}`;
  },
  fullList: 'Every wish came true.',
  somebodyWaits: 'Somebody is still waiting:',
  record: (full: number, all: number, stars: number, toys: number) => `Full lists: ${full} of ${all}. Stars: ${stars}. Toys flown out: ${toys}.`,
  short: (n: number, what: string) => `${n} ${what} short`,
  shortTotal: (n: number) => `${n} toys short of the total`,
  building: 'Being built',
  working: 'Working',
  resting: 'Ready',
  full: 'Output full: carry something away!',
  hungry: (what: string) => `Waiting for ${what}`,
  dragHint: 'Drag from here to where it should go.',
};

export const ROAD_TEXT: Record<Road, { name: string; mood: string; about: string[] }> = {
  christmas: { name: 'Casual', mood: 'A merry Christmas', about: ['Ordinary toys, friendly snow.', 'More elves and shorter lists.'] },
  nightmare: { name: 'Nightmare', mood: 'A much harder one', about: ['It begins like any other year.', 'Then something sits on your factories, and the nightmare spreads around it. Only you can chase it away.'] },
};

/** What the wish letters explain on Casual. */
const CHRISTMAS_NEWS: Record<number, string[]> = {
  1: [
    'Snow sheep give wool. The spinnery turns wool into cloth.',
    'A teddy needs 2 cloth and 1 wool, straight from the sheep. Select a workshop to choose its blueprint.',
    'Ribbons that leave the same place take turns. When you have built enough, untie the storehouse, or it keeps getting its half.',
    'You start with little wood: tie a ribbon from the spruces to the storehouse.',
  ],
  2: [
    'The snow has melted from the ore hill in the east.',
    'Ore → tin stove → cogworks makes cogs for the trains. The stove is built of planks and ore, the cogworks of planks and tin.',
    'A workshop keeps making the same toy until you give it a new blueprint. An elf cabin brings two more elves.',
  ],
  3: ['A lake has come out of the fog in the west, with sheep and spruces behind it. It cannot be crossed, but it is lovely to look at.', 'The Whole map button shows all of it.'],
  4: ['The north is open: ore and berries, in deep snow.', 'A music box needs 1 plank, 2 cogs and 1 cloth.', 'Elves are slow in deep snow until they have trodden a path through it.'],
  5: ['The marsh in the south-west is open, with spruces of its own.', 'A blizzard slows everybody down for 20 seconds, except on trodden paths. Elves near Santa work faster.'],
  6: ['The far hill in the south-east is open: more ore, more spruces.', 'A robot needs 2 tin, 2 cogs and 1 paint. It has a heart on its chest.'],
  7: ['The high meadow in the north-east is open, with sheep and spruces.', 'Somebody is still writing! At the end of May a late letter asks for four more toys.'],
  8: ['The land beyond the river, in the far south, is open. Berries and sheep are on the far side.'],
  9: ['The snow has melted everywhere. Everything you have learned, in one year.', 'Two blizzards are on their way.'],
};

/** What the letter says when there is nothing left to explain. */
const LATER_NEWS: Record<Road, string[]> = {
  christmas: ['The list is longer again. Word has got around.', 'The elves have begun to give the factories names.', 'Somebody has wished for the same toy three years in a row.', 'The sheep have started a choir. They practise at night.'],
  nightmare: ['The list is longer again. Some of the names on it are not names.', 'There is one elf more than anybody has counted.', 'One of the letters was posted next year.', 'The sheep have started a choir. It has one song.'],
};

/** What the wish letter explains at New Year. Year 0 is the practice place. */
export function yearNews(year: number, road?: Road): string[] {
  if (!road) return NIGHTMARE_NEWS[0];
  const all = road === 'christmas' ? CHRISTMAS_NEWS : NIGHTMARE_NEWS;
  return all[year] ?? [LATER_NEWS[road][year % LATER_NEWS[road].length], 'Blizzards and a late letter are on their way.'];
}
const NIGHTMARE_NEWS: Record<number, string[]> = {
  0: [
    'This is only practice, in a place of its own. A yellow note tells you what to do, one step at a time.',
    'The practice is over as soon as the list is full.',
  ],
  1: [
    'Snow sheep give wool. The spinnery turns wool into cloth.',
    'A teddy needs 2 cloth and 1 wool, straight from the sheep. Select a workshop to choose its blueprint.',
    'Ribbons that leave the same place take turns. When you have built enough, untie the storehouse, or it keeps getting its half.',
    'You start with little wood: tie a ribbon from the spruces to the storehouse.',
  ],
  2: [
    'The snow has melted from the ore hill in the east. Something else has woken up, too.',
    'Ore → tin stove → cogworks makes cogs for the trains. The stove is built of planks and ore, the cogworks of planks and tin.',
    'A nightmare drifts in from the fog and sits on a factory. The factory stops, and everything around it turns into a nightmare. The longer it sits, the further it spreads.',
    'Elves are slow in the dark, and toys made there come out wrong. Only Santa can chase it away: walk close and stay for a second. Then the snow heals.',
  ],
  3: [
    'The children have begun to wish for spiders. A cuddly spider needs 1 cloth, 2 cogs and 1 paint.',
    'A lake has come out of the fog in the west, with sheep and spruces behind it. Do not look into it for long.',
    'The Whole map button shows all of it.',
  ],
  4: [
    'A music box needs 1 plank, 2 cogs and 1 cloth. It is a friendly song, if nobody disturbs it.',
    'The north is open: ore and berries, in deep snow.',
    'Elves are slow in deep snow until they have trodden a path through it.',
  ],
  5: [
    'The snow has melted in the south-west. It should not have: there are gloom puddles underneath, and around them it is always dark. A dread kettle boils 2 gloom into 1 bottled dread. Build it of planks and tin.',
    'A doll needs 1 cloth, 1 plank and 1 dread. It blinks when it is ready.',
    'Blizzards slow everybody down for 20 seconds, except on trodden paths.',
  ],
  6: [
    'A robot needs 2 tin, 2 cogs and 1 paint. A jack-in-the-coffin needs 2 planks, 1 cog and 1 dread.',
    'The far hill in the south-east is open: ore, spruces, and more gloom.',
    'There are more nightmares now. Do not let Santa wander too far from the factories.',
  ],
  7: [
    'The high meadow in the north-east is open, with sheep and spruces.',
    'Somebody is still writing. At the end of May a late letter asks for four more toys.',
    'The handwriting is yours.',
  ],
  8: [
    'The land beyond the black river, in the far south, is open. Berries, sheep and gloom are on the far side.',
    'A tin heart needs 1 tin, 1 paint and 2 dread. It is already beating when you put it in the box.',
  ],
  9: [
    'The fog is gone. You have been here before. It was snowing then.',
    'Everything comes this year: blizzards, a late letter, and nightmares without end.',
    'They are still afraid of one thing. It wears a red coat.',
  ],
};

/** The same advice where there is no mouse or keyboard. */
export const TOUCH_HINTS: Partial<Record<HintId, string>> = {
  sawmill: 'Toys need planks. Pick the sawmill below, then tap the snow near the spruces.',
  saving: 'Planks are on their way to the storehouse. Elves near Santa work faster: tap the snow to send him there.',
  waiting: 'You have an idle elf. Tap a ribbon and press + to give it a job.',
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
