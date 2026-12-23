import { DT, EVE_TICK, SANTA_SPEED, TICKS_PER_SECOND } from '../data/tuning';
import { santaAway, seasonOf } from './calendar';
import { moveFreely } from './commands';
import { assignElves, updateElf } from './elves';
import { explore } from './explore';
import { updateFactory } from './factories';
import { fieldTo, terrainSpeed, updatePaths, walk } from './flow';
import { updateHazards } from './hazards';
import { tileOf, type GameState } from './state';
import { checkList, christmas, newYear } from './village';

/** Advances the game by 1/20 s. Commands are executed between steps. It goes on for as many years as anybody wants. */
export function step(s: GameState): void {
  s.events = [];
  updateHazards(s);
  assignElves(s);
  if (!santaAway(s)) {
    moveSanta(s);
    explore(s);
  }
  for (const e of s.elves) updateElf(s, e);
  for (const b of s.buildings) updateFactory(s, b);
  s.tick++;
  if (s.tick % TICKS_PER_SECOND === 0) updatePaths(s);
  const season = seasonOf(s);
  if (season === 0) newYear(s);
  if (season <= EVE_TICK) checkList(s);
  if (season === EVE_TICK) christmas(s);
}

function moveSanta(s: GameState): void {
  if (s.santa.target) {
    if (walk(s, s.santa, fieldTo(s, { kind: 'tile', at: s.santa.target }), SANTA_SPEED, DT, false)) {
      delete s.santa.target;
      delete s.santa.seek;
    }
    return;
  }
  const t = tileOf(s.santa.pos);
  moveFreely(s, SANTA_SPEED * terrainSpeed(s, t.x, t.y) * DT);
}
