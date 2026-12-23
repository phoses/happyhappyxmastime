/** A small box of classroom instruments. Everything is made from simple waves; only the songs are files. */
export interface Desk {
  ctx: BaseAudioContext;
  out: AudioNode;
  noise: AudioBuffer;
}

export const midiToHz = (m: number): number => 440 * 2 ** ((m - 69) / 12);

export function makeDesk(ctx: BaseAudioContext, out: AudioNode): Desk {
  const noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return { ctx, out, noise };
}

interface Tone { wave?: OscillatorType; attack?: number; hold?: number; decay: number; to?: number; shake?: number }

/** One note: pitch f, loudness v, starting at t. */
export function tone(d: Desk, t: number, f: number, v: number, { wave = 'sine', attack = 0.004, hold = 0, decay, to, shake }: Tone): void {
  const osc = d.ctx.createOscillator();
  const gain = d.ctx.createGain();
  const end = t + attack + hold + decay;
  osc.type = wave;
  osc.frequency.setValueAtTime(f, t);
  if (to) osc.frequency.exponentialRampToValueAtTime(to, end);
  gain.gain.setValueAtTime(0, t);
  gain.gain.linearRampToValueAtTime(v, t + attack);
  gain.gain.setValueAtTime(v, t + attack + hold);
  gain.gain.exponentialRampToValueAtTime(Math.max(1e-5, v * 0.002), end);
  if (shake) {
    const lfo = d.ctx.createOscillator();
    const depth = d.ctx.createGain();
    lfo.frequency.value = 5.2;
    depth.gain.value = f * shake;
    lfo.connect(depth).connect(osc.frequency);
    lfo.start(t);
    lfo.stop(end);
  }
  osc.connect(gain).connect(d.out);
  osc.start(t);
  osc.stop(end + 0.02);
}

export function hiss(d: Desk, t: number, f: number, v: number, { decay, attack = 0.003, q = 1, to }: { decay: number; attack?: number; q?: number; to?: number }): void {
  const src = d.ctx.createBufferSource();
  const filter = d.ctx.createBiquadFilter();
  const gain = d.ctx.createGain();
  const end = t + attack + decay;
  src.buffer = d.noise;
  src.loop = true;
  filter.type = 'bandpass';
  filter.Q.value = q;
  filter.frequency.setValueAtTime(f, t);
  if (to) filter.frequency.exponentialRampToValueAtTime(to, end);
  gain.gain.setValueAtTime(0, t);
  gain.gain.linearRampToValueAtTime(v, t + attack);
  gain.gain.exponentialRampToValueAtTime(Math.max(1e-5, v * 0.002), end);
  src.connect(filter).connect(gain).connect(d.out);
  src.start(t, Math.random() * 0.9);
  src.stop(end + 0.02);
}

export const glockenspiel = (d: Desk, t: number, f: number, v: number): void => {
  tone(d, t, f, v, { decay: 0.9 });
  tone(d, t, f * 2.76, v * 0.28, { decay: 0.22 });
};
export const toyPiano = (d: Desk, t: number, f: number, v: number): void => {
  tone(d, t, f, v, { wave: 'triangle', decay: 0.4 });
  tone(d, t, f * 4.1, v * 0.18, { decay: 0.09 });
};
export const drum = (d: Desk, t: number, v: number): void => tone(d, t, 150, v, { decay: 0.16, to: 62 });
