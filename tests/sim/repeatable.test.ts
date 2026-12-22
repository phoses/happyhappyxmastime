import { expect, it } from 'vitest';
import { step } from '../../src/sim/step';
import { chaos } from '../chaos';

it('gives the same result for the same seed and commands', () => {
  expect(chaos(9, false)).toEqual(chaos(9, false));
});

it('continues identically from a copied state', () => {
  const a = chaos(3, false);
  delete a.result;
  a.tick = 0;
  const b = structuredClone(a);
  for (let i = 0; i < 1000; i++) { step(a); step(b); }
  expect(b).toEqual(a);
});
