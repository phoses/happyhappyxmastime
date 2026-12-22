import { DT, LEVEL_TICKS, SANTA_SPEED, TICKS_PER_SECOND } from '../data/tuning';
import { moveFreely } from './commands';
import { assignElves, updateElf } from './elves';
import { updateFactory } from './factories';
import { fieldTo, terrainSpeed, updatePaths, walk } from './flow';
import { updateHazards } from './hazards';
import { judge } from './result';
import { tileOf, type GameState } from './state';

/** Advances the game by 1/20 s. Commands are executed between steps. */
export function step(s: GameState): void {
  if (s.result) return;
  s.events = [];
  updateHazards(s);
  assignElves(s);
  moveSanta(s);
  for (const e of s.elves) updateElf(s, e);
  for (const b of s.buildings) updateFactory(s, b);
  s.tick++;
  if (s.tick % TICKS_PER_SECOND === 0) updatePaths(s);
  // The sleigh leaves as soon as the wish list is complete, or when the time is up.
  const loaded = s.events.some((e) => e.type === 'delivered');
  if (!loaded && s.tick < LEVEL_TICKS) return;
  const result = judge(s);
  if (result.won || s.tick >= LEVEL_TICKS) {
    s.result = result;
    s.events.push({ type: 'finished' });
  }
}

function moveSanta(s: GameState): void {
  if (s.santa.target) {
    if (walk(s, s.santa, fieldTo(s, { kind: 'tile', at: s.santa.target }), SANTA_SPEED, DT, false)) delete s.santa.target;
    return;
  }
  const t = tileOf(s.santa.pos);
  moveFreely(s, SANTA_SPEED * terrainSpeed(s, t.x, t.y) * DT);
}
