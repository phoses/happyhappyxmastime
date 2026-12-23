import type { BuildingId } from '../../data/buildings';
import { isToy, type ItemId, type RawId } from '../../data/items';
import { DREAMS, inMood, MOOD_OF, type Dream } from '../../mood';
import { makeSprite, type Sprite, type SpritePlan } from '../crayon';
import { buildingPlan } from './buildings';
import { elf, LOOKS, WALK_DRAWINGS, type Hat, type Pose } from './elf';
import { earth, flyingSleigh, house, parachute } from './flight';
import { gloomPuddle, nightmare } from './haunt';
import { itemPlan } from './items';
import { berryBush, rock, sheep, star, trodden } from './nature';
import { santa, type SantaPose } from './santa';
import type { Stage } from './sawmill';
import { spruce } from './spruce';

/** Finished drawings are larger than on screen, so that zooming in stays sharp. */
const SCALE = 2;
const ITEM_SCALE = 3;
const kept = new Map<string, Sprite[]>();
/** Drawings that nobody has painted on the screen yet. */
const fresh: Sprite[] = [];

/** `dream` is how the thing looks: as it is, at the edge of the dark, or deep inside it. */
function get(name: string, plan: () => SpritePlan, dream: Dream = 0, scale = SCALE): Sprite[] {
  const key = `${dream}/${name}`;
  let k = kept.get(key);
  if (!k) {
    k = inMood(MOOD_OF[dream], () => makeSprite(plan(), scale));
    kept.set(key, k);
    fresh.push(...k);
  }
  return k;
}

const FLIGHT = { flyingSheep: sheep(1, true), earth, flyingSleigh, parachute };
const NATURE: Record<RawId, (kind: number) => SpritePlan> = { wood: spruce, berry: berryBush, ore: rock, wool: sheep, gloom: gloomPuddle };

export const sprites = {
  building: (kind: BuildingId, stage: Stage, dream?: Dream) => get(`b/${kind}/${stage}`, () => buildingPlan(kind, stage), dream),
  elf: (hat: Hat, pose: Pose, drawing: number, look: number, dream?: Dream) => {
    const d = pose === 'walk' || pose === 'carry' || pose === 'work' ? drawing % WALK_DRAWINGS : 0;
    return get(`e/${hat}/${pose}/${d}/${look % LOOKS}`, () => elf(hat, pose, d, look % LOOKS), dream);
  },
  santa: (pose: SantaPose, drawing: number, dream?: Dream) => {
    const d = pose === 'walk' ? drawing % 4 : 0;
    return get(`s/${pose}/${d}`, () => santa(pose, d), dream);
  },
  source: (item: RawId, kind: number, dream?: Dream) => get(`n/${item}/${kind % 3}`, () => NATURE[item](kind % 3), dream),
  /** A toy that was made in the dark looks like it wherever it goes. */
  item: (item: ItemId, stage: Dream = 0) => {
    const s = isToy(item) ? stage : 0;
    return get(`i/${item}/${s}`, () => itemPlan(item, s), 0, ITEM_SCALE);
  },
  nightmare: () => get('nightmare', () => nightmare),
  path: (kind: number, dream?: Dream) => get(`p/${kind % 3}`, () => trodden(kind % 3), dream, 1.5),
  star: () => get('star', () => star),
  house: (kind: number, lit: boolean, dream?: Dream) => get(`h/${kind % 3}/${lit}`, () => house(kind % 3, lit), dream),
  flight: (what: keyof typeof FLIGHT, dream?: Dream) => get(`x/${what}`, () => FLIGHT[what], dream),
};

let round = 0;
/** Runs jobs little by little, so that no frame has to wait. A newer round replaces an older one. */
function slowly(jobs: (() => void)[]): void {
  const mine = ++round;
  const next = (): void => {
    if (mine !== round) return;
    const until = performance.now() + 8;
    fresh.length = 0;
    while (jobs.length && performance.now() < until) {
      jobs.shift()!();
      // Reading one pixel makes the browser paint the strokes now. Otherwise they pile up and freeze a later frame.
      for (const { canvas } of fresh) canvas.getContext('2d')!.getImageData(0, 0, 1, 1);
      fresh.length = 0;
    }
    if (jobs.length) setTimeout(next, 16);
  };
  next();
}

/** Prepares the drawings little by little while the player reads the menus. The dark ones are only needed on Nightmare. */
export function warmUp(dark = false): void {
  const jobs: (() => void)[] = [];
  const hats: Hat[] = ['idle', 'builder', 'gatherer', 'carrier'];
  for (const dream of dark ? DREAMS : DREAMS.slice(0, 1)) {
    for (const item of ['wood', 'berry', 'ore', 'wool', 'gloom'] as RawId[]) for (let k = 0; k < 3; k++) jobs.push(() => sprites.source(item, k, dream));
    for (const kind of ['sawmill', 'paintkitchen', 'workshop', 'spinnery', 'stove', 'cogworks', 'kettle', 'cabin'] as BuildingId[]) {
      for (const stage of ['plan', 'rest', 'work'] as Stage[]) jobs.push(() => sprites.building(kind, stage, dream));
    }
    for (const kind of ['storehouse', 'sleigh'] as BuildingId[]) jobs.push(() => sprites.building(kind, 'rest', dream));
    if (dream) jobs.push(() => sprites.nightmare());
    for (let k = 0; k < 3; k++) jobs.push(() => sprites.path(k, dream));
    for (let d = 0; d < 4; d++) jobs.push(() => sprites.santa('walk', d, dream));
    jobs.push(() => sprites.santa('stand', 0, dream));
    for (let look = 0; look < LOOKS; look++) {
      for (const hat of hats) {
        for (let d = 0; d < 4; d++) {
          jobs.push(() => sprites.elf(hat, 'walk', d, look, dream));
          if (hat === 'gatherer' || hat === 'carrier') jobs.push(() => sprites.elf(hat, 'carry', d, look, dream));
          if (hat === 'gatherer' || hat === 'builder') jobs.push(() => sprites.elf(hat, 'work', d, look, dream));
        }
        jobs.push(() => sprites.elf(hat, 'stand', 0, look, dream));
      }
    }
  }
  for (const what of Object.keys(FLIGHT) as (keyof typeof FLIGHT)[]) jobs.push(() => sprites.flight(what));
  jobs.push(() => sprites.santa('fly', 0));
  for (let k = 0; k < 6; k++) jobs.push(() => sprites.house(k, k > 2));
  slowly(jobs);
}
