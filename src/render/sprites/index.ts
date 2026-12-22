import type { BuildingId } from '../../data/buildings';
import { isToy, type ItemId, type RawId } from '../../data/items';
import { toyStage, type Stage as ToyStage } from '../../mood';
import { makeSprite, type Sprite, type SpritePlan } from '../crayon';
import { buildingPlan } from './buildings';
import { elf, LOOKS, WALK_DRAWINGS, type Hat, type Pose } from './elf';
import { drift, earth, flyingSleigh, house, mug, parachute } from './ending';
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

function get(key: string, plan: () => SpritePlan, scale = SCALE): Sprite[] {
  let s = kept.get(key);
  if (!s) {
    s = makeSprite(plan(), scale);
    kept.set(key, s);
  }
  return s;
}

const ENDING = { flyingSheep: sheep(1, true), drift, earth, flyingSleigh, mug, parachute };
const NATURE: Record<RawId, (kind: number) => SpritePlan> = { wood: spruce, berry: berryBush, ore: rock, wool: sheep, gloom: gloomPuddle };

export const sprites = {
  building: (kind: BuildingId, stage: Stage) => get(`b/${kind}/${stage}`, () => buildingPlan(kind, stage)),
  elf: (hat: Hat, pose: Pose, drawing: number, look: number) => {
    const d = pose === 'walk' || pose === 'carry' || pose === 'work' ? drawing % WALK_DRAWINGS : 0;
    return get(`e/${hat}/${pose}/${d}/${look % LOOKS}`, () => elf(hat, pose, d, look % LOOKS));
  },
  santa: (pose: SantaPose, drawing: number) => {
    const d = pose === 'walk' ? drawing % 4 : 0;
    return get(`s/${pose}/${d}`, () => santa(pose, d));
  },
  source: (item: RawId, kind: number) => get(`n/${item}/${kind % 3}`, () => NATURE[item](kind % 3)),
  item: (item: ItemId, stage: ToyStage = toyStage()) => get(`i/${item}/${isToy(item) ? stage : 0}`, () => itemPlan(item, stage), ITEM_SCALE),
  nightmare: () => get('nightmare', () => nightmare),
  path: (kind: number) => get(`p/${kind % 3}`, () => trodden(kind % 3), 1.5),
  star: () => get('star', () => star),
  house: (kind: number, lit: boolean) => get(`h/${kind % 3}/${lit}`, () => house(kind % 3, lit)),
  ending: (what: keyof typeof ENDING) => get(`x/${what}`, () => ENDING[what]),
};

let round = 0;
/** The mood has changed: everything except items has to be drawn again. */
export function forget(): void {
  for (const key of [...kept.keys()]) if (!key.startsWith('i/')) kept.delete(key);
}

/** Prepares the drawings little by little while the player reads the menus. */
export function warmUp(): void {
  const mine = ++round;
  const jobs: (() => Sprite[])[] = [];
  for (const item of ['wood', 'berry', 'ore', 'wool', 'gloom'] as RawId[]) for (let k = 0; k < 3; k++) jobs.push(() => sprites.source(item, k));
  for (const kind of ['sawmill', 'paintkitchen', 'workshop', 'spinnery', 'stove', 'cogworks', 'kettle', 'cabin'] as BuildingId[]) {
    for (const stage of ['plan', 'rest', 'work'] as Stage[]) jobs.push(() => sprites.building(kind, stage));
  }
  jobs.push(() => sprites.nightmare());
  const hats: Hat[] = ['idle', 'builder', 'gatherer', 'carrier'];
  for (let d = 0; d < 4; d++) jobs.push(() => sprites.santa('walk', d));
  for (let look = 0; look < LOOKS; look++) {
    for (const hat of hats) {
      for (let d = 0; d < 4; d++) {
        jobs.push(() => sprites.elf(hat, 'walk', d, look));
        if (hat === 'gatherer' || hat === 'carrier') jobs.push(() => sprites.elf(hat, 'carry', d, look));
        if (hat === 'gatherer' || hat === 'builder') jobs.push(() => sprites.elf(hat, 'work', d, look));
      }
      jobs.push(() => sprites.elf(hat, 'stand', 0, look));
    }
  }
  for (const what of Object.keys(ENDING) as (keyof typeof ENDING)[]) jobs.push(() => sprites.ending(what));
  for (let k = 0; k < 6; k++) jobs.push(() => sprites.house(k, k > 2));
  const next = (): void => {
    if (mine !== round) return; // a newer mood is being prepared
    const until = performance.now() + 8;
    while (jobs.length && performance.now() < until) {
      // Reading one pixel makes the browser paint the strokes now. Otherwise they pile up and freeze a later frame.
      for (const { canvas } of jobs.shift()!()) canvas.getContext('2d')!.getImageData(0, 0, 1, 1);
    }
    if (jobs.length) setTimeout(next, 16);
  };
  next();
}
