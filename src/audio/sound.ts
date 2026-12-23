import { EVE_TICK, TICKS_PER_SECOND, WARNING_SECONDS } from '../data/tuning';
import type { Game } from '../game';
import { mood } from '../mood';
import { factoryState } from '../sim/factories';
import { dateAt, seasonOf } from '../sim/calendar';
import { bellPitch, chatter, FACTORY_BEATS, FACTORY_SOUND, KEY_SOUND, type FactoryId, type KeySound, type Mood } from './effects';
import { drum, glockenspiel, makeDesk, midiToHz, type Desk } from './instruments';
import { HURRY, nearestBeat, songFor, SONGS, type SongId } from './songs';

/** Factory sounds are handed to the browser this early, so that a slow frame does not make them stumble. */
const AHEAD = 0.35;
const MAX_EFFECTS = 8;
const STOPPED_AFTER = 3;
/** The songs are recorded much louder than the sounds of the game. */
const SONG_LEVEL = 0.4;
const EFFECTS_LEVEL = 1.3;
/** Eighth notes in a bar. */
const BAR = 8;
/** While the village works, a song is heard for at least this many seconds. */
const STAY = 8;
/** Songs melt into each other: the time constant of the fade, and when the old one can stop. */
const FADE = 0.8;
const FADED = 5;

/** The last 30 s before Christmas Eve. With a full list there is no hurry. */
export const hurried = (season: number, full = false): boolean =>
  !full && season < EVE_TICK && season >= EVE_TICK - WARNING_SECONDS * TICKS_PER_SECOND;

interface Player { el: HTMLAudioElement; gain: GainNode; starting: boolean }

export class Sound {
  muted = false;
  private ctx?: AudioContext;
  private music!: { desk: Desk; gain: GainNode };
  private effects!: { desk: Desk; gain: GainNode };
  private volume = { music: 1, effects: 1 };
  private players = new Map<SongId, Player>();
  private song: SongId = 'happy';
  private songSince = 0;
  private step = 0;
  private next = 0;
  private busyUntil: number[] = [];
  private month = 0;
  private warned = false;
  private quietUntil = 0;
  private factories = new Map<number, { worked: boolean; since: number }>();

  constructor(private game: Game) {}

  /** Browsers only allow sound after the player has done something. */
  wake(): void {
    if (this.ctx) {
      if (this.ctx.state === 'suspended' && !document.hidden) void this.ctx.resume();
      this.getReady();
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
    this.getReady();
  }

  sleep(): void {
    void this.ctx?.suspend();
    for (const p of this.players.values()) p.el.pause();
  }

  /** Some browsers want a click for every single song. The dark ones are only fetched for Nightmare. */
  private getReady(): void {
    for (const id of this.game.state.road === 'nightmare' ? (['happy', 'versus', 'nightmare'] as const) : (['happy'] as const)) {
      if (!this.players.has(id)) this.start(this.player(id));
    }
  }

  private player(id: SongId): Player {
    let p = this.players.get(id);
    if (!p) {
      const el = new Audio(SONGS[id].file);
      const gain = this.ctx!.createGain();
      el.loop = true;
      gain.gain.value = 0;
      this.ctx!.createMediaElementSource(el).connect(gain).connect(this.music.gain);
      this.players.set(id, p = { el, gain, starting: false });
    }
    return p;
  }

  private start(p: Player): void {
    if (p.starting) return;
    p.starting = true;
    // Refused without a click: the next frame tries again.
    p.el.play().catch(() => {}).finally(() => { p.starting = false; });
  }

  /** Plays the song that fits, lets the others fade, and keeps `next` on the beat of what is heard. */
  private sing(now: number, hurry: boolean): number {
    const { mode, tutorial } = this.game;
    const playing = mode === 'play' || mode === 'paused' || mode === 'letter';
    const wanted = playing && !tutorial ? songFor(mood(), this.song) : 'happy';
    if (wanted !== this.song && (mode !== 'play' || now - this.songSince >= STAY)) {
      this.song = wanted;
      this.songSince = now;
    }
    const { el } = this.player(this.song);
    for (const [id, p] of this.players) {
      const heard = id === this.song;
      p.gain.gain.setTargetAtTime(heard ? SONG_LEVEL : 0, now, FADE);
      if (heard && p.el.paused) this.start(p);
      else if (!heard && !p.el.paused && !p.starting && now - this.songSince > FADED) p.el.pause();
    }
    const song = SONGS[this.song];
    const rate = hurry ? HURRY : 1;
    if (el.playbackRate !== rate) el.playbackRate = rate;
    const seconds = 60 / song.speed / rate;
    if (this.next < now) this.next = now + 0.05; // the page was asleep: do not catch up
    // Without a song, for example while it loads, the factories keep a beat of their own.
    if (!el.paused && el.readyState >= 3) {
      const { step, away } = nearestBeat(song, el.currentTime + (this.next - now) * rate);
      this.step = step;
      this.next += away / rate;
      if (this.next < now) {
        this.next += seconds;
        this.step++;
      }
    }
    return seconds;
  }

  setVolume(music: number, effects: number): void {
    this.volume = { music, effects };
  }

  /** Another village: forget what was heard in the last one. */
  reset(): void {
    this.factories.clear();
    this.month = 0;
    this.warned = false;
    this.quietUntil = 0;
    this.songSince = -Infinity;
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
    this.music.gain.gain.setTargetAtTime(this.volume.music ** 2 * hush * on, now, 0.08);
    this.effects.gain.gain.setTargetAtTime(this.volume.effects ** 2 * EFFECTS_LEVEL * on, now, 0.03);

    const seconds = this.sing(now, mode === 'play' && !game.tutorial && !game.skipping && hurried(seasonOf(s), s.filled !== undefined));
    while (this.next < now + AHEAD) {
      const beat = this.step % BAR;
      // A heart, not necessarily yours.
      if (mood() >= 0.4 && this.volume.music > 0 && !this.muted && beat < 2) drum(this.music.desk, this.next, 0.25 + mood() * 0.2);
      if (mode === 'play') this.factoryRhythm(beat, this.next);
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

  /** Things that nobody announces: months going by, a factory falling silent, time running out. */
  private listen(second: number): void {
    const s = this.game.state;
    const { month } = dateAt(seasonOf(s));
    if (month !== this.month && this.month) this.play('month');
    this.month = month;
    const hurry = hurried(seasonOf(s), s.filled !== undefined);
    if (hurry && !this.warned) this.play('warning');
    this.warned = hurry;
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
