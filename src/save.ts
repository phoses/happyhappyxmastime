import { LEVELS, ROAD_IDS, type Road } from './data/levels';
import type { Result } from './sim/state';

/** Still the game's first name, so that nobody's progress is lost. */
const KEY = 'elfctrio.save.v1';

export interface Progress {
  /** The highest level the player may start. */
  unlocked: number;
  best: Record<number, { stars: number; toys: number }>;
}

export interface Save {
  /** The road chosen after level 1. Missing until then. */
  road?: Road;
  /** Each road has its own progress. Level 1 belongs to both. */
  roads: Record<Road, Progress>;
  settings: Settings;
}

export interface Settings {
  /** From 0 to 1. */
  music: number;
  effects: number;
  /** Lines keep still, less movement. */
  calm: boolean;
}

const start = (): Progress => ({ unlocked: 1, best: {} });
const fresh = (): Save => ({ roads: { christmas: start(), nightmare: start() }, settings: { music: 0.7, effects: 0.8, calm: false } });
const level = (v: unknown): v is number => typeof v === 'number' && v >= 0 && v <= 1;
const whole = (v: unknown, min: number, max: number): v is number => Number.isInteger(v) && (v as number) >= min && (v as number) <= max;

function progress(raw: Partial<Progress> | undefined): Progress {
  const out = start();
  if (whole(raw?.unlocked, 1, LEVELS.length)) out.unlocked = raw.unlocked;
  for (const { id } of LEVELS) {
    const b = raw?.best?.[id];
    if (b && whole(b.stars, 1, 3) && whole(b.toys, 1, 1e6)) out.best[id] = { stars: b.stars, toys: b.toys };
  }
  return out;
}

/** Anything missing or broken in the save is ignored instead of crashing the game. */
export function load(storage: Pick<Storage, 'getItem'>): Save {
  const out = fresh();
  try {
    const raw = JSON.parse(storage.getItem(KEY) ?? 'null') as (Partial<Save> & Partial<Progress>) | null;
    if (!raw || typeof raw !== 'object') return out;
    if (raw.roads) {
      for (const r of ROAD_IDS) out.roads[r] = progress(raw.roads[r]);
      if (ROAD_IDS.includes(raw.road as Road)) out.road = raw.road;
    } else {
      // From before there were two roads: it all counts as Christmas, and level 1 as both.
      const old = progress(raw);
      out.roads.christmas = old;
      if (old.best[1]) out.roads.nightmare = { unlocked: 2, best: { 1: old.best[1] } };
    }
    const set = raw.settings;
    if (level(set?.music)) out.settings.music = set.music;
    if (level(set?.effects)) out.settings.effects = set.effects;
    if (typeof set?.calm === 'boolean') out.settings.calm = set.calm;
  } catch {
    return fresh();
  }
  return out;
}

export function store(storage: Pick<Storage, 'setItem'>, save: Save): void {
  try {
    storage.setItem(KEY, JSON.stringify(save));
  } catch {
    // Private windows may refuse to store anything. The game still works, it just forgets.
  }
}

function improve(p: Progress, level: number, r: Result): Progress {
  const old = p.best[level];
  return {
    unlocked: Math.min(LEVELS.length, Math.max(p.unlocked, level + 1)),
    best: { ...p.best, [level]: { stars: Math.max(old?.stars ?? 0, r.stars), toys: Math.max(old?.toys ?? 0, r.delivered) } },
  };
}

export function record(save: Save, road: Road, level: number, r: Result): Save {
  if (!r.won) return save;
  const roads = { ...save.roads };
  for (const id of ROAD_IDS) if (id === road || level === 1) roads[id] = improve(roads[id], level, r);
  return { ...save, roads };
}

/** Level 1 is done, so there is a road to choose. */
export const canChoose = (save: Save): boolean => save.roads.christmas.unlocked > 1;

/** The index of the first level on this road that is open but not won yet. */
export function nextLevel(p: Progress): number {
  const i = LEVELS.findIndex((l) => l.id <= p.unlocked && !p.best[l.id]);
  return i < 0 ? 0 : i;
}
