import { expect, it } from 'vitest';
import { PAR, tryLevel } from './balance';

it.each([4, 7, 10])('Christmas level %i leaves even a slow player time to spare', (level) => {
  const quick = tryLevel(level, 1, 'christmas');
  expect(quick.result).toMatchObject({ won: true });
  expect(Math.abs(quick.tick / 20 - PAR.christmas[level - 1])).toBeLessThan(10);
  const slow = tryLevel(level, 4, 'christmas');
  expect(slow.result).toMatchObject({ won: true });
  expect(slow.result!.secondsLeft).toBeGreaterThanOrEqual(20);
}, 60_000);
