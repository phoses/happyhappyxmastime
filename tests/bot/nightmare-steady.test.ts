import { expect, it } from 'vitest';
import { campaign } from './balance';

it('Nightmare: a move every two seconds is enough for the first nine years', () => {
  for (const { year, full } of campaign('nightmare', 2, { watch: true })) expect(full, `year ${year}`).toBe(true);
}, 60_000);
