import { expect, it } from 'vitest';
import { PAR, tryLevel } from './balance';

// Split over several files so that the levels are played at the same time.
it.each([1, 10])('level %i can be won, also by a slower player, and is as hard as planned', (level) => {
  const quick = tryLevel(level, 1);
  expect(quick.result).toMatchObject({ won: true });
  expect(Math.abs(quick.tick / 20 - PAR.nightmare[level - 1])).toBeLessThan(10);
  expect(tryLevel(level, 2).result).toMatchObject({ won: true });
  // Slow players still get through the first half. After that everybody has to hurry.
  if (level <= 6) expect(tryLevel(level, 4).result).toMatchObject({ won: true });
}, 60_000);
