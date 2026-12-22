import {
  CABIN_ELVES, DT, ELF_CARRY, ELF_SPEED, FULL_LOAD_WAIT, GATHER_SECONDS, HELP_AFTER, LOAD_SECONDS,
  MAX_BUILDERS, MAX_GATHERERS, SITE_CALLS_AFTER, TICKS_PER_SECOND,
} from '../data/tuning';
import { moraleAt, fieldDistance, fieldTo, walk } from './flow';
import {
  add, building, nodeCenter, ofKind, spawnElf, tilesNear,
  type Building, type Elf, type GameState, type Haul, type NodeRef, type Ribbon,
} from './state';
import { accepts, available, holdIn, holdOut, put, release, ribbonItem, roomFor, storehouse } from './stock';

const ticks = (seconds: number): number => Math.round(seconds * TICKS_PER_SECOND);

export const elvesOn = (s: GameState, ribbon: number): Elf[] =>
  s.elves.filter((e) => e.job.kind === 'ribbon' && e.job.ribbon === ribbon);
export const idleElves = (s: GameState): Elf[] => s.elves.filter((e) => e.job.kind === 'idle');
export const buildersOf = (s: GameState, site: number): Elf[] =>
  s.elves.filter((e) => e.task?.kind === 'build' && e.task.site === site);

const gatherersAt = (s: GameState, source: number): number =>
  s.elves.filter((e) => e.phase === 'gather' && e.task?.kind === 'haul' && e.task.from.id === source).length;

/** Drops the current task. An elf with something in its arms must use `stow` or finish instead. */
export function dropTask(s: GameState, e: Elf): void {
  release(s, e);
  delete e.task;
  e.phase = 'idle';
  e.timer = 0;
}

/** Called when a ribbon is removed or an elf is freed from it. A load that is on its way is still delivered. */
export function leaveRibbon(s: GameState, e: Elf, ribbon: number): void {
  if (e.job.kind === 'ribbon' && e.job.ribbon === ribbon) e.job = { kind: 'idle' };
  if (e.task?.kind === 'haul' && e.task.ribbon === ribbon && !e.carry) dropTask(s, e);
}

function closest(s: GameState, elves: Elf[], to: NodeRef): Elf | undefined {
  const f = fieldTo(s, to);
  let best: Elf | undefined;
  let bestD = Infinity;
  for (const e of elves) {
    const d = fieldDistance(s, f, e.pos);
    if (d < bestD || !best) {
      best = e;
      bestD = d;
    }
  }
  return best;
}

export function assignElves(s: GameState): void {
  for (const r of s.ribbons) {
    for (let n = elvesOn(s, r.id).length; n < r.wanted; n++) {
      const idle = idleElves(s);
      const free = idle.filter((e) => !e.task);
      const e = closest(s, free.length ? free : idle, r.from);
      if (!e) break;
      e.job = { kind: 'ribbon', ribbon: r.id };
    }
  }
  for (const b of s.buildings) {
    if (b.workLeft <= 0) continue;
    const site: NodeRef = { kind: 'building', id: b.id };
    let builders = buildersOf(s, b.id).length;
    while (builders < MAX_BUILDERS) {
      const e = closest(s, idleElves(s).filter((x) => !x.task), site);
      if (!e) break;
      e.task = { kind: 'build', site: b.id };
      e.phase = 'toSite';
      builders++;
    }
    if (builders > 0) {
      b.alone = 0;
    } else if (++b.alone >= ticks(SITE_CALLS_AFTER)) {
      // Everyone has a ribbon: borrow whoever is closest and has empty arms.
      const e = closest(s, s.elves.filter((x) => !x.carry && x.task?.kind !== 'build' && x.phase !== 'gather' && x.phase !== 'load'), site);
      if (e) {
        dropTask(s, e);
        e.task = { kind: 'build', site: b.id };
        e.phase = 'toSite';
        b.alone = 0;
      }
    }
  }
}

/**
 * Ribbons that leave the same place with the same goods take turns. A line may go ahead of its turn only when
 * enough is left for the lines that have waited longer. A line whose destination is full loses its turn.
 */
function enoughForOthers(s: GameState, r: Ribbon, from: Building, item: Haul['item'], n: number): boolean {
  let ahead = 0;
  for (const q of s.ribbons) {
    if (q.id === r.id || q.from.kind !== 'building' || q.from.id !== from.id) continue;
    if (q.served > r.served || (q.served === r.served && q.id > r.id) || ribbonItem(s, q) !== item) continue;
    const to = building(s, q.to.id);
    if (to && roomFor(to, item) >= 1) ahead++;
  }
  return ahead === 0 || available(from, item) >= n + ahead * ELF_CARRY;
}

function startHaul(e: Elf, r: Ribbon, item: Haul['item'], helping: boolean): void {
  e.task = { kind: 'haul', ribbon: r.id, from: r.from, to: r.to, item, helping };
  e.phase = 'toSource';
  e.timer = 0;
}

/** Finds one trip on another ribbon for an elf whose own ribbon has nothing to do. */
function tryHelp(s: GameState, e: Elf): boolean {
  let best: { r: Ribbon; d: number } | undefined;
  for (const r of s.ribbons) {
    if (e.job.kind === 'ribbon' && e.job.ribbon === r.id) continue;
    const to = building(s, r.to.id);
    const item = ribbonItem(s, r);
    if (!to || roomFor(to, item) < 1) continue;
    // Somebody already stands there waiting for this very load.
    if (s.elves.some((x) => x.phase === 'wait' && x.task?.kind === 'haul' && x.task.ribbon === r.id)) continue;
    if (r.from.kind === 'building') {
      const from = building(s, r.from.id);
      if (!from || available(from, item) < 1 || !enoughForOthers(s, r, from, item, 1)) continue;
    } else if (gatherersAt(s, r.from.id) >= MAX_GATHERERS) continue;
    const d = fieldDistance(s, fieldTo(s, r.from), e.pos);
    if (!best || r.served < best.r.served || (r.served === best.r.served && d < best.d)) best = { r, d };
  }
  if (!best) return false;

  const { r } = best;
  const item = ribbonItem(s, r);
  const to = building(s, r.to.id)!;
  release(s, e);
  r.served = s.tick;
  startHaul(e, r, item, true);
  let n = Math.min(ELF_CARRY, roomFor(to, item));
  if (r.from.kind === 'building') {
    const from = building(s, r.from.id)!;
    n = Math.min(n, available(from, item));
    holdOut(e, from, item, n);
  }
  holdIn(e, to, item, n);
  return true;
}

/** Sends a load nobody wants any more to the storehouse, so that nothing is ever lost. */
function stow(s: GameState, e: Elf): void {
  release(s, e);
  const store = storehouse(s);
  const ref: NodeRef = { kind: 'building', id: store.id };
  e.task = { kind: 'haul', from: ref, to: ref, item: e.carry!.item, helping: false };
  e.phase = 'toTarget';
  e.timer = 0;
}

function markServed(s: GameState, t: Haul): void {
  const r = s.ribbons.find((x) => x.id === t.ribbon);
  if (r) r.served = s.tick;
}

function waitAtSource(s: GameState, e: Elf, t: Haul, to: Building): void {
  const own = !t.helping;
  if (own && t.ribbon !== undefined) {
    const r = s.ribbons.find((x) => x.id === t.ribbon);
    if (r) t.item = ribbonItem(s, r);
  }
  const room = e.holdIn?.count ?? roomFor(to, t.item);
  if (t.from.kind === 'source') {
    const n = Math.min(ELF_CARRY, room);
    if (n >= 1 && gatherersAt(s, t.from.id) < MAX_GATHERERS) {
      if (!e.holdIn) holdIn(e, to, t.item, n);
      markServed(s, t);
      e.phase = 'gather';
      e.timer = ticks(GATHER_SECONDS) * n;
      return;
    }
  } else {
    const from = building(s, t.from.id)!;
    const n = e.holdOut?.count ?? Math.min(ELF_CARRY, available(from, t.item), room);
    const line = e.holdOut ? undefined : s.ribbons.find((x) => x.id === t.ribbon);
    const turn = !line || n < 1 || enoughForOthers(s, line, from, t.item, n);
    if (e.holdOut || (turn && (n >= ELF_CARRY || (n >= 1 && e.timer >= ticks(FULL_LOAD_WAIT))))) {
      if (!e.holdOut) {
        holdOut(e, from, t.item, n);
        holdIn(e, to, t.item, n);
      }
      markServed(s, t);
      e.phase = 'load';
      e.timer = ticks(LOAD_SECONDS);
      return;
    }
  }
  e.timer++;
  if (own && e.timer >= ticks(HELP_AFTER)) tryHelp(s, e);
}

function updateHaul(s: GameState, e: Elf, t: Haul): void {
  const to = building(s, t.to.id);
  const from = t.from.kind === 'source' ? true : building(s, t.from.id);

  if (e.carry) {
    if (!to || !accepts(to, t.item)) {
      stow(s, e);
      return;
    }
    if (e.phase === 'toTarget') {
      if (walk(s, e, fieldTo(s, t.to), ELF_SPEED * moraleAt(s, e.pos), DT, true)) {
        e.phase = 'unload';
        e.timer = ticks(LOAD_SECONDS);
      }
      return;
    }
    if (--e.timer > 0) return;
    put(to, e.carry.item, e.carry.count);
    if (to.kind === 'sleigh') s.events.push({ type: 'delivered', item: e.carry.item, count: e.carry.count });
    delete e.carry;
    dropTask(s, e);
    return;
  }

  if (!to || !from || !accepts(to, t.item)) {
    // The own ribbon may simply be out of use for now; helpers go back to it.
    if (t.helping || !to || !from) {
      dropTask(s, e);
      return;
    }
    release(s, e);
    if (e.phase === 'gather' || e.phase === 'load') {
      e.phase = 'wait';
      e.timer = 0;
    }
  }

  switch (e.phase) {
    case 'toSource':
      if (walk(s, e, fieldTo(s, t.from), ELF_SPEED * moraleAt(s, e.pos), DT, true)) {
        e.phase = 'wait';
        e.timer = 0;
      }
      break;
    case 'wait':
      waitAtSource(s, e, t, to!);
      break;
    case 'gather':
      e.timer -= moraleAt(s, e.pos);
      if (e.timer > 0) break;
      e.carry = { item: t.item, count: e.holdIn!.count };
      add(s.ledger.gained, t.item, e.carry.count);
      e.phase = 'toTarget';
      break;
    case 'load': {
      if (--e.timer > 0) break;
      const hold = e.holdOut!;
      add(building(s, hold.building)!.output, hold.item, -hold.count);
      e.carry = { item: hold.item, count: hold.count };
      add(building(s, hold.building)!.reservedOut, hold.item, -hold.count);
      delete e.holdOut;
      e.phase = 'toTarget';
      break;
    }
    default:
      e.phase = 'toSource';
  }
}

function updateBuilder(s: GameState, e: Elf, siteId: number): void {
  const b = building(s, siteId);
  if (!b || b.workLeft <= 0) {
    dropTask(s, e);
    return;
  }
  if (e.phase === 'toSite') {
    if (walk(s, e, fieldTo(s, { kind: 'building', id: b.id }), ELF_SPEED * moraleAt(s, e.pos), DT, true)) e.phase = 'build';
    return;
  }
  b.workLeft = Math.max(0, b.workLeft - moraleAt(s, e.pos));
  if (b.workLeft > 0) return;
  s.events.push({ type: 'built', building: b.id });
  if (b.kind === 'cabin') {
    const door = nodeCenter(s, { kind: 'building', id: b.id })!;
    for (const t of tilesNear(s, door).slice(0, CABIN_ELVES)) spawnElf(s, t);
  }
}

export function updateElf(s: GameState, e: Elf): void {
  if (!e.task && e.job.kind === 'ribbon') {
    const id = e.job.ribbon;
    const r = s.ribbons.find((x) => x.id === id);
    if (r) startHaul(e, r, ribbonItem(s, r), false);
    else e.job = { kind: 'idle' };
  }
  if (e.task?.kind === 'haul') updateHaul(s, e, e.task);
  else if (e.task) updateBuilder(s, e, e.task.site);
  else {
    // Idle elves drift back towards the sleigh.
    const f = fieldTo(s, { kind: 'building', id: ofKind(s, 'sleigh')!.id });
    if (e.next || fieldDistance(s, f, e.pos) > 2.5) walk(s, e, f, ELF_SPEED / 2, DT, false);
  }
}
