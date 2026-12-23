import { ROAD_IDS, yearPlan, type Road } from './data/years';
import { YEAR_TICKS } from './data/tuning';
import { seasonOf, yearOf } from './sim/calendar';
import { terms, type GameState } from './sim/state';
import { pack, unpack, type Village } from './sim/village';

/** Still the game's first name, so that nobody's village is lost. */
const KEY = 'elfctrio.save.v1';

export interface Save {
  /** The difficulty played last. Missing until the player has chosen. */
  road?: Road;
  /** Each difficulty has a village of its own, as it was a moment ago. */
  villages: Partial<Record<Road, Village>>;
  /** The same villages on the first morning of their year, for starting the year again. */
  starts: Partial<Record<Road, Village>>;
  settings: Settings;
}

export interface Settings {
  /** From 0 to 1. */
  music: number;
  effects: number;
  /** Lines keep still, less movement. */
  calm: boolean;
}

const fresh = (): Save => ({ villages: {}, starts: {}, settings: { music: 0.7, effects: 0.8, calm: false } });
const portion = (v: unknown): v is number => typeof v === 'number' && v >= 0 && v <= 1;

/** From when the game had levels: the village of level 2 becomes the one of year 1, and so on. */
interface OldProgress { unlocked: number; villages: Record<number, Village & { level: number }> }
function fromLevels(road: Road, old: OldProgress | undefined): Village | undefined {
  const v = old?.villages?.[old.unlocked];
  if (!v || !Number.isInteger(v.level) || v.level < 2 || v.level > 10) return undefined;
  const { level, ...rest } = v;
  return { ...rest, road, tick: (level - 2) * YEAR_TICKS, past: [], goal: terms(yearPlan(road, level - 1)).goal };
}

/** Anything missing or broken in the save is ignored instead of crashing the game. */
export function load(storage: Pick<Storage, 'getItem'>): Save {
  const out = fresh();
  try {
    const raw = JSON.parse(storage.getItem(KEY) ?? 'null') as (Partial<Save> & { roads?: Partial<Record<Road, OldProgress>> }) | null;
    if (!raw || typeof raw !== 'object') return out;
    for (const road of ROAD_IDS) {
      const village = raw.villages?.[road] ?? fromLevels(road, raw.roads?.[road]);
      if (village?.road === road && unpack(village)) out.villages[road] = village;
      const start = raw.starts?.[road];
      if (start?.road === road && unpack(start)) out.starts[road] = start;
    }
    if (ROAD_IDS.includes(raw.road as Road)) out.road = raw.road;
    const set = raw.settings;
    if (portion(set?.music)) out.settings.music = set.music;
    if (portion(set?.effects)) out.settings.effects = set.effects;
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

/** Remembers the village as it is now. The practice place is not worth remembering. */
export function keep(save: Save, s: GameState): Save {
  if (!s.road) return save;
  const village = pack(s);
  const starts = seasonOf(s) === 0 ? { ...save.starts, [s.road]: village } : save.starts;
  return { ...save, road: s.road, villages: { ...save.villages, [s.road]: village }, starts };
}

/** After a lost Christmas: the village goes back to the first morning of the same year. */
export function yearAgain(save: Save, s: GameState): Save {
  if (!s.road) return save;
  const year = yearOf(s);
  const tick = (year - 1) * YEAR_TICKS;
  const start = save.starts[s.road];
  // A save from before the first morning was kept: the village stays as it is, and only the calendar goes back.
  const village = start?.tick === tick ? start : { ...pack(s), tick, past: s.past.slice(0, -1), goal: terms(yearPlan(s.road, year)).goal };
  return { ...save, road: s.road, villages: { ...save.villages, [s.road]: village } };
}

export const villageIn = (save: Save, road: Road): GameState | undefined => unpack(save.villages[road]);

/** The next visit to this difficulty begins on empty snow. */
export function leaveVillage(save: Save, road: Road): Save {
  const { [road]: _, ...villages } = save.villages;
  const { [road]: __, ...starts } = save.starts;
  return { ...save, villages, starts };
}
