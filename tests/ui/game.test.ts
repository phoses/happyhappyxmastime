import { expect, it } from 'vitest';
import { EVE_TICK, YEAR_TICKS } from '../../src/data/tuning';
import { Game } from '../../src/game';
import { seasonOf } from '../../src/sim/calendar';
import { ofKind } from '../../src/sim/state';
import { practice } from '../helpers';

const FRAME = 1 / 60;

it('skipping runs to 24.12 in about five seconds, and then the usual pace returns', () => {
  const [game, same] = [new Game(), new Game()];
  game.mode = same.mode = 'play';
  game.skip();
  let frames = 0;
  while (game.skipping) {
    game.advance(FRAME);
    frames++;
  }
  expect(game.state.tick).toBe(EVE_TICK);
  expect(frames * FRAME).toBeLessThan(6);
  // Nothing was left out on the way.
  while (same.state.tick < EVE_TICK) same.tick();
  expect(game.state).toEqual(same.state);
  for (let i = 0; i < 60; i++) game.advance(FRAME);
  expect(game.state.tick).toBeLessThanOrEqual(EVE_TICK + 20);
  // Santa is away: there is nothing to skip to.
  game.skip();
  expect(game.skipping).toBe(false);
});

it('skipping can be stopped on the way', () => {
  const game = new Game();
  game.mode = 'play';
  game.skip();
  game.advance(FRAME);
  game.skip();
  const { tick } = game.state;
  game.advance(FRAME);
  expect(game.state.tick - tick).toBeLessThanOrEqual(1);
});

it('a list that is not full on 24.12 is game over', () => {
  const game = new Game();
  game.mode = 'play';
  while (game.state.tick < EVE_TICK - 1) game.tick();
  expect(game.mode).toBe('play');
  game.advance(1);
  expect(game.mode).toBe('over');
  expect(game.lost).toMatchObject({ full: false, toys: 0 });
  game.advance(1);
  expect(game.state.tick).toBe(EVE_TICK);
  game.open(new Game().state);
  expect(game.lost).toBeUndefined();
});

it('with full lists the real game never ends', () => {
  const game = new Game();
  game.mode = 'play';
  for (let i = 0; i < YEAR_TICKS * 3; i++) {
    if (seasonOf(game.state) === EVE_TICK - 1) ofKind(game.state, 'sleigh')!.input = { ...game.state.goal.minimums, top: game.state.goal.total };
    game.tick();
  }
  expect(game.mode).toBe('play');
  expect(game.state.past).toHaveLength(3);
});

it('the practice ends when its list is full, and cannot be skipped', () => {
  const game = new Game();
  game.open(practice());
  game.mode = 'play';
  game.skip();
  expect(game.skipping).toBe(false);
  ofKind(game.state, 'sleigh')!.input.top = 10;
  game.tick();
  expect(game.mode).toBe('done');
});
