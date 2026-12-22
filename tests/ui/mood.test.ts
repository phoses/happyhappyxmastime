import { expect, it } from 'vitest';
import { LEVELS } from '../../src/data/levels';
import { itemName } from '../../src/data/strings';
import { mix, moodOf, tint, toyStage } from '../../src/mood';

it('the first level is friendly, every later one a little darker, and the last one all nightmare', () => {
  const moods = LEVELS.map((l) => moodOf(l.id, 'nightmare'));
  expect(moods[0]).toBe(0);
  expect(moods.at(-1)).toBe(1);
  for (let i = 1; i < moods.length; i++) expect(moods[i]).toBeGreaterThan(moods[i - 1]);
  expect(moods.map((m) => toyStage(m))).toEqual([0, 1, 1, 1, 1, 2, 2, 2, 2, 2]);
  for (const l of LEVELS) expect(moodOf(l.id, 'christmas')).toBe(0);
});

it('colours sink with the mood, and toys change their names', () => {
  expect(tint('#ffffff', 0)).toBe('#ffffff');
  expect(tint('#ffffff', 1)).toBe('#b394c2');
  expect(mix('#000000', '#ffffff', 0.5)).toBe('#808080');
  expect(new Set(([0, 1, 2] as const).map((s) => itemName('teddy', s))).size).toBe(3);
});
