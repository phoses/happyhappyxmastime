import { EVE_TICK, TICKS_PER_SECOND, WARNING_SECONDS } from './data/tuning';
import { Sound } from './audio/sound';
import { itemName, UI } from './data/strings';
import { storming } from './sim/hazards';
import { Game } from './game';
import { Controls, ZOOM } from './input/controls';
import { Effects, weather } from './render/effects';
import { drawDeparture } from './render/flight';
import { toScreen } from './render/iso';
import { drawScene, drawWarnings, lerpPos, SANTA_ID, type View } from './render/scene';
import { prepareDarkGround } from './render/ground';
import { warmUp } from './render/sprites';
import { mix, mood, setMood } from './mood';
import { takenOver } from './sim/dread';
import { isToy, type Stock } from './data/items';
import { santaAway, seasonOf, yearOf } from './sim/calendar';
import { newGame, nodeCenter, ofKind, sum, type GameState, type Vec } from './sim/state';
import { TUTORIAL, yearPlan, type Road } from './data/years';
import { clearBox } from './render/fog';
import { keep, leaveVillage, load, store, villageIn, yearAgain } from './save';
import { HintTimer } from './ui/hints';
import { Hud } from './ui/hud';
import { Post } from './ui/post';
import { Screens } from './ui/screens';

const canvas = document.querySelector<HTMLCanvasElement>('#map')!;
const g = canvas.getContext('2d')!;
const game = new Game();
const view: View = {
  camera: { x: 0, y: 0, zoom: 1.1 }, width: 0, height: 0, dpr: 1, time: 0, before: game.before, alpha: 0, hint: [],
  effects: new Effects(), still: false, storm: 0,
};
/** Set while the player looks at the whole map; the number is the zoom to go back to. */
let zoomBefore: number | undefined;
const calm = matchMedia('(prefers-reduced-motion: reduce)');
/** How long fog takes to melt, at New Year and in front of Santa. */
const MELT_SECONDS = 4;
const CLEAR_SECONDS = 0.9;
let meltingSince = Infinity;
let meltSeconds = MELT_SECONDS;
/** What Santa took along on his last flight. */
let load24: { toys: Stock; odd: Stock } = { toys: {}, odd: {} };
/** The village is saved this often while it works. */
const SAVE_EVERY = 10;
let savedAt = 0;
const controls = new Controls(canvas, game, view);

function pause(): void {
  if (game.mode === 'play') {
    controls.clear();
    game.mode = 'paused';
    remember();
  } else if (game.mode === 'paused') game.mode = 'play';
}

let save = load(localStorage);
const sound = new Sound(game);
function applySettings(): void {
  sound.setVolume(save.settings.music, save.settings.effects);
  document.body.classList.toggle('calm', save.settings.calm);
}
applySettings();
for (const e of ['pointerdown', 'pointerup', 'keydown'] as const) addEventListener(e, () => sound.wake());
const hints = new HintTimer();
const root = document.querySelector<HTMLElement>('#ui')!;

let painted = -1;
let warmed: boolean | undefined;

/** Weather, music and panels follow how much of the village the nightmare has taken. */
function feel(seconds = Infinity): void {
  const goal = takenOver(game.state);
  const m = mood() + (goal - mood()) * Math.min(1, seconds * 0.6);
  setMood(Math.abs(goal - m) < 0.01 ? goal : m);
  if (game.mode !== 'choice' && Math.abs(mood() - painted) > 0.02) paper(mood());
}

/** Gets the drawings ready. The dark ones take a while, and only Nightmare needs them. */
function prepare(): void {
  const dark = game.state.road === 'nightmare';
  if (warmed !== dark && !(warmed && !dark)) warmUp(warmed = dark);
  if (dark) prepareDarkGround(game.state);
}

/** The colours of the panels. */
function paper(m: number): void {
  painted = m;
  const style = document.documentElement.style;
  style.setProperty('--paper', mix('#fbf6e9', '#cfc0d2', m));
  style.setProperty('--shadow', mix('#c9dceb', '#54446a', m));
  style.setProperty('--mustard', mix('#edb230', '#d98a4a', m));
  style.setProperty('--santa', mix('#d8412f', '#8e1b2c', m));
  document.body.classList.toggle('night', m >= 0.5);
}

/** Moves into a village, and clears everything that belonged to the last one. */
function moveIn(s: GameState): void {
  game.open(s);
  feel();
  prepare();
  post.clear();
  load24 = { toys: {}, odd: {} };
  controls.clear();
  controls.pan = { x: 0, y: 0 };
  baseBefore = undefined;
  hints.reset();
  view.effects.reset();
  sound.reset();
  view.storm = 0;
  delete view.melting;
  meltingSince = Infinity;
  zoomBefore = undefined;
  view.camera.zoom = startZoom();
  look();
}

const hud = new Hud(root, game, {
  build: (kind) => controls.startBuilding(kind),
  pause,
  elves: (ribbon, delta) => controls.changeElves(ribbon, delta),
  remove: () => controls.removeSelected(),
  blueprint: (building, toy) => { game.command({ do: 'blueprint', building, toy }); },
  choose: (item) => controls.choose(item),
  cancel: () => controls.clear(),
  wholeMap: () => controls.onWholeMap(),
  letter: () => post.toggle(),
  skip: () => game.skip(),
});
const post = new Post(root, game);
/** Saves the village where it stands. */
function remember(): void {
  savedAt = view.time;
  const changed = keep(save, game.state);
  if (changed === save) return;
  save = changed;
  store(localStorage, save);
}

const emptySnow = (road: Road): GameState => newGame(yearPlan(road, 1), road);

/** On to the village of this difficulty. A new one begins with the letter, an old one goes on where it was. */
function openRoad(road: Road): void {
  const s = villageIn(save, road) ?? emptySnow(road);
  moveIn(s);
  game.mode = s.tick ? 'play' : 'letter';
}

function openTutorial(): void {
  moveIn(newGame(TUTORIAL));
  game.mode = 'letter';
}

/** The next visit to this difficulty begins on empty snow. */
function forget(road: Road): void {
  save = leaveVillage(save, road);
  store(localStorage, save);
}

function choose(): void {
  // A nightmare must not colour the card of the other road.
  paper(0);
  game.mode = 'choice';
}

const screens = new Screens(root, game, () => save, {
  play: () => {
    if (save.road && save.villages[save.road]) openRoad(save.road);
    else choose();
  },
  choose,
  openRoad,
  openTutorial,
  start: () => {
    game.mode = 'play';
    remember();
  },
  resume: () => { game.mode = 'play'; },
  again: () => {
    // The save went back to New Year when the year was lost.
    openRoad(game.state.road!);
    if (game.mode === 'play') post.read();
  },
  restart: () => {
    const { road } = game.state;
    if (!road) return openTutorial();
    forget(road);
    openRoad(road);
  },
  menu: () => {
    controls.clear();
    if (game.mode === 'paused') remember();
    // Behind the title is the player's own village, not the practice place or a lost Christmas.
    if (!game.state.road || game.mode === 'over') moveIn((save.road && villageIn(save, save.road)) ?? emptySnow('christmas'));
    game.mode = 'title';
  },
  newVillage: (road) => {
    forget(road);
    if (game.state.road === road) moveIn(emptySnow(road));
    game.mode = 'choice';
  },
  change: (s) => {
    save = { ...save, settings: { ...save.settings, ...s } };
    store(localStorage, save);
    applySettings();
    if (s.effects !== undefined) sound.play('tap');
  },
});
game.onEvent = (e) => {
  if (e.type === 'delivered' || e.type === 'built') {
    const id = e.type === 'built' ? e.building : ofKind(game.state, 'sleigh')!.id;
    const c = nodeCenter(game.state, { kind: 'building', id })!;
    const p = toScreen(c.x, c.y);
    view.effects.burst({ x: p.x, y: p.y - 40 }, e.type === 'built' ? 7 : 3, view.time);
    if (e.type === 'delivered' && isToy(e.item)) {
      view.effects.toy(e.item, view.time);
      sound.toy(sum(ofKind(game.state, 'sleigh')!.input));
    } else if (e.type === 'built') sound.play('built');
  }
  if (e.type === 'storm') {
    if (e.phase === 'begins') sound.play('wind');
    else hud.shout(e.phase === 'soon' ? UI.stormSoon : UI.stormOver);
  }
  if (e.type === 'mare') {
    if (e.phase === 'gone') {
      const p = toScreen(e.at.x, e.at.y);
      view.effects.burst({ x: p.x, y: p.y - 60 }, 9, view.time);
      sound.play('fled');
      hud.shout(UI.mareGone);
    } else {
      hud.shout(e.phase === 'comes' ? UI.mareComes : UI.mareSits);
      sound.play(e.phase === 'comes' ? 'whisper' : 'sits');
    }
  }
  if (e.type === 'letter') {
    hud.shout(UI.letterCame(e.count, itemName(e.toy)));
    sound.play('letter');
  }
  if (e.type === 'filled' && !game.tutorial) {
    hud.shout(UI.filled);
    sound.play('built');
  }
  if (e.type === 'filled' && game.tutorial) {
    controls.clear();
    sound.play('merry');
  }
  if (e.type === 'cleared' && view.melting === undefined) {
    view.melting = 0;
    meltingSince = view.time;
    meltSeconds = CLEAR_SECONDS;
  }
  if (e.type === 'christmas' && game.mode === 'over') {
    controls.clear();
    sound.play('short');
    save = yearAgain(save, game.state);
    store(localStorage, save);
  } else if (e.type === 'christmas') {
    load24 = { toys: e.toys, odd: e.odd };
    post.christmas(yearOf(game.state), e.toys, e.odd, e.result, view.time);
    sound.play(e.result.full ? 'merry' : 'short');
    remember();
  }
  if (e.type === 'newYear' && !game.tutorial) {
    view.melting = 0;
    meltingSince = view.time;
    meltSeconds = MELT_SECONDS;
    post.read();
    hud.shout(UI.newYear);
    sound.play('letter');
    remember();
  }
};
game.onCommand = (c, r) => {
  if (c.do === 'moveSanta') return;
  if (!r.ok) {
    if (r.reason !== 'chooseItem') sound.play('refused');
  } else if (c.do === 'ribbon') {
    sound.play('tied');
    sound.say('happy', r.id);
  } else if (c.do === 'place') sound.play('placed');
  else if (c.do === 'removeRibbon' || c.do === 'demolish') sound.play('removed');
  else sound.play('tap');
};
controls.onMute = () => {
  sound.muted = !sound.muted;
  hud.shout(sound.muted ? UI.muted : UI.unmuted);
};
controls.onRefused = (r) => hud.say(r);
controls.onChoice = (c) => { hud.choice = c; };
controls.onPause = pause;
controls.onLetter = () => post.toggle();
controls.onWholeMap = () => {
  if (zoomBefore === undefined) zoomBefore = view.camera.zoom;
  else {
    view.camera.zoom = zoomBefore;
    zoomBefore = undefined;
  }
};
controls.onZoom = () => { zoomBefore = undefined; };
document.addEventListener('visibilitychange', () => {
  if (document.hidden && game.mode === 'play') pause();
  if (document.hidden) sound.sleep();
  else sound.wake();
});

function resize(): void {
  view.width = innerWidth;
  view.height = innerHeight;
  view.dpr = Math.min(2, devicePixelRatio || 1);
  canvas.width = Math.round(view.width * view.dpr);
  canvas.height = Math.round(view.height * view.dpr);
}
addEventListener('resize', resize);
// Safari on iPhones would zoom the whole page.
addEventListener('gesturestart', (e) => e.preventDefault(), { passive: false });

/** The clear part of the world: its middle, and half its size on the picture. */
function clearing(): { mid: Vec; half: Vec } {
  const { x0, y0, x1, y1 } = clearBox(game.state);
  return { mid: { x: (x0 + x1) / 2, y: (y0 + y1) / 2 }, half: { x: (x1 - x0) / 2, y: (y1 - y0) / 2 } };
}

/** The bars of a phone held sideways are lower. */
const barsHeight = (): number => (view.height <= 500 ? 130 : 230);

/** The zoom at which everything that is clear of fog fits between the bars. A narrow screen may need less than the usual smallest one. */
function wholeZoom(): number {
  const { half } = clearing();
  return Math.max(0.1, Math.min(ZOOM.max, Math.min((view.width - 40) / (half.x * 2), (view.height - barsHeight()) / (half.y * 2))));
}

/** A small map is shown whole; on a bigger one the player starts closer. */
function startZoom(): number {
  return Math.max(0.55, Math.min(1.3, wholeZoom() * (clearing().half.x < 650 ? 1 : 1.3)));
}

/** Where the camera would be without the player's own panning, one frame ago. */
let baseBefore: Vec | undefined;

/** The camera sits between Santa and the middle of the map, so that most of the map stays in sight. */
function look(seconds = Infinity): void {
  const p = lerpPos(view, SANTA_ID, game.state.santa.pos);
  const santa = toScreen(p.x, p.y);
  const { mid, half } = clearing();
  if (zoomBefore !== undefined) {
    Object.assign(view.camera, { x: mid.x, y: mid.y, zoom: wholeZoom() });
    baseBefore = undefined;
    return;
  }
  // A map that fits stays still. Otherwise the camera follows Santa, more closely the bigger the map is.
  const follow = view.camera.zoom <= wholeZoom() * 1.001 ? 0 : Math.max(0.6, Math.min(0.95, half.x / 1280));
  const base = { x: santa.x * follow + mid.x * (1 - follow), y: santa.y * follow + mid.y * (1 - follow) };
  // Santa sent to a place the player has moved the view to: the view waits there until he arrives.
  if (baseBefore) {
    for (const k of ['x', 'y'] as const) {
      const walked = base[k] - baseBefore[k];
      if (walked * controls.pan[k] > 0) controls.pan[k] -= Math.sign(walked) * Math.min(Math.abs(walked), Math.abs(controls.pan[k]));
    }
  }
  baseBefore = base;
  const clamp = (v: number, m: number, h: number): number => Math.max(m - h, Math.min(m + h, v));
  const goal = { x: clamp(base.x + controls.pan.x, mid.x, half.x), y: clamp(base.y + controls.pan.y, mid.y, half.y) };
  controls.pan = { x: goal.x - base.x, y: goal.y - base.y };
  const f = 1 - 0.88 ** (seconds * 60);
  view.camera.x += (goal.x - view.camera.x) * f;
  view.camera.y += (goal.y - view.camera.y) * f;
}

let last = performance.now();
let nextHud = 0;
let warned = false;
function frame(now: number): void {
  // The first frame can carry a time from just before the page was ready.
  const seconds = Math.max(0, Math.min(0.25, (now - last) / 1000));
  last = now;
  view.time += seconds;
  game.advance(seconds);
  view.alpha = game.alpha;
  if (view.melting !== undefined) {
    view.melting = view.still ? 1 : (view.time - meltingSince) / meltSeconds;
    if (view.melting >= 1) delete view.melting;
  }
  feel(seconds);
  look(seconds);
  controls.frame(seconds, zoomBefore === undefined);
  sound.update();
  if (game.mode === 'play' && view.time - savedAt > SAVE_EVERY) remember();
  view.still = calm.matches || save.settings.calm;
  drawScene(g, game.state, view);
  drawDeparture(g, game.state, view, load24.toys, load24.odd);
  post.update(view);
  if (game.mode === 'play' || game.mode === 'paused') drawWarnings(g, game.state, view);
  const snowing = storming(game.state) ? 1 : 0;
  view.storm += (snowing - view.storm) * Math.min(1, seconds * 1.5);
  weather(g, view.width, view.height, view.dpr, view.time, view.still, view.storm < 0.01 ? 0 : view.storm);
  if (now >= nextHud || view.selected || game.mode !== 'play') {
    // Only the tutorial teaches; the real game explains its news in the wish letters.
    const hint = game.mode === 'play' && game.tutorial ? hints.update(game.state) : undefined;
    view.hint = hint && !view.drag ? hint.points : [];
    const s = game.state;
    const last30 = game.mode === 'play' && !game.tutorial && s.filled === undefined && !santaAway(s) && seasonOf(s) >= EVE_TICK - WARNING_SECONDS * TICKS_PER_SECOND;
    if (last30 && !warned && !game.skipping) hud.shout(UI.hurry);
    warned = last30 || (warned && game.mode === 'paused');
    hud.update(view, hint);
    screens.update();
    nextHud = now + 100;
  }
  requestAnimationFrame(frame);
}

resize();
moveIn((save.road && villageIn(save, save.road)) ?? emptySnow('christmas'));
requestAnimationFrame(frame);

// Lets browser tests inspect and fast-forward the game. Not part of the finished build.
if (import.meta.env.DEV) Object.assign(window, { elfctrio: { game, view, controls, sound } });
