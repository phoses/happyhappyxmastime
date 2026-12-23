import './style.css';
import { BUILDINGS, type BuildableId } from '../data/buildings';
import type { ItemId, ToyId } from '../data/items';
import { BUILDING_NAMES, HINTS, itemName, REASONS, SOURCE_NAMES, TOUCH_HINTS, UI } from '../data/strings';
import { EVE_TICK, MONTHS, TICKS_PER_SECOND, WARNING_SECONDS } from '../data/tuning';
import type { Game } from '../game';
import { toScreen, worldToView } from '../render/iso';
import { ribbonTag, type View } from '../render/scene';
import { affordable } from '../sim/commands';
import { isDark } from '../sim/dread';
import { elvesOn, idleElves } from '../sim/elves';
import { factoryState, missingItems } from '../sim/factories';
import { dateAt, santaAway, seasonOf, yearOf } from '../sim/calendar';
import { building, count, nodeCenter, ofKind, type NodeRef, type ReasonId, type Vec } from '../sim/state';
import { available, carriable, delivered, ribbonItem, storehouse } from '../sim/stock';
import { button, byTouch, el, icon, type Child } from './dom';
import { STEPS, type Hint } from './hints';
import { dateText } from './screens';

export interface Actions {
  build(kind: BuildableId): void;
  pause(): void;
  elves(ribbon: number, delta: 1 | -1): void;
  remove(): void;
  blueprint(building: number, toy: ToyId): void;
  choose(item: ItemId): void;
  cancel(): void;
  wholeMap(): void;
  letter(): void;
  skip(): void;
}

export class Hud {
  private day = el('b');
  private year = el('span', 'year');
  private clock = el('small');
  /** One box for each month, filled one after another. */
  private months = MONTHS.map(() => el('i'));
  private calendar = el('div', 'paper calendar', this.year, this.day, el('div', 'months', ...this.months), this.clock);
  private skip: HTMLButtonElement;
  private wishes = el('div', 'paper wishes');
  private stock = el('div', 'paper stock');
  private builds = el('div', 'paper build');
  private toast = el('div', 'paper toast');
  private card = el('div', 'paper card');
  private hintBox = el('div', 'paper hint');
  private placing = el('div', 'paper placing');
  private cancel: HTMLButtonElement;
  private bars: HTMLElement[];
  private keys = { wishes: '', stock: '', card: '', builds: '' };
  private toastTimer = 0;
  choice?: { items: ItemId[]; at: Vec };

  constructor(root: HTMLElement, private game: Game, private act: Actions) {
    this.toast.setAttribute('role', 'status');
    const pause = button('❚❚', () => act.pause(), 'paper');
    pause.setAttribute('aria-label', UI.paused);
    // Phones have room for a short name, and no keys to tell about.
    const named = (long: string, short: string, key: string): HTMLElement =>
      el('span', '', el('span', 'long', long), el('span', 'short', short), el('span', 'key', ` (${key})`));
    const whole = button(named(UI.wholeMap, UI.map, 'V'), () => act.wholeMap(), 'paper');
    const letter = button(named(UI.letter, UI.letter, 'L'), () => act.letter(), 'paper');
    this.skip = button(UI.skip, () => act.skip(), 'paper skip');
    this.skip.title = UI.skipTip;
    this.cancel = button(`✕ ${UI.cancel}`, () => act.cancel(), 'paper cancel');
    this.bars = [
      el('div', 'top', el('div', 'time', this.calendar, this.skip), this.wishes, el('div', 'corner', letter, whole, pause)),
      el('div', 'bottom', el('div', 'hint-row', this.hintBox), this.stock, this.builds, this.placing, this.cancel),
    ];
    root.append(
      ...this.bars, this.toast, this.card,
    );
  }

  /** Changes whenever pictures may look different: another village, or a darker year. */
  private refreshBuilds(): void {
    const { available: kinds } = this.game.state;
    this.builds.classList.toggle('many', kinds.length > 4);
    this.refresh('builds', this.builds, kinds.join(), () => kinds.map((kind, i) => {
      const def = BUILDINGS[kind];
      const b = button(undefined, () => this.act.build(kind));
      b.dataset.kind = kind;
      b.title = `${BUILDING_NAMES[kind]} (${i + 1})`;
      const picture = kind === 'cabin' ? el('b', 'plus', '+2') : icon(def.recipe?.out ?? 'top', 32);
      b.append(picture, el('span', '', `${i + 1}. ${BUILDING_NAMES[kind]}`), el('small', '', ...(Object.entries(def.cost) as [ItemId, number][]).map(([item, n]) => el('span', '', icon(item, 18), `${n}`))));
      return b;
    }));
  }

  say(reason: ReasonId): void {
    this.shout(REASONS[reason]);
  }

  shout(text: string): void {
    this.toast.textContent = text;
    this.toast.classList.remove('show');
    void this.toast.offsetWidth;
    this.toast.classList.add('show');
    clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => this.toast.classList.remove('show'), 2600);
  }

  /** Rebuilds a part only when what it shows has changed. */
  private refresh(part: keyof Hud['keys'], host: HTMLElement, key: string, make: () => Child[]): void {
    if (this.keys[part] === key) return;
    this.keys[part] = key;
    host.replaceChildren(...(make().filter(Boolean) as Node[]));
  }

  update(view: View, hint: Hint | undefined): void {
    const s = this.game.state;
    const visible = ['letter', 'play', 'paused'].includes(this.game.mode);
    for (const b of this.bars) b.style.display = visible ? '' : 'none';
    this.hintBox.style.display = hint && this.game.mode === 'play' ? '' : 'none';
    if (hint) {
      const n = STEPS.indexOf(hint.id) + 1;
      this.hintBox.textContent = (n ? UI.step(n, STEPS.length) : '') + ((byTouch.matches && TOUCH_HINTS[hint.id]) || HINTS[hint.id]);
    }
    this.refreshBuilds();
    const season = seasonOf(s);
    const away = santaAway(s);
    const full = s.filled !== undefined;
    const left = Math.max(0, Math.ceil((EVE_TICK - season) / TICKS_PER_SECOND));
    this.year.textContent = this.game.tutorial ? UI.practice : UI.year(yearOf(s));
    this.day.textContent = dateText(season);
    this.clock.textContent = away ? '' : UI.countdown(`${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`);
    const { month } = dateAt(season);
    this.months.forEach((m, i) => { m.className = i + 1 < month ? 'gone' : i + 1 === month ? 'now' : ''; });
    this.calendar.classList.toggle('hurry', !away && !full && !this.game.skipping && left <= WARNING_SECONDS && this.game.mode === 'play');
    this.skip.style.display = this.game.tutorial ? 'none' : '';
    this.skip.disabled = away || this.game.mode !== 'play';
    this.skip.textContent = this.game.skipping ? UI.stopSkip : UI.skip;
    this.skip.classList.toggle('on', this.game.skipping || (full && !away));

    const sleigh = ofKind(s, 'sleigh')!;
    const goals = Object.entries(s.goal.minimums) as [ToyId, number][];
    const total = delivered(s);
    this.refresh('wishes', this.wishes, JSON.stringify([away, sleigh.input, s.goal]), () => (away ? [el('span', '', UI.away)] : [
      ...goals.map(([toy, n]) => {
        const have = count(sleigh.input, toy);
        return el('span', have >= n ? 'done' : '', icon(toy, 30), ` ${have}/${n}${have >= n ? ' ✓' : ''}`);
      }),
      el('span', total >= s.goal.total ? 'done' : '', `${UI.total} ${total}/${s.goal.total}${total >= s.goal.total ? ' ✓' : ''}`),
    ]));

    // Everything that some building here is made of.
    const materials = [...new Set(s.available.flatMap((k) => Object.keys(BUILDINGS[k].cost) as ItemId[]))];
    const have = materials.map((i) => available(storehouse(s), i));
    const idle = idleElves(s).length;
    this.refresh('stock', this.stock, `${materials.join()}/${have.join()}/${idle}/${s.elves.length}`, () => [
      el('div', '', `${UI.idle}: `, el('b', '', `${idle}`), ` / ${s.elves.length}`),
      el('div', 'materials', ...materials.map((item, i) => el('span', '', icon(item, 22), el('b', '', `${have[i]}`)))),
    ]);
    for (const b of this.builds.children as HTMLCollectionOf<HTMLButtonElement>) {
      const kind = b.dataset.kind as BuildableId;
      b.disabled = !affordable(s, kind);
      b.classList.toggle('on', view.ghost?.kind === kind);
      b.classList.toggle('hinted', hint?.build === kind);
    }
    this.cancel.style.display = view.ghost ? '' : 'none';
    this.bars[1].classList.toggle('busy', !!view.ghost);
    if (view.ghost) this.placing.textContent = UI.placing(BUILDING_NAMES[view.ghost.kind]);
    this.updateCard(view);
  }

  private updateCard(view: View): void {
    const s = this.game.state;
    const sel = view.selected;
    let at: Vec | undefined;
    let key = '';
    let make: () => Child[] = () => [];
    if (this.choice) {
      const { items } = this.choice;
      at = this.choice.at;
      key = `choice${items.join()}`;
      make = () => [el('h2', '', REASONS.chooseItem), el('div', 'row', ...items.map((i) => button(icon(i, 30), () => this.act.choose(i))))];
    } else if (sel?.kind === 'ribbon') {
      const r = s.ribbons.find((x) => x.id === sel.id);
      const tag = r && ribbonTag(s, r);
      if (r && tag) {
        at = tag;
        const n = elvesOn(s, r.id).length;
        const name = (n2: NodeRef): string => this.nameOf(n2);
        const item = ribbonItem(s, r);
        const needed = carriable(s, r.from, r.to).includes(item);
        key = `ribbon${r.id}/${n}/${r.wanted}/${item}/${needed}`;
        make = () => {
          const minus = button('−', () => this.act.elves(r.id, -1));
          const plus = button('+', () => this.act.elves(r.id, 1));
          minus.disabled = r.wanted === 0;
          minus.setAttribute('aria-label', 'Fewer elves');
          plus.setAttribute('aria-label', 'More elves');
          return [
            el('h2', '', icon(item), ` ${name(r.from)} → ${name(r.to)}`),
            el('div', 'row', `${UI.elves}:`, minus, el('b', '', `${n}`), plus),
            !needed && el('p', '', UI.notNeeded),
            button(UI.remove, () => this.act.remove()),
          ];
        };
      }
    } else if (sel?.kind === 'node') {
      const c = nodeCenter(s, sel.ref);
      const b = sel.ref.kind === 'building' ? building(s, sel.ref.id) : undefined;
      if (c) {
        at = toScreen(c.x, c.y);
        const state = b && factoryState(b);
        const status = !b ? UI.dragHint
          : state === 'building' ? UI.building
          : state === 'working' ? UI.working
          : state === 'haunted' ? UI.haunted
          : state === 'full' ? UI.full
          : state === 'hungry' ? UI.hungry(missingItems(b).map((i) => itemName(i)).join(' and '))
          : '';
        const recipe = b?.nextRecipe ?? b?.recipe;
        const dark = !!b && state !== 'haunted' && isDark(s, c);
        key = `node${dark}${sel.ref.kind}${sel.ref.id}/${status}/${JSON.stringify([b?.input, b?.output, recipe?.out])}`;
        make = () => [
          el('h2', '', this.nameOf(sel.ref)),
          recipe && el('div', 'row blueprint', ...(Object.entries(recipe.in) as [ItemId, number][]).flatMap(([i, n], k) => [k > 0 && '+', el('span', '', `${n} `, icon(i))]).filter(Boolean), '→', icon(recipe.out)),
          status !== '' && el('p', '', status),
          dark && el('p', '', b.kind === 'workshop' ? UI.darkWorkshop : UI.dark),
          b?.kind === 'storehouse' && el('div', 'row', ...(Object.entries(b.output) as [ItemId, number][]).map(([i, n]) => el('span', '', icon(i), ` ${n}`))),
          b?.kind === 'workshop' && s.toys.length > 1 && el('div', 'row', ...s.toys.map((t) => button(icon(t, 30), () => this.act.blueprint(b.id, t), recipe?.out === t ? 'on' : ''))),
          b && b.kind !== 'storehouse' && b.kind !== 'sleigh' && b.kind !== 'cabin' && button(UI.demolish, () => this.act.remove()),
        ];
      }
    }
    this.card.style.display = at ? 'grid' : 'none';
    if (!at) return;
    this.refresh('card', this.card, key, make);
    const p = worldToView(view.camera, view.width, view.height, at);
    const w = this.card.offsetWidth / 2 + 8;
    this.card.style.left = `${Math.max(w, Math.min(view.width - w, p.x))}px`;
    // Between the bars. A tall card on a low screen may cover the upper one, which matters less than the buttons below.
    const [top, bottom] = this.bars.map((b) => b.offsetHeight + 12);
    const lowest = view.height - this.card.offsetHeight - bottom - 20;
    this.card.style.top = `${Math.max(-8, Math.min(lowest, Math.max(Math.min(90, top), p.y)))}px`;
  }

  private nameOf(ref: NodeRef): string {
    const s = this.game.state;
    if (ref.kind === 'building') return BUILDING_NAMES[building(s, ref.id)!.kind];
    return SOURCE_NAMES[s.sources.find((x) => x.id === ref.id)!.item];
  }
}
