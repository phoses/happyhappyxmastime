import { ROADS, type LevelDef, type Road } from './data/levels';
import { DT } from './data/tuning';
import { SANTA_ID } from './render/scene';
import { execute, type Command, type Outcome } from './sim/commands';
import { newGame, type GameEvent, type GameState, type Vec } from './sim/state';
import { step } from './sim/step';

const MAX_STEPS_PER_FRAME = 5;

/** Ties real time to the simulation and remembers what the drawing needs. */
export class Game {
  state: GameState;
  mode: 'title' | 'map' | 'choice' | 'letter' | 'play' | 'paused' | 'over' = 'title';
  before = new Map<number, Vec>();
  alpha = 0;
  onEvent: (e: GameEvent) => void = () => {};
  onCommand: (c: Command, r: Outcome) => void = () => {};
  private debt = 0;

  constructor(public levelIndex = 0, public road: Road = 'christmas') {
    this.state = newGame(this.level);
  }

  get level(): LevelDef {
    return ROADS[this.road][this.levelIndex];
  }

  open(levelIndex: number, road: Road): void {
    this.levelIndex = levelIndex;
    this.road = road;
    this.restart();
  }

  restart(): void {
    this.state = newGame(this.level);
    this.before.clear();
    this.debt = 0;
    this.mode = 'letter';
  }

  command(c: Command): Outcome {
    const r = execute(this.state, c);
    this.onCommand(c, r);
    return r;
  }

  advance(seconds: number): void {
    if (this.mode !== 'play') return;
    this.debt = Math.min(this.debt + seconds, DT * MAX_STEPS_PER_FRAME);
    while (this.debt >= DT && this.mode === 'play') {
      this.debt -= DT;
      this.tick();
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
    if (s.result) this.mode = 'over';
    for (const e of s.events) this.onEvent(e);
  }
}
