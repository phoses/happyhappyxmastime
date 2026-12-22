import { expect, it } from 'vitest';
import { LEVELS } from '../../src/data/levels';
import { playPlanned } from './planner';

it.each([3, 6, 8, 10])('level %i cannot be won if Santa never chases the nightmares away', (level) => {
  expect(playPlanned(LEVELS[level - 1], 1, false, Infinity, false).result).toMatchObject({ won: false });
}, 60_000);
