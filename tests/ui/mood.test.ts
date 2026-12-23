import { expect, it } from 'vitest';
import { UI, itemName } from '../../src/data/strings';
import { yearPlan } from '../../src/data/years';
import { DREAMS, dreamAt, inMood, mix, MOOD_OF, mood, setMood, tint } from '../../src/mood';
import { takenOver } from '../../src/sim/dread';
import { newGame, nodeCenter } from '../../src/sim/state';
import { bld } from '../helpers';

it('Nightmare begins as an ordinary village, and only the dark changes it', () => {
  const s = newGame(yearPlan('nightmare', 1), 'nightmare');
  expect(takenOver(s)).toBe(0);
  s.dark.push({ at: nodeCenter(s, bld(s.buildings[0].id))!, size: 3 });
  expect(takenOver(s)).toBe(0.5);
  s.dark[0].size = 14;
  expect(takenOver(s)).toBe(1);
});

it('things change step by step from the edge of the dark inwards', () => {
  expect([-3, 0, 0.1, 1, 2, 9].map(dreamAt)).toEqual([0, 0, 1, 1, 2, 2]);
  expect(DREAMS.map((d) => MOOD_OF[d])).toEqual([0, 0.5, 1]);
});

it('a drawing can have a mood of its own', () => {
  setMood(0.3);
  expect(inMood(1, mood)).toBe(1);
  expect(() => inMood(1, () => { throw new Error('no'); })).toThrow();
  expect(mood()).toBe(0.3);
  setMood(0);
});

it('colours sink with the mood, and toys change their names', () => {
  expect(tint('#ffffff', 0)).toBe('#ffffff');
  expect(tint('#ffffff', 1)).toBe('#b394c2');
  expect(mix('#000000', '#ffffff', 0.5)).toBe('#808080');
  expect(new Set(DREAMS.map((s) => itemName('teddy', s))).size).toBe(3);
  expect(itemName('teddy')).toBe('teddy bears');
});

it('the postcard tells how many toys came out wrong', () => {
  expect(UI.flown(12, 0)).toBe('12 toys are flying out into the world.');
  expect(UI.flown(12, 1)).toContain('One of them bites.');
  expect(UI.flown(12, 5)).toContain('5 of them bite.');
  expect(UI.flown(12, 12)).toContain('Lock the windows.');
  expect(UI.flown(1, 1)).toContain('It bites.');
});
