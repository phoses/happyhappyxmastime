import { expect, it } from 'vitest';
import { campaign } from './balance';

it('Nightmare: the late lists cannot be filled if Santa never chases the nightmares away', () => {
  const missed = campaign('nightmare', 1, { santa: false }).filter((y) => !y.full).map((y) => y.year);
  expect(missed).toEqual(expect.arrayContaining([6, 7, 8, 9]));
}, 60_000);
