import { expect, it } from 'vitest';
import { bellPitch } from '../../src/audio/effects';

it('the bell rises with each toy', () => {
  for (let n = 1; n < 15; n++) expect(bellPitch(n + 1)).toBeGreaterThan(bellPitch(n));
  expect(bellPitch(16)).toBe(bellPitch(1));
});
