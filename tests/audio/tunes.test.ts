import { expect, it } from 'vitest';
import { bellPitch } from '../../src/audio/effects';
import { layerAt } from '../../src/audio/sound';
import { barLength, dreamt, midiToHz, notesAt, TUNES, type Layer } from '../../src/audio/tunes';
import { LEVELS } from '../../src/data/levels';
import { LEVEL_TICKS } from '../../src/data/tuning';

const LAYERS: Layer[] = ['calm', 'busy', 'hurry'];

it('no tune is heard in more than two levels, and all are written correctly', () => {
  expect(TUNES.length * 2).toBeGreaterThanOrEqual(LEVELS.length);
  for (const t of TUNES) {
    expect(t.chords.length).toBe(t.melody.length);
    for (const bar of t.melody) {
      expect(bar.length).toBe(barLength(t));
      expect(bar).toMatch(/^\d[\d-]*$/);
    }
  }
});

it('all notes can be heard in every mood, and later layers are fuller', () => {
  for (const t of TUNES.flatMap((x) => [0, 0.3, 0.6, 1].map((m) => dreamt(x, m)))) {
    const steps = barLength(t) * t.melody.length * 4;
    const amount = LAYERS.map((layer) => {
      let n = 0;
      for (let s = 0; s < steps; s++) {
        for (const note of notesAt(t, s, layer)) {
          n++;
          if (note.midi) expect(midiToHz(note.midi)).toSatisfy((f: number) => f > 60 && f < 4500);
        }
      }
      return n;
    });
    expect(amount[1]).toBeGreaterThan(amount[0]);
    expect(amount[2]).toBeGreaterThan(amount[1]);
  }
});

it('the last 30 seconds sound hurried', () => {
  expect(layerAt(0)).toBe('calm');
  expect(layerAt(LEVEL_TICKS / 2)).toBe('busy');
  expect(layerAt(LEVEL_TICKS - 601)).toBe('busy');
  expect(layerAt(LEVEL_TICKS - 600)).toBe('hurry');
});

it('the bell rises with each toy', () => {
  for (let n = 1; n < 15; n++) expect(bellPitch(n + 1)).toBeGreaterThan(bellPitch(n));
  expect(bellPitch(16)).toBe(bellPitch(1));
});
