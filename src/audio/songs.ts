import happy from '../../music/happyhappyxmas.mp3';
import nightmare from '../../music/nightmare.mp3';
import versus from '../../music/xmax_vs_nightmager.mp3';

/** Christmas, Christmas against the nightmare, and the nightmare. */
export type SongId = 'happy' | 'versus' | 'nightmare';
export interface Song {
  file: string;
  /** Eighth notes in a minute, measured from the recording. */
  speed: number;
  /** When the first of them falls, in seconds. */
  first: number;
}

export const SONGS: Record<SongId, Song> = {
  happy: { file: happy, speed: 243.93, first: 0.052 },
  versus: { file: versus, speed: 240, first: 0.105 },
  nightmare: { file: nightmare, speed: 180, first: 0.097 },
};

/** The last 30 s before 24.12 are played this much faster, at the same pitch. */
export const HURRY = 1.12;

/** A song begins when this much of the village is dark, and gives way again when less than the second number is. */
const VERSUS = [0.08, 0.03];
const NIGHTMARE = [0.55, 0.4];

/** Which song fits the mood. The one that is playing holds on for a while, so that songs do not flicker. */
export function songFor(mood: number, playing: SongId): SongId {
  if (mood >= NIGHTMARE[playing === 'nightmare' ? 1 : 0]) return 'nightmare';
  return mood >= VERSUS[playing === 'happy' ? 0 : 1] ? 'versus' : 'happy';
}

/** The eighth note nearest to a place in the song: its number, and how many seconds of the song away it is. */
export function nearestBeat(song: Song, at: number): { step: number; away: number } {
  const length = 60 / song.speed;
  const step = Math.max(0, Math.round((at - song.first) / length));
  return { step, away: song.first + step * length - at };
}
