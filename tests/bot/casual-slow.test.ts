import { expect, it } from 'vitest';
import { campaign } from './balance';

it('Casual: for eleven years even a slow player has time to spare', () => {
  for (const { year, full, seconds } of campaign('christmas', 4, { last: 11, watch: true })) {
    expect(full, `year ${year}`).toBe(true);
    expect(293 - seconds, `year ${year}`).toBeGreaterThanOrEqual(20);
  }
}, 60_000);
