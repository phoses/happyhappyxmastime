import { expect, it } from 'vitest';
import { TUTORIAL } from '../../src/data/years';
import { newGame } from '../../src/sim/state';
import { playYear } from './planner';

it.each([1, 2, 4])('the practice list can be filled with a move every %i s', (pace) => {
  const { filled } = playYear(newGame(TUTORIAL), pace, true);
  expect(filled).toBeLessThan(200 * 20);
}, 60_000);
