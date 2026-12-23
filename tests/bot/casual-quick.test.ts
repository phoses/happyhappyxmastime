import { expect, it } from 'vitest';
import { campaign, PAR } from './balance';

// Every campaign is a file of its own, so that they are played at the same time.
it('Casual: a quick player fills every list for eleven years, about as fast as planned', () => {
  for (const { year, full, seconds } of campaign('christmas', 1, { last: 11 })) {
    expect(full, `year ${year}`).toBe(true);
    expect(Math.abs(seconds - PAR.christmas[year - 1]), `year ${year}`).toBeLessThan(10);
  }
}, 60_000);

it('the planned times get longer from one third of the first years to the next, and Casual is always the quicker one', () => {
  for (const par of Object.values(PAR)) {
    const third = (a: number): number => par.slice(a, a + 3).reduce((x, y) => x + y, 0);
    expect(third(3)).toBeGreaterThan(third(0));
    expect(third(6)).toBeGreaterThan(third(3));
  }
  PAR.christmas.forEach((t, i) => expect(t).toBeLessThan(PAR.nightmare[i]));
});
