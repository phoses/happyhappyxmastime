import type { ToyId } from '../data/items';
import { CHEER_RADIUS, DT, LETTER_TOYS, MARE_FLEES_AFTER, MARE_SPEED, STORM_SECONDS, STORM_WARNING, TICKS_PER_SECOND } from '../data/tuning';
import { nextRandom } from './rng';
import { building, count, distance, nodeCenter, ofKind, type GameState, type Vec } from './state';

const LASTS = STORM_SECONDS * TICKS_PER_SECOND;

export const storming = (s: GameState): boolean => s.storms.some((t) => s.tick >= t && s.tick < t + LASTS);

function chance(s: GameState): number {
  const r = nextRandom(s.rng);
  s.rng = r.state;
  return r.value;
}

/** A working factory if there is one, and never one that is already taken. */
function prey(s: GameState): number {
  const free = s.buildings.filter((b) => b.recipe && b.workLeft <= 0 && !s.mares.some((m) => m.target === b.id));
  const busy = free.filter((b) => b.working);
  const list = busy.length ? busy : free;
  return list.length ? list[Math.floor(chance(s) * list.length)].id : ofKind(s, 'storehouse')!.id;
}

function updateMares(s: GameState): void {
  for (const b of s.buildings) b.haunted = false;
  for (const t of s.nights) {
    if (s.tick !== t) continue;
    // From a random point on the edge of the map.
    const along = chance(s);
    const pos: Vec = [{ x: along * s.width, y: 0 }, { x: s.width, y: along * s.height }, { x: along * s.width, y: s.height }, { x: 0, y: along * s.height }][Math.floor(chance(s) * 4)];
    s.mares.push({ id: s.nextId++, pos, target: prey(s), scared: 0 });
    s.events.push({ type: 'mare', phase: 'comes', at: { ...pos } });
  }
  for (const m of s.mares) {
    if (!building(s, m.target)) m.target = prey(s);
    const goal = nodeCenter(s, { kind: 'building', id: m.target })!;
    const gap = distance(m.pos, goal);
    const reach = MARE_SPEED * DT;
    if (gap > reach) m.pos = { x: m.pos.x + ((goal.x - m.pos.x) / gap) * reach, y: m.pos.y + ((goal.y - m.pos.y) / gap) * reach };
    else {
      if (gap > 0) s.events.push({ type: 'mare', phase: 'sits', at: goal });
      m.pos = goal;
      building(s, m.target)!.haunted = true;
    }
    m.scared = distance(m.pos, s.santa.pos) <= CHEER_RADIUS ? m.scared + 1 : 0;
    if (m.scared >= MARE_FLEES_AFTER * TICKS_PER_SECOND) s.events.push({ type: 'mare', phase: 'gone', at: { ...m.pos } });
  }
  s.mares = s.mares.filter((m) => m.scared < MARE_FLEES_AFTER * TICKS_PER_SECOND);
}

/** Weather, post and nightmares. Runs at the start of every step. */
export function updateHazards(s: GameState): void {
  updateMares(s);
  for (const t of s.storms) {
    if (s.tick === t - STORM_WARNING * TICKS_PER_SECOND) s.events.push({ type: 'storm', phase: 'soon' });
    if (s.tick === t) s.events.push({ type: 'storm', phase: 'begins' });
    if (s.tick === t + LASTS) s.events.push({ type: 'storm', phase: 'ends' });
  }
  if (s.tick !== s.letter) return;
  // More of what the player already makes most of: a surprise, but never an impossible one.
  const have = ofKind(s, 'sleigh')!.input;
  const toy = (Object.keys(s.goal.minimums) as ToyId[]).reduce((a, b) => (count(have, b) > count(have, a) ? b : a));
  s.goal.minimums[toy]! += LETTER_TOYS;
  s.goal.total += LETTER_TOYS;
  s.events.push({ type: 'letter', toy, count: LETTER_TOYS });
}
