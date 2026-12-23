import { expect, it } from 'vitest';
import { campaign, PAR } from './balance';

it('Nightmare: a quick player fills every list for eleven years, about as fast as planned', () => {
  for (const { year, full, seconds } of campaign('nightmare', 1, { last: 11 })) {
    expect(full, `year ${year}`).toBe(true);
    expect(Math.abs(seconds - PAR.nightmare[year - 1]), `year ${year}`).toBeLessThan(10);
  }
}, 60_000);
