import { expect } from 'vitest';
import { LEVELS, type LevelDef } from '../src/data/levels';
import { execute, type Command, type Outcome } from '../src/sim/commands';
import { newGame, type GameState, type NodeRef } from '../src/sim/state';
import { step } from '../src/sim/step';

export const level1 = (): GameState => newGame(LEVELS[0]);

/** A small level with every building and toy, for rules that level 1 does not cover. */
export const TEST_LEVEL: LevelDef = {
  id: 8, name: 'Test', elves: 6, minimums: { top: 1 }, total: 1, toys: ['top', 'teddy', 'train', 'musicbox', 'robot', 'spider', 'doll', 'jack', 'heart'], buildings: LEVELS[7].buildings, seed: 5,
  map: [
    '................',
    '.WW..........BB.',
    '.WW..........BB.',
    '................',
    '................',
    '................',
    '................',
    '................',
    '.SS.........OO..',
    '..............G.',
    '................',
    '...H....X.......',
    '................',
    '......@.........',
    '................',
    '................',
  ],
};

export function run(s: GameState, seconds: number, each?: (s: GameState) => void): void {
  for (let i = 0; i < seconds * 20 && !s.result; i++) {
    step(s);
    each?.(s);
  }
}

export function must(s: GameState, c: Command): number {
  const r: Outcome = execute(s, c);
  expect(r, JSON.stringify(c)).toMatchObject({ ok: true });
  return r.ok ? r.id ?? 0 : 0;
}

export const src = (s: GameState, item: string): NodeRef => ({ kind: 'source', id: s.sources.find((x) => x.item === item)!.id });

export { bld, checkBooks, finished, kind } from './books';
