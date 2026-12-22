import { LEVEL_TICKS, TICKS_PER_SECOND, WARNING_SECONDS } from './data/tuning';
import { Sound } from './audio/sound';
import { itemName, UI } from './data/strings';
import { storming } from './sim/hazards';
import { Game } from './game';
import { Controls, ZOOM } from './input/controls';
import { Effects, weather } from './render/effects';
import { drawFlight, drawStayedHome, FLIGHT_SECONDS } from './render/ending';
import { toScreen } from './render/iso';
import { drawScene, drawWarnings, lerpPos, SANTA_ID, type View } from './render/scene';
import { forget, warmUp } from './render/sprites';
import { mix, moodOf, setMood } from './mood';
import { isToy } from './data/items';
import { nodeCenter, ofKind, sum } from './sim/state';
import { canChoose, load, nextLevel, record, store } from './save';
import { HintTimer } from './ui/hints';
import { Hud } from './ui/hud';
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
/** When the ending began, in view time. */
let endingSince = 0;
const flying = (): boolean => game.mode === 'over' && game.state.result!.won && view.time - endingSince < FLIGHT_SECONDS;
const controls = new Controls(canvas, game, view);

function pause(): void {
  if (game.mode === 'play') {
    controls.clear();
    game.mode = 'paused';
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

/** Paints the world and the paper in the mood of this level. */
function dream(): void {
  const m = moodOf(game.state.level, game.road);
  paper(m);
  if (!setMood(m)) return;
  forget();
  warmUp();
}

/** The colours of the panels. */
function paper(m: number): void {
  const style = document.documentElement.style;
  style.setProperty('--paper', mix('#fbf6e9', '#cfc0d2', m));
  style.setProperty('--shadow', mix('#c9dceb', '#54446a', m));
  style.setProperty('--mustard', mix('#edb230', '#d98a4a', m));
  style.setProperty('--santa', mix('#d8412f', '#8e1b2c', m));
  document.body.classList.toggle('night', m >= 0.5);
}

/** Clears everything that belonged to the previous round. */
function freshStart(): void {
  dream();
  controls.clear();
  controls.pan = { x: 0, y: 0 };
  hints.reset();
  view.effects.reset();
  sound.reset();
  view.storm = 0;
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
});
const screens = new Screens(root, game, () => save, flying, {
  openMap: () => {
    controls.clear();
    // A nightmare must not colour the doors of the other road.
    paper(save.road === 'nightmare' ? 0.4 : 0);
    game.mode = canChoose(save) && !save.road ? 'choice' : 'map';
  },
  openChoice: () => {
    paper(0);
    game.mode = 'choice';
  },
  chooseRoad: (road) => {
    save = { ...save, road };
    store(localStorage, save);
    if (game.mode === 'choice') {
      game.open(nextLevel(save.roads[road]), road);
      freshStart();
    } else paper(road === 'nightmare' ? 0.4 : 0);
  },
  openLevel: (index) => {
    game.open(index, save.road ?? 'christmas');
    freshStart();
  },
  change: (s) => {
    save = { ...save, settings: { ...save.settings, ...s } };
    store(localStorage, save);
    applySettings();
    if (s.effects !== undefined) sound.play('tap');
  },
  skipFlight: () => { endingSince = view.time - FLIGHT_SECONDS; },
  start: () => { game.mode = 'play'; },
  resume: () => { game.mode = 'play'; },
  restart: () => {
    game.restart();
    freshStart();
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
    } else {
      hud.shout(e.phase === 'comes' ? UI.mareComes : UI.mareSits);
      sound.play(e.phase === 'comes' ? 'whisper' : 'sits');
    }
  }
  if (e.type === 'letter') {
    hud.shout(UI.letterCame(e.count, itemName(e.toy)));
    sound.play('letter');
  }
  if (e.type !== 'finished') return;
  controls.clear();
  endingSince = view.time;
  sound.play(game.state.result!.won ? 'won' : 'lost');
  save = record(save, game.road, game.state.level, game.state.result!);
  store(localStorage, save);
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

/** The zoom at which the whole map fits between the bars. */
function wholeZoom(): number {
  const tiles = game.state.width + game.state.height;
  return Math.max(ZOOM.min, Math.min(ZOOM.max, Math.min((view.width - 40) / (tiles * 32), (view.height - 230) / (tiles * 16))));
}

/** A small map is shown whole; on a bigger one the player starts closer. */
function startZoom(): number {
  return Math.max(0.55, Math.min(1.3, wholeZoom() * (game.state.width <= 20 ? 1 : 1.3)));
}

/** The camera sits between Santa and the middle of the map, so that most of the map stays in sight. */
function look(seconds = Infinity): void {
  const p = lerpPos(view, SANTA_ID, game.state.santa.pos);
  const santa = toScreen(p.x, p.y);
  const mid = toScreen(game.state.width / 2, game.state.height / 2);
  if (zoomBefore !== undefined) {
    Object.assign(view.camera, { x: mid.x, y: mid.y, zoom: wholeZoom() });
    return;
  }
  // A map that fits stays still. Otherwise the camera follows Santa, more closely the bigger the map is.
  const follow = view.camera.zoom <= wholeZoom() * 1.001 ? 0 : Math.max(0.6, Math.min(0.95, game.state.width / 40));
  const base = { x: santa.x * follow + mid.x * (1 - follow), y: santa.y * follow + mid.y * (1 - follow) };
  const half = { x: (game.state.width + game.state.height) * 16, y: (game.state.width + game.state.height) * 8 };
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
  look(seconds);
  controls.frame(seconds, zoomBefore === undefined);
  sound.update();
  view.still = calm.matches || save.settings.calm;
  if (game.mode === 'over') {
    const t = view.time - endingSince;
    if (game.state.result!.won) drawFlight(g, game.state, view, t);
    else drawStayedHome(g, view, t);
  } else drawScene(g, game.state, view);
  if (game.mode === 'play' || game.mode === 'paused') drawWarnings(g, game.state, view);
  const snowing = game.mode !== 'over' && storming(game.state) ? 1 : 0;
  view.storm += (snowing - view.storm) * Math.min(1, seconds * 1.5);
  weather(g, view.width, view.height, view.dpr, view.time, view.still, view.storm < 0.01 ? 0 : view.storm);
  if (now >= nextHud || view.selected || game.mode !== 'play') {
    // Only level 1 teaches; later levels explain their news in the wish letter.
    const hint = game.mode === 'play' && game.state.level === 1 ? hints.update(game.state) : undefined;
    view.hint = hint && !view.drag ? hint.points : [];
    const last30 = game.mode === 'play' && game.state.tick >= LEVEL_TICKS - WARNING_SECONDS * TICKS_PER_SECOND;
    if (last30 && !warned) hud.shout(UI.hurry);
    warned = last30 || (warned && game.mode === 'paused');
    hud.update(view, hint);
    screens.update();
    nextHud = now + 100;
  }
  requestAnimationFrame(frame);
}

resize();
view.camera.zoom = startZoom();
look();
requestAnimationFrame(frame);
warmUp();

// Lets browser tests inspect and fast-forward the game. Not part of the finished build.
if (import.meta.env.DEV) Object.assign(window, { elfctrio: { game, view, controls, sound } });
