import { execute, type Command } from '../src/sim/commands';
import { nextRandom } from '../src/sim/rng';
import { newGame, type GameState, type NodeRef } from '../src/sim/state';
import { step } from '../src/sim/step';
import { YEAR_TICKS } from '../src/data/tuning';
import { checkBooks, TEST_PLAN } from './helpers';

/** A whole year and a bit of January, so that Santa leaves and comes back. */
export const CHAOS_TICKS = YEAR_TICKS + 400;

/** Presses every button at random. Whatever happens, the books must balance. */
export function chaos(seed: number, watch: boolean): GameState {
  const s = newGame({ ...TEST_PLAN, seed, total: 50, storms: [40, 200], letter: 100, mares: [30, 60, 90, 120, 150, 180, 210, 240, 270] });
  s.buildings[0].output = { wood: 400, plank: 400, ore: 100, tin: 100, cloth: 100 };
  s.ledger.gained = { ...s.buildings[0].output };
  let r = seed;
  const pick = (n: number): number => {
    const x = nextRandom(r);
    r = x.state;
    return Math.floor(x.value * n);
  };
  const node = (): NodeRef => {
    const i = pick(s.sources.length + s.buildings.length);
    return i < s.sources.length
      ? { kind: 'source', id: s.sources[i].id }
      : { kind: 'building', id: s.buildings[i - s.sources.length].id };
  };
  while (s.tick < CHAOS_TICKS) {
    if (s.tick % 7 === 0) {
      const ribbon = s.ribbons.length ? s.ribbons[pick(s.ribbons.length)].id : 0;
      const b = s.buildings[pick(s.buildings.length)].id;
      const roll = pick(100);
      const c: Command =
        roll < 25 ? { do: 'place', kind: s.available[pick(s.available.length)], at: { x: pick(16), y: pick(16) } }
        : roll < 60 ? { do: 'ribbon', from: node(), to: node() }
        : roll < 80 ? { do: 'ribbonElves', ribbon, delta: pick(3) ? 1 : -1 }
        : roll < 85 ? { do: 'removeRibbon', ribbon }
        : roll < 89 ? { do: 'demolish', building: b }
        : roll < 95 ? { do: 'blueprint', building: b, toy: s.toys[pick(s.toys.length)] }
        : { do: 'moveSanta', to: { x: pick(16), y: pick(16) } };
      const out = execute(s, c);
      if (!out.ok && out.reason === 'chooseItem' && c.do === 'ribbon') execute(s, { ...c, item: out.options![pick(out.options!.length)] });
    }
    step(s);
    if (watch) checkBooks(s);
  }
  return s;
}
