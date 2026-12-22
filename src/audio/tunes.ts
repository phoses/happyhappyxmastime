/**
 * Five tunes written for this game. Style.md section 11: original melodies only.
 * A melody has one sign per eighth note: a digit is a step of the scale (0 = the key note, 7 = an octave up),
 * "-" lets the note ring on.
 */
export interface Tune {
  /** MIDI number of the key note. */
  key: number;
  scale: readonly number[];
  /** Eighth notes in a minute. */
  speed: number;
  melody: readonly string[];
  /** The step of the scale that each bar's chord is built on. */
  chords: readonly number[];
}

const MAJOR = [0, 2, 4, 5, 7, 9, 11] as const;
const MINOR = [0, 2, 3, 5, 7, 8, 10] as const;

export const TUNES: readonly Tune[] = [
  { // First Snow: walking about with hands in pockets
    key: 67, scale: MAJOR, speed: 184,
    melody: ['2-46--5-', '4-2-1---', '3-57--6-', '5-4-1---', '2-46--8-', '7-6-4---', '5-7-543-', '1-6-4---'],
    chords: [0, 5, 3, 4, 0, 2, 3, 4],
  },
  { // Teddy Bears: a clumsy waltz
    key: 62, scale: MAJOR, speed: 216,
    melody: ['0-24--', '6-4-1-', '2-57--', '5-3---', '4-79--', '7-5-3-', '4-6-8-', '7-----'],
    chords: [0, 4, 5, 3, 0, 3, 4, 0],
  },
  { // All Aboard: a train that is a little late
    key: 64, scale: MINOR, speed: 216,
    melody: ['0-02-4--', '6-42----', '1-13-6--', '4-20----', '5-57-9--', '8-64----', '3-57-5-3', '4-1-6---'],
    chords: [0, 2, 6, 0, 5, 2, 3, 4],
  },
  { // Frozen Lake: long, slow turns on the ice
    key: 65, scale: MAJOR, speed: 176,
    melody: ['4---2-', '3-5---', '2-4-7-', '6-4---', '5---3-', '2-1-0-', '1-3-6-', '4-----'],
    chords: [0, 3, 0, 4, 3, 0, 4, 0],
  },
  { // Clockwork: a toy that winds itself up
    key: 62, scale: MINOR, speed: 206,
    melody: ['0-4-0-4-', '3-2-0---', '2-6-2-6-', '5-4-2---', '7-7-6-4-', '5-5-3---', '4-44-6-8', '7---4---'],
    chords: [0, 3, 2, 0, 2, 3, 4, 0],
  },
];

/** Narrow and restless: the scale of a music box that is running down. */
const DREAD = [0, 1, 3, 5, 6, 8, 10] as const;

/** The same tune as somebody might dream it: lower, slower and in a darker scale. */
export function dreamt(t: Tune, mood: number): Tune {
  if (mood <= 0) return t;
  return { ...t, key: t.key - Math.round(mood * 5), speed: Math.round(t.speed * (1 - mood * 0.16)), scale: mood < 0.55 ? MINOR : DREAD };
}

export type Layer = 'calm' | 'busy' | 'hurry';
export type Instrument = 'glockenspiel' | 'recorder' | 'ukulele' | 'toyPiano' | 'bass' | 'shaker' | 'drum';
export interface Note { by: Instrument; midi: number; length: number; loud: number; late?: number }

export const HURRY_TEMPO = 1.22;
export const stepSeconds = (t: Tune, layer: Layer): number => 60 / (t.speed * (layer === 'hurry' ? HURRY_TEMPO : 1));
export const barLength = (t: Tune): number => t.melody[0].length;
export const midiToHz = (m: number): number => 440 * 2 ** ((m - 69) / 12);

export function pitch(t: Tune, degree: number): number {
  const n = t.scale.length;
  return t.key + 12 * Math.floor(degree / n) + t.scale[((degree % n) + n) % n];
}

/** Everything that begins on one eighth note. The same step always gives the same notes. */
export function notesAt(t: Tune, step: number, layer: Layer): Note[] {
  const per = barLength(t);
  const bars = t.melody.length;
  const at = step % per;
  const bar = Math.floor(step / per) % bars;
  // Four times round, each a little different: bells, recorder, a rest for the ears, both.
  const round = Math.floor(step / (per * bars)) % 4;
  const chord = t.chords[bar];
  const out: Note[] = [];

  const sign = t.melody[bar][at];
  if (sign !== '-' && (round !== 2 || layer === 'hurry')) {
    let length = 1;
    while (at + length < per && t.melody[bar][at + length] === '-') length++;
    const midi = pitch(t, Number(sign));
    if (round !== 1) out.push({ by: 'glockenspiel', midi: midi + 12, length, loud: 0.16 });
    if (round === 1 || round === 3) out.push({ by: 'recorder', midi, length, loud: 0.12 });
  }
  if (round === 2 && at % 4 === 2 && layer !== 'hurry') out.push({ by: 'toyPiano', midi: pitch(t, chord + 4), length: 2, loud: 0.12 });

  const waltz = per === 6;
  const strum = waltz ? at === 2 || at === 4 : layer === 'calm' ? at === 0 || at === 4 : at === 0 || at === 3 || at === 4 || at === 6;
  // Chords stay in one hand's reach instead of climbing with the scale.
  const low = chord > 3 ? chord - 7 : chord;
  if (strum) [0, 2, 4].forEach((d, i) => out.push({ by: 'ukulele', midi: pitch(t, low + d), length: 2, loud: at === 0 ? 0.07 : 0.055, late: i * 0.014 }));
  if (at === 0 || (layer !== 'calm' && !waltz && at === 4)) out.push({ by: 'bass', midi: pitch(t, at === 0 ? low : low + 4) - 12, length: 3, loud: 0.2 });

  if (layer !== 'calm') {
    out.push({ by: 'shaker', midi: 0, length: 1, loud: at % 2 ? 0.05 : 0.028 });
    if (waltz ? at === 0 : at % 4 === 0 || layer === 'hurry' && at % 2 === 0) out.push({ by: 'drum', midi: 0, length: 1, loud: at === 0 ? 0.3 : 0.2 });
  }
  if (layer === 'hurry') out.push({ by: 'toyPiano', midi: pitch(t, low + [0, 2, 4, 2][step % 4]) + 12, length: 1, loud: 0.07 });
  return out;
}
