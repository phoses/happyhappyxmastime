import { LEVEL_TICKS, TICKS_PER_SECOND, WARNING_SECONDS } from '../data/tuning';
import type { Game } from '../game';
import { mood } from '../mood';
import { factoryState } from '../sim/factories';
import { calendarDay } from '../sim/result';
import { bellPitch, chatter, FACTORY_BEATS, FACTORY_SOUND, KEY_SOUND, type FactoryId, type KeySound, type Mood } from './effects';
import { bass, drum, glockenspiel, makeDesk, recorder, shaker, toyPiano, ukulele, type Desk } from './instruments';
import { barLength, midiToHz, dreamt, notesAt, stepSeconds, TUNES, type Layer, type Note, type Tune } from './tunes';

/** Notes are handed to the browser this early, so that a slow frame does not make the music stumble. */
const AHEAD = 0.35;
const MAX_EFFECTS = 8;
const STOPPED_AFTER = 3;
const MUSIC_LEVEL = 1;
const EFFECTS_LEVEL = 1.3;

export function playNote(d: Desk, t: number, n: Note, seconds: number): void {
  // In a bad dream nothing is quite in tune.
  const f = midiToHz(n.midi + (Math.random() - 0.5) * 0.5 * mood());
  // Children do not play exactly on the beat.
  const at = t + (n.late ?? 0) + Math.random() * 0.012;
  if (n.by === 'recorder') recorder(d, at, f, n.loud, n.length * seconds);
  else if (n.by === 'shaker') shaker(d, at, n.loud);
  else if (n.by === 'drum') drum(d, at, n.loud);
  else ({ glockenspiel, ukulele, toyPiano, bass })[n.by](d, at, f, n.loud);
}

/** Which layer of the music fits this moment of a level. */
export function layerAt(tick: number): Layer {
  if (tick >= LEVEL_TICKS - WARNING_SECONDS * TICKS_PER_SECOND) return 'hurry';
  return tick >= LEVEL_TICKS / 4 ? 'busy' : 'calm';
}

export class Sound {
  muted = false;
  private ctx?: AudioContext;
  private music!: { desk: Desk; gain: GainNode };
  private effects!: { desk: Desk; gain: GainNode };
  private volume = { music: 1, effects: 1 };
  private tune: Tune = TUNES[0];
  private dream: Tune = TUNES[0];
  private dreamMood = 0;
  private step = 0;
  private next = 0;
  private busyUntil: number[] = [];
  private day = 0;
  private warned = false;
  private quietUntil = 0;
  private factories = new Map<number, { worked: boolean; since: number }>();

  constructor(private game: Game) {}

  /** Browsers only allow sound after the player has done something. */
  wake(): void {
    if (this.ctx) {
      if (this.ctx.state === 'suspended' && !document.hidden) void this.ctx.resume();
      return;
    }
    if (typeof AudioContext === 'undefined') return;
    const ctx = new AudioContext();
    const guard = ctx.createDynamicsCompressor(); // keeps a busy yard from crackling
    guard.connect(ctx.destination);
    const channel = (): { desk: Desk; gain: GainNode } => {
      const gain = ctx.createGain();
      gain.gain.value = 0;
      gain.connect(guard);
      return { desk: makeDesk(ctx, gain), gain };
    };
    this.ctx = ctx;
    this.music = channel();
    this.effects = channel();
    this.next = ctx.currentTime + 0.1;
  }

  sleep(): void {
    void this.ctx?.suspend();
  }

  setVolume(music: number, effects: number): void {
    this.volume = { music, effects };
  }

  /** A new round begins: forget what was heard in the last one. */
  reset(): void {
    this.factories.clear();
    this.day = 0;
    this.warned = false;
    this.quietUntil = 0;
    this.step = 0;
  }

  play(what: KeySound): void {
    this.effect(0.4, (d, t) => KEY_SOUND[what](d, t));
  }
  say(mood: Mood, look = 0): void {
    this.effect(0.4, (d, t) => chatter(d, t, mood, look));
  }
  toy(total: number): void {
    this.effect(0.5, (d, t) => glockenspiel(d, t, midiToHz(bellPitch(total) + 12), 0.2));
  }

  private effect(seconds: number, make: (d: Desk, t: number) => void, at?: number): void {
    if (this.ctx?.state !== 'running' || this.muted || this.volume.effects === 0) return;
    const now = this.ctx.currentTime;
    this.busyUntil = this.busyUntil.filter((t) => t > now);
    if (this.busyUntil.length >= MAX_EFFECTS) return;
    const t = at ?? now;
    this.busyUntil.push(t + seconds);
    make(this.effects.desk, t);
  }

  /** Called every frame. */
  update(): void {
    const { ctx, game } = this;
    if (ctx?.state !== 'running') return;
    const now = ctx.currentTime;
    const { mode, state: s } = game;
    const on = this.muted ? 0 : 1;
    const hush = mode === 'paused' ? 0.35 : mode === 'letter' ? 0.6 : 1;
    this.music.gain.gain.setTargetAtTime(this.volume.music ** 2 * MUSIC_LEVEL * hush * on, now, 0.08);
    this.effects.gain.gain.setTargetAtTime(this.volume.effects ** 2 * EFFECTS_LEVEL * on, now, 0.03);

    const tune = mode === 'title' || mode === 'map' ? TUNES[0] : TUNES[game.levelIndex % TUNES.length];
    if (tune !== this.tune || this.dreamMood !== mood()) {
      this.tune = tune;
      this.dreamMood = mood();
      this.dream = dreamt(tune, mood());
      this.step = 0;
    }
    const heard = this.dream;
    const layer: Layer = mode === 'play' || mode === 'paused' ? layerAt(s.tick) : mode === 'over' && s.result!.won ? 'busy' : 'calm';
    // After a lost level the same tune is played slowly.
    const seconds = stepSeconds(heard, layer) * (mode === 'over' && !s.result!.won ? 1.5 : 1);
    if (this.next < now) this.next = now + 0.05; // the page was asleep: do not catch up
    while (this.next < now + AHEAD) {
      if (this.volume.music > 0 && !this.muted) for (const n of notesAt(heard, this.step, layer)) playNote(this.music.desk, this.next, n, seconds);
      // A heart, not necessarily yours.
      if (mood() >= 0.4 && this.volume.music > 0 && !this.muted && this.step % barLength(tune) < 2) drum(this.music.desk, this.next, 0.25 + mood() * 0.2);
      if (mode === 'play') this.factoryRhythm(this.step % barLength(tune), this.next);
      this.next += seconds;
      this.step++;
    }
    if (mode === 'play') this.listen(s.tick / TICKS_PER_SECOND);
  }

  private factoryRhythm(beat: number, t: number): void {
    const working = new Map<FactoryId, number>();
    for (const b of this.game.state.buildings) {
      if (factoryState(b) === 'working') working.set(b.kind as FactoryId, (working.get(b.kind as FactoryId) ?? 0) + 1);
    }
    for (const [kind, n] of working) {
      if (FACTORY_BEATS[kind].includes(beat)) this.effect(0.2, (d, at) => FACTORY_SOUND[kind](d, at, Math.min(1.6, 0.8 + n * 0.2)), t);
    }
  }

  /** Things that nobody announces: days going by, a factory falling silent, time running out. */
  private listen(second: number): void {
    const s = this.game.state;
    const day = calendarDay(s.tick);
    if (day !== this.day && this.day) this.play('day');
    this.day = day;
    if (!this.warned && layerAt(s.tick) === 'hurry') {
      this.warned = true;
      this.play('warning');
    }
    for (const b of s.buildings) {
      const state = factoryState(b);
      if (state === 'none' || state === 'building') continue;
      const f = this.factories.get(b.id) ?? { worked: false, since: second };
      this.factories.set(b.id, f);
      if (state === 'working') {
        f.worked = true;
        f.since = second;
      } else if (f.worked && second - f.since > STOPPED_AFTER) {
        f.worked = false;
        if (second >= this.quietUntil) {
          this.quietUntil = second + 5;
          this.say('puzzled', b.id);
        }
      }
    }
    if (this.warned && second % 7 < 0.05 && second >= this.quietUntil) {
      this.quietUntil = second + 1;
      this.say('hurried', Math.floor(second));
    }
  }
}
