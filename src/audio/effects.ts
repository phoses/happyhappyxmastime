import type { BuildingId } from '../data/buildings';
import { glockenspiel, hiss, tone, toyPiano, type Desk } from './instruments';
import { midiToHz } from './tunes';

export type FactoryId = Exclude<BuildingId, 'cabin' | 'storehouse' | 'sleigh'>;

/** Repeated sounds vary by 5 %, so that they never sound like a machine gun. */
const vary = (f: number): number => f * (0.95 + Math.random() * 0.1);

/** The eighth notes of a bar on which each kind of factory is heard. Together they make a rhythm. */
export const FACTORY_BEATS: Record<FactoryId, number[]> = {
  sawmill: [0, 4], paintkitchen: [2, 3], workshop: [4, 5], spinnery: [3, 7], stove: [0], cogworks: [1, 5], kettle: [6, 7],
};

export const FACTORY_SOUND: Record<FactoryId, (d: Desk, t: number, v: number) => void> = {
  sawmill(d, t, v) {
    hiss(d, t, vary(900), v * 0.6, { attack: 0.05, decay: 0.12, q: 2.5, to: 1700 });
    hiss(d, t + 0.17, vary(1600), v * 0.45, { attack: 0.04, decay: 0.1, q: 2.5, to: 850 });
  },
  paintkitchen(d, t, v) {
    for (let i = 0; i < 2; i++) tone(d, t + i * 0.08 + Math.random() * 0.03, vary(280 + i * 90), v * 0.13, { decay: 0.08, to: 760 });
  },
  workshop(d, t, v) {
    tone(d, t, vary(620), v * 0.26, { wave: 'triangle', decay: 0.05, to: 420 });
    hiss(d, t, 1500, v * 0.08, { decay: 0.03 });
  },
  spinnery: (d, t, v) => tone(d, t, vary(190), v * 0.12, { wave: 'triangle', attack: 0.09, hold: 0.05, decay: 0.18, shake: 0.05, to: 240 }),
  stove(d, t, v) {
    hiss(d, t, vary(260), v * 0.9, { attack: 0.12, decay: 0.35, q: 1.2 });
    hiss(d, t + 0.2 + Math.random() * 0.1, 3200, v * 0.05, { decay: 0.015 });
  },
  kettle(d, t, v) {
    tone(d, t, vary(130), v * 0.2, { decay: 0.16, to: 310 });
    hiss(d, t + 0.06, vary(620), v * 0.14, { attack: 0.05, decay: 0.2, q: 4, to: 300 });
  },
  cogworks(d, t, v) {
    const f = vary(1650);
    tone(d, t, f, v * 0.15, { decay: 0.09 });
    tone(d, t + 0.05, f * 1.51, v * 0.1, { decay: 0.12 });
  },
};

export type Mood = 'happy' | 'puzzled' | 'hurried';
const VOWELS = [[750, 1300], [420, 2100], [480, 900], [320, 2400]];

/** Elves talk in short nonsense syllables. */
export function chatter(d: Desk, t: number, mood: Mood, look = 0): void {
  const base = vary(400 + (look % 4) * 45);
  const steps = { happy: [1, 1.12, 1.34], puzzled: [1.1, 0.86], hurried: [1.3, 1.36, 1.28, 1.42] }[mood];
  const gap = { happy: 0.12, puzzled: 0.2, hurried: 0.085 }[mood];
  steps.forEach((s, i) => {
    const at = t + i * gap;
    const osc = d.ctx.createOscillator();
    const env = d.ctx.createGain();
    const end = at + gap * 0.92;
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(base * s, at);
    // A question goes up at the end.
    osc.frequency.linearRampToValueAtTime(base * s * (mood === 'puzzled' && i === steps.length - 1 ? 1.4 : 1.05), end);
    env.gain.setValueAtTime(0, at);
    env.gain.linearRampToValueAtTime(0.38, at + 0.02);
    env.gain.linearRampToValueAtTime(0, end);
    for (const f of VOWELS[Math.floor(Math.random() * VOWELS.length)]) {
      const mouth = d.ctx.createBiquadFilter();
      mouth.type = 'bandpass';
      mouth.frequency.value = f;
      mouth.Q.value = 6;
      osc.connect(mouth).connect(env);
    }
    env.connect(d.out);
    osc.start(at);
    osc.stop(end + 0.02);
  });
}

const FIVE = [0, 2, 4, 7, 9];
/** The bell rises with every toy, and starts again from the bottom after three octaves. */
export const bellPitch = (toys: number): number => {
  const n = Math.max(0, toys - 1) % 15;
  return 67 + 12 * Math.floor(n / 5) + FIVE[n % 5];
};

const chime = (d: Desk, t: number, notes: number[], gap: number, v: number): void =>
  notes.forEach((m, i) => glockenspiel(d, t + i * gap, midiToHz(m), v));

export const KEY_SOUND = {
  tied(d: Desk, t: number) {
    hiss(d, t, 1800, 0.12, { attack: 0.03, decay: 0.09, q: 2, to: 4200 });
    toyPiano(d, t + 0.09, midiToHz(79), 0.14);
  },
  placed: (d: Desk, t: number) => tone(d, t, vary(210), 0.3, { wave: 'triangle', decay: 0.12, to: 120 }),
  tap: (d: Desk, t: number) => tone(d, t, vary(900), 0.09, { wave: 'triangle', decay: 0.04 }),
  removed: (d: Desk, t: number) => tone(d, t, 420, 0.16, { wave: 'triangle', decay: 0.18, to: 170 }),
  refused(d: Desk, t: number) {
    tone(d, t, 190, 0.2, { wave: 'triangle', decay: 0.09 });
    tone(d, t + 0.11, 160, 0.2, { wave: 'triangle', decay: 0.13 });
  },
  built: (d: Desk, t: number) => chime(d, t, [72, 76, 79, 84], 0.08, 0.13),
  day: (d: Desk, t: number) => tone(d, t, 1050, 0.05, { wave: 'triangle', decay: 0.05, to: 800 }),
  warning: (d: Desk, t: number) => chime(d, t, [84, 79, 84, 79, 84, 79], 0.13, 0.2),
  won: (d: Desk, t: number) => chime(d, t, [67, 71, 74, 79, 83, 86, 91], 0.1, 0.17),
  wind(d: Desk, t: number) {
    for (let i = 0; i < 6; i++) hiss(d, t + i * 3.1, vary(420), 0.5, { attack: 1.4, decay: 2.6, q: 1.6, to: 760 });
  },
  whisper(d: Desk, t: number) {
    hiss(d, t, 900, 0.3, { attack: 0.5, decay: 0.9, q: 5, to: 2600 });
    tone(d, t + 0.2, 233, 0.12, { wave: 'triangle', attack: 0.3, decay: 1.2, to: 164, shake: 0.03 });
    tone(d, t + 0.2, 247, 0.1, { wave: 'triangle', attack: 0.3, decay: 1.2, to: 174, shake: 0.03 });
  },
  sits(d: Desk, t: number) {
    tone(d, t, 92, 0.4, { wave: 'triangle', decay: 0.7, to: 55 });
    hiss(d, t, 300, 0.3, { attack: 0.02, decay: 0.5, q: 1.5, to: 120 });
  },
  fled(d: Desk, t: number) {
    hiss(d, t, 500, 0.3, { attack: 0.03, decay: 0.4, q: 3, to: 4200 });
    chime(d, t + 0.1, [74, 81, 86], 0.07, 0.15);
  },
  letter: (d: Desk, t: number) => chime(d, t, [76, 83, 81, 88], 0.14, 0.18),
  lost(d: Desk, t: number) {
    [67, 66, 64, 59].forEach((m, i) => toyPiano(d, t + i * 0.32, midiToHz(m), 0.17));
  },
} satisfies Record<string, (d: Desk, t: number) => void>;
export type KeySound = keyof typeof KEY_SOUND;
