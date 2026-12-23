import { expect, it } from 'vitest';
import { hurried } from '../../src/audio/sound';
import { nearestBeat, songFor, SONGS, type SongId } from '../../src/audio/songs';
import { EVE_TICK, YEAR_TICKS } from '../../src/data/tuning';

it('there are three different songs', () => {
  expect(new Set(Object.values(SONGS).map((s) => s.file)).size).toBe(3);
});

it('the songs change as the nightmare spreads and as it heals', () => {
  let playing: SongId = 'happy';
  const heard = [0, 0.05, 0.2, 0.5, 0.6, 0.45, 0.35, 0.05, 0].map((m) => (playing = songFor(m, playing)));
  expect(heard).toEqual(['happy', 'happy', 'versus', 'versus', 'nightmare', 'nightmare', 'versus', 'versus', 'happy']);
  expect(songFor(1, 'happy')).toBe('nightmare');
  expect(songFor(0, 'nightmare')).toBe('happy');
});

it('a mood that trembles does not make the songs flicker', () => {
  for (const edge of [0.03, 0.08, 0.4, 0.55]) {
    for (const start of ['happy', 'versus', 'nightmare'] as const) {
      let playing = songFor(edge, start);
      let changes = 0;
      for (let i = 0; i < 20; i++) {
        const next = songFor(edge + (i % 2 ? 0.01 : -0.01), playing);
        if (next !== playing) changes++;
        playing = next;
      }
      expect(changes).toBeLessThanOrEqual(1);
    }
  }
});

it('factories find the nearest beat of a song', () => {
  for (const song of Object.values(SONGS)) {
    const length = 60 / song.speed;
    for (const at of [0, 0.3, 61.7, 170]) {
      const { step, away } = nearestBeat(song, at);
      expect(at + away).toBeCloseTo(song.first + step * length, 9);
      expect(Math.abs(away)).toBeLessThanOrEqual(length / 2 + 1e-9);
      // One beat later is the next step, so none is left out or played twice.
      expect(nearestBeat(song, at + away + length).step).toBe(step + 1);
    }
  }
});

it('the last 30 seconds before Christmas are hurried, unless the list is full', () => {
  expect([0, YEAR_TICKS / 2, EVE_TICK - 601, EVE_TICK - 600, EVE_TICK - 1, EVE_TICK].map((t) => hurried(t))).toEqual([false, false, false, true, true, false]);
  expect(hurried(EVE_TICK - 600, true)).toBe(false);
});
