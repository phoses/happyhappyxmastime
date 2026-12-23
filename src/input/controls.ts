import { BUILDINGS, type BuildableId } from '../data/buildings';
import type { ItemId } from '../data/items';
import type { Game } from '../game';
import { toTile, viewToWorld } from '../render/iso';
import { pick, type Hit, type View } from '../render/scene';
import { canPlace } from '../sim/commands';
import { sameNode, type NodeRef, type ReasonId, type Vec } from '../sim/state';
import { carriable } from '../sim/stock';

const DRAG_START = 8;
export const ZOOM = { min: 0.3, max: 2.2 };
/** The view never zooms out further than this, but on a phone the whole map can already be smaller. */
const zoomTo = (now: number, goal: number): number => Math.max(Math.min(ZOOM.min, now), Math.min(ZOOM.max, goal));
/** A finger finds things this many pixels away. */
const FINGER = 14;
/** A building that is dragged into place floats this far above the finger, which would hide it. */
const LIFT = 64;
/** Dragging this close to the edge of the screen slides the map, this many pixels a second. */
const EDGE = 50;
const SLIDE = 600;
/** Directions on the screen turned into directions on the map. */
const KEYS: Record<string, Vec> = {
  KeyW: { x: -1, y: -1 }, ArrowUp: { x: -1, y: -1 }, KeyS: { x: 1, y: 1 }, ArrowDown: { x: 1, y: 1 },
  KeyA: { x: -1, y: 1 }, ArrowLeft: { x: -1, y: 1 }, KeyD: { x: 1, y: -1 }, ArrowRight: { x: 1, y: -1 },
};

/** Turns mouse, touch and keyboard into commands. */
export class Controls {
  /** How far the player has moved the view away from Santa. It shrinks when Santa walks that way. */
  pan: Vec = { x: 0, y: 0 };
  onRefused: (r: ReasonId) => void = () => {};
  onChoice: (c: { items: ItemId[]; at: Vec } | undefined) => void = () => {};
  onPause: () => void = () => {};
  onLetter: () => void = () => {};
  onMute: () => void = () => {};
  onWholeMap: () => void = () => {};
  onZoom: () => void = () => {};

  private held = new Set<string>();
  private press?: { at: Vec; node?: NodeRef };
  private panning = false;
  /** The last thing that pointed at the map was a finger. */
  private touch = false;
  /** A finger is dragging a new building into place. */
  private carrying = false;
  private slides = true;
  /** Fingers on the screen. Two of them move and zoom the view. */
  private fingers = new Map<number, Vec>();
  private pinched = false;
  private pointer: Vec = { x: innerWidth / 2, y: innerHeight / 2 };
  private pending?: { from: NodeRef; to: NodeRef };

  constructor(private canvas: HTMLCanvasElement, private game: Game, private view: View) {
    canvas.addEventListener('pointerdown', (e) => this.down(e));
    canvas.addEventListener('pointermove', (e) => this.move(e));
    canvas.addEventListener('pointerup', (e) => this.up(e));
    canvas.addEventListener('pointercancel', (e) => {
      this.lift(e);
      this.cancelDrag();
    });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    canvas.addEventListener('wheel', (e) => this.wheel(e), { passive: false });
    addEventListener('keydown', (e) => this.key(e, true));
    addEventListener('keyup', (e) => this.key(e, false));
    addEventListener('blur', () => { this.held.clear(); this.steer(); });
  }

  startBuilding(kind: BuildableId): void {
    this.clear();
    if (this.touch) this.pointer = { x: this.view.width / 2, y: this.view.height / 2 };
    this.view.ghost = { kind, at: { x: 0, y: 0 }, ok: false };
    this.moveGhost();
  }

  clear(): void {
    delete this.view.ghost;
    delete this.view.selected;
    delete this.pending;
    this.cancelDrag();
    this.onChoice(undefined);
  }

  choose(item: ItemId): void {
    const p = this.pending;
    this.clear();
    if (p) this.tie(p.from, p.to, item);
  }

  removeSelected(): void {
    const sel = this.view.selected;
    if (!sel) return;
    const r = sel.kind === 'ribbon'
      ? this.game.command({ do: 'removeRibbon', ribbon: sel.id })
      : sel.ref.kind === 'building' ? this.game.command({ do: 'demolish', building: sel.ref.id }) : undefined;
    if (r && !r.ok) this.onRefused(r.reason);
    else if (r) this.clear();
  }

  private world(): Vec {
    return viewToWorld(this.view.camera, this.view.width, this.view.height, this.pointer);
  }
  private hit(): Hit {
    return pick(this.game.state, this.view, this.pointer, this.touch ? FINGER : 0);
  }
  /** Moves the view by this many pixels of the screen. */
  private slide(x: number, y: number): void {
    if (!this.slides) return;
    const c = this.view.camera;
    this.shift({ x: -x / c.zoom, y: -y / c.zoom });
  }
  /** The camera goes along at once; otherwise the map would lag behind the finger. */
  private shift(by: Vec): void {
    const c = this.view.camera;
    this.pan.x += by.x;
    this.pan.y += by.y;
    c.x += by.x;
    c.y += by.y;
  }
  private tilePoint(): Vec {
    const w = this.world();
    return toTile(w.x, w.y);
  }

  private moveGhost(): void {
    const g = this.view.ghost;
    if (!g) return;
    const size = BUILDINGS[g.kind].size;
    const w = viewToWorld(this.view.camera, this.view.width, this.view.height, { x: this.pointer.x, y: this.pointer.y - (this.carrying ? LIFT : 0) });
    const t = toTile(w.x, w.y);
    g.at = { x: Math.round(t.x - size / 2), y: Math.round(t.y - size / 2) };
    g.ok = canPlace(this.game.state, g.kind, g.at).ok;
  }

  /** Called every frame: the map moves under a still pointer too. */
  frame(seconds: number, slides: boolean): void {
    this.slides = slides;
    this.moveGhost();
    if (this.view.drag) this.view.drag.to = this.tilePoint();
    else if (!this.carrying) return;
    if (!slides) return;
    // Ribbons can be longer than the screen: the map slides along at its edges.
    const { width, height, camera } = this.view;
    const by = (SLIDE * seconds) / camera.zoom;
    const push = (at: number, end: number): number => (at < EDGE ? -1 : at > end - EDGE ? 1 : 0);
    this.pan.x += push(this.pointer.x, width) * by;
    this.pan.y += push(this.pointer.y, height) * by;
  }

  private point(e: PointerEvent | WheelEvent): void {
    this.pointer = { x: e.clientX, y: e.clientY };
    this.touch = 'pointerType' in e && e.pointerType === 'touch';
  }

  private lift(e: PointerEvent): void {
    this.fingers.delete(e.pointerId);
    if (this.fingers.size === 0) this.pinched = false;
  }

  private pinch(e: PointerEvent): void {
    const old = this.fingers.get(e.pointerId)!;
    const other = [...this.fingers].find(([id]) => id !== e.pointerId)![1];
    const now = { x: e.clientX, y: e.clientY };
    this.fingers.set(e.pointerId, now);
    const c = this.view.camera;
    this.onZoom();
    const ratio = Math.hypot(now.x - other.x, now.y - other.y) / Math.max(1, Math.hypot(old.x - other.x, old.y - other.y));
    // The place between the fingers stays between them.
    const { width, height } = this.view;
    const held = viewToWorld(c, width, height, { x: (old.x + other.x) / 2, y: (old.y + other.y) / 2 });
    c.zoom = zoomTo(c.zoom, c.zoom * ratio);
    const slid = viewToWorld(c, width, height, { x: (now.x + other.x) / 2, y: (now.y + other.y) / 2 });
    this.shift({ x: held.x - slid.x, y: held.y - slid.y });
  }

  private down(e: PointerEvent): void {
    if (e.pointerType === 'touch') {
      this.fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (this.fingers.size > 1) {
        this.pinched = true;
        this.cancelDrag();
        return;
      }
    }
    this.point(e);
    if (this.game.mode !== 'play') return;
    if (e.button === 1) {
      e.preventDefault();
      this.panning = true;
      this.canvas.setPointerCapture(e.pointerId);
      return;
    }
    if (e.button === 2) {
      this.clear();
      return;
    }
    if (this.view.ghost) {
      this.moveGhost();
      if (e.pointerType === 'mouse') this.place(e.shiftKey);
      else this.press = { at: { ...this.pointer } };
      return;
    }
    this.canvas.setPointerCapture(e.pointerId);
    const hit = this.hit();
    this.press = { at: { ...this.pointer }, node: hit.node };
  }

  private move(e: PointerEvent): void {
    if (this.pinched) {
      if (this.fingers.size === 2 && this.fingers.has(e.pointerId)) this.pinch(e);
      return;
    }
    const old = this.pointer;
    this.point(e);
    if (this.panning) {
      this.slide(this.pointer.x - old.x, this.pointer.y - old.y);
      return;
    }
    if (this.game.mode !== 'play') return;
    const p = this.press;
    const moved = !!p && Math.hypot(this.pointer.x - p.at.x, this.pointer.y - p.at.y) > DRAG_START;
    if (this.view.ghost && moved) this.carrying = true;
    else if (this.touch && moved && !p.node) {
      // One finger on open snow moves the view.
      this.panning = true;
      return;
    }
    const hit = this.hit();
    this.view.hover = hit.node;
    this.canvas.style.cursor = this.view.ghost ? 'copy' : hit.node ? 'grab' : hit.ribbon ? 'pointer' : 'default';
    if (p?.node && !this.view.drag && moved) {
      const from = p.node;
      const s = this.game.state;
      this.clear();
      this.press = p; // clear() also ends any drag, and this one is just starting
      this.view.drag = {
        from, to: this.tilePoint(),
        valid: s.buildings.map((b): NodeRef => ({ kind: 'building', id: b.id })).filter((n) => carriable(s, from, n).length > 0),
      };
    }
  }

  private up(e: PointerEvent): void {
    // The end of a two-finger move must not count as a tap.
    const afterPinch = this.pinched;
    this.lift(e);
    if (afterPinch) return;
    this.point(e);
    if (this.touch) delete this.view.hover;
    if (this.panning) {
      this.cancelDrag();
      return;
    }
    if (this.game.mode !== 'play' || e.button === 2) {
      this.cancelDrag();
      return;
    }
    if (this.view.ghost && e.pointerType !== 'mouse') {
      if (this.carrying) this.pointer.y -= LIFT;
      this.cancelDrag();
      this.moveGhost();
      this.place(false);
      return;
    }
    const press = this.press;
    const drag = this.view.drag;
    this.cancelDrag();
    if (!press) return;
    const hit = this.hit();
    if (drag) {
      // Tags float above buildings; when dropping a ribbon only the building below matters.
      const target = hit.node ?? this.nodeAtTile();
      if (target && !sameNode(target, drag.from)) this.tie(drag.from, target);
      return;
    }
    const had = this.view.selected !== undefined || this.pending !== undefined;
    this.clear();
    if (hit.ribbon !== undefined) this.view.selected = { kind: 'ribbon', id: hit.ribbon };
    else if (hit.node) this.view.selected = { kind: 'node', ref: hit.node };
    else if (!had) this.game.command({ do: 'moveSanta', to: this.tilePoint() });
  }

  private nodeAtTile(): NodeRef | undefined {
    const s = this.game.state;
    const t = this.tilePoint();
    const x = Math.floor(t.x);
    const y = Math.floor(t.y);
    if (x < 0 || y < 0 || x >= s.width || y >= s.height) return undefined;
    const tile = s.tiles[y * s.width + x];
    if (tile.building !== undefined) return { kind: 'building', id: tile.building };
    return tile.source !== undefined ? { kind: 'source', id: tile.source } : undefined;
  }

  /** Only the mouse press that places a building; the release must not count as a click. */
  private place(again: boolean): void {
    const g = this.view.ghost!;
    const r = this.game.command({ do: 'place', kind: g.kind, at: g.at });
    if (!r.ok) this.onRefused(r.reason);
    else if (!again) {
      delete this.view.ghost;
      // Which toy it makes is the first thing to decide about a new workshop.
      if (g.kind === 'workshop' && this.game.state.toys.length > 1 && r.id !== undefined) this.view.selected = { kind: 'node', ref: { kind: 'building', id: r.id } };
    }
  }

  private tie(from: NodeRef, to: NodeRef, item?: ItemId): void {
    const r = this.game.command({ do: 'ribbon', from, to, item });
    if (r.ok) return;
    if (r.reason === 'chooseItem') {
      this.pending = { from, to };
      this.onChoice({ items: r.options!, at: this.world() });
      return;
    }
    if (r.reason === 'exists' && r.id !== undefined) this.view.selected = { kind: 'ribbon', id: r.id };
    this.onRefused(r.reason);
  }

  private cancelDrag(): void {
    delete this.press;
    delete this.view.drag;
    this.panning = false;
    this.carrying = false;
  }

  changeElves(ribbon: number, delta: 1 | -1): void {
    const r = this.game.command({ do: 'ribbonElves', ribbon, delta });
    if (!r.ok) this.onRefused(r.reason);
  }

  private wheel(e: WheelEvent): void {
    e.preventDefault();
    this.point(e);
    if (this.game.mode === 'play') {
      const { ribbon } = pick(this.game.state, this.view, this.pointer);
      if (ribbon !== undefined) {
        this.changeElves(ribbon, e.deltaY < 0 ? 1 : -1);
        return;
      }
    }
    const c = this.view.camera;
    this.onZoom();
    c.zoom = zoomTo(c.zoom, c.zoom * Math.exp(-e.deltaY * 0.001));
  }

  private key(e: KeyboardEvent, isDown: boolean): void {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (KEYS[e.code]) {
      if (isDown) this.held.add(e.code);
      else this.held.delete(e.code);
      if (!e.repeat) this.steer();
      if (this.game.mode === 'play') e.preventDefault();
      return;
    }
    if (!isDown || e.repeat) return;
    if (e.code === 'KeyP') this.onPause();
    if (e.code === 'KeyM') this.onMute();
    if (this.game.mode !== 'play') return;
    if (e.code === 'Escape') this.clear();
    if (e.code === 'KeyV') this.onWholeMap();
    if (e.code === 'KeyN') this.game.skip();
    if (e.code === 'KeyL') this.onLetter();
    if (e.code === 'Delete' || e.code === 'Backspace') this.removeSelected();
    const digit = /^(?:Digit|Numpad)([1-8])$/.exec(e.code);
    const kind = digit && this.game.state.available[Number(digit[1]) - 1];
    if (kind) this.startBuilding(kind);
  }

  private steer(): void {
    const dir = { x: 0, y: 0 };
    for (const k of this.held) {
      dir.x += KEYS[k].x;
      dir.y += KEYS[k].y;
    }
    if (dir.x || dir.y) this.pan = { x: 0, y: 0 };
    this.game.command({ do: 'moveSanta', dir });
  }
}
