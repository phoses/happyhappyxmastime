import { expect, it } from 'vitest';
import { campaign } from './balance';

it('Nightmare: slow players fill the first five lists. After that everybody has to hurry', () => {
  for (const { year, full } of campaign('nightmare', 4, { last: 5, watch: true })) expect(full, `year ${year}`).toBe(true);
}, 60_000);
