import { DT } from './data/tuning';
import { yearPlan } from './data/years';
import { SANTA_ID } from './render/scene';
import { santaAway } from './sim/calendar';
import { execute, type Command, type Outcome } from './sim/commands';
import { newGame, type GameEvent, type GameState, type Result, type Vec } from './sim/state';
import { step } from './sim/step';

const MAX_STEPS_PER_FRAME = 5;
/** Skipping lets the year run this many times faster. Nothing is left out: the elves do all of their work. */
const SKIP_SPEED = 60;
const MAX_SKIPPED_PER_FRAME = 60;

/** Ties real time to the simulation and remembers what the drawing needs. */
export class Game {
  state: GameState = newGame(yearPlan('christmas', 1), 'christmas');
  mode: 'title' | 'choice' | 'letter' | 'play' | 'paused' | 'done' | 'over' = 'title';
  /** How the list stood when Santa had to leave without a full one. */
  lost?: Result;
  /** On the way to 24.12 at full speed. */
  skipping = false;
  before = new Map<number, Vec>();
  alpha = 0;
  onEvent: (e: GameEvent) => void = () => {};
  onCommand: (c: Command, r: Outcome) => void = () => {};
  private debt = 0;

  open(state: GameState): void {
    this.state = state;
    delete this.lost;
    this.skipping = false;
    this.before.clear();
    this.debt = 0;
  }

  get tutorial(): boolean {
    return !this.state.road;
  }

  /** Off to Christmas Eve, or back to the usual pace. */
  skip(): void {
    if (this.mode === 'play' && !this.tutorial) this.skipping = !this.skipping && !santaAway(this.state);
  }

  command(c: Command): Outcome {
    const r = execute(this.state, c);
    this.onCommand(c, r);
    return r;
  }

  advance(seconds: number): void {
    if (this.mode !== 'play') return;
    const [speed, most] = this.skipping ? [SKIP_SPEED, MAX_SKIPPED_PER_FRAME] : [1, MAX_STEPS_PER_FRAME];
    this.debt = Math.min(this.debt + seconds * speed, DT * most);
    while (this.debt >= DT && this.mode === 'play') {
      this.debt -= DT;
      this.tick();
      // Santa's flight is worth seeing, so it is never skipped.
      if (this.skipping && santaAway(this.state)) {
        this.skipping = false;
        this.debt = 0;
      }
    }
    this.alpha = this.debt / DT;
  }

  tick(): void {
    const s = this.state;
    this.before.clear();
    this.before.set(SANTA_ID, { ...s.santa.pos });
    for (const m of s.mares) this.before.set(m.id, { ...m.pos });
    for (const e of s.elves) this.before.set(e.id, { ...e.pos });
    step(s);
    // The practice is over as soon as its list is full. The real game goes on for as long as every list is.
    if (this.tutorial && s.filled !== undefined) this.mode = 'done';
    const eve = s.events.find((e) => e.type === 'christmas');
    if (!this.tutorial && eve && !eve.result.full) {
      this.mode = 'over';
      this.lost = eve.result;
    }
    for (const e of s.events) this.onEvent(e);
  }
}
