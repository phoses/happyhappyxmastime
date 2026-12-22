import type { ToyId } from '../data/items';
import { ROAD_IDS, ROADS, type Road } from '../data/levels';
import { itemName, levelNews, ROAD_TEXT, UI } from '../data/strings';
import { mix, moodOf, toyStage } from '../mood';
import type { Game } from '../game';
import { calendarDay } from '../sim/result';
import { canChoose, nextLevel, type Save, type Settings } from '../save';
import { button, el, icon, type Child } from './dom';

export interface ScreenActions {
  openMap(): void;
  /** The page after level 1 where the player chooses between the two roads. */
  openChoice(): void;
  chooseRoad(road: Road): void;
  openLevel(index: number): void;
  start(): void;
  resume(): void;
  restart(): void;
  skipFlight(): void;
  change(s: Partial<Settings>): void;
}

/** Everything that covers the map: title, level map, wish letter, pause and the result. */
export class Screens {
  private veil = el('div', 'veil');
  private shown = '';

  constructor(root: HTMLElement, private game: Game, private save: () => Save, private flying: () => boolean, private act: ScreenActions) {
    root.append(this.veil);
  }

  update(): void {
    const { mode, levelIndex } = this.game;
    const flying = this.flying();
    const key = `${mode}/${levelIndex}/${flying}/${this.game.road}/${mode === 'map' && this.save().road}`;
    if (key === this.shown) return;
    this.shown = key;
    this.veil.style.display = mode === 'play' ? 'none' : 'grid';
    this.veil.classList.toggle('light', mode === 'title');
    this.veil.classList.toggle('scene', mode === 'over');
    this.veil.classList.toggle('flying', flying);
    if (flying) {
      const skip = button(UI.skip, () => this.act.skipFlight());
      this.veil.replaceChildren(skip);
      skip.focus();
      return;
    }
    if (mode === 'play') {
      this.veil.replaceChildren();
      return;
    }
    const page = { title: () => this.title(), map: () => this.map(), choice: () => this.choice(), letter: () => this.letter(), paused: () => this.paused(), over: () => this.over() }[mode]();
    page.setAttribute('role', 'dialog');
    this.veil.replaceChildren(page);
    page.querySelector<HTMLButtonElement>('button.main')?.focus();
  }

  private title(): HTMLElement {
    const colors = ['#D8412F', '#3F7D4E', '#8E3B7A', '#B87A45'];
    let i = 0;
    const word = el('h1', 'logo', ...UI.title.toUpperCase().split(' ').map((w) => el('span', 'word', ...[...w].map((c) => {
      const s = el('span', '', c);
      s.style.color = colors[i % colors.length];
      s.style.setProperty('--tilt', `${((i++ * 37) % 13) - 6}deg`);
      return s;
    }))));
    word.setAttribute('aria-label', UI.title);
    return el('div', 'title', word, el('div', 'paper motto', UI.motto), button(UI.play, () => this.act.openMap(), 'main'));
  }

  private map(): HTMLElement {
    const save = this.save();
    const road = save.road ?? 'christmas';
    const { unlocked, best: won } = save.roads[road];
    const next = nextLevel(save.roads[road]);
    const doors = ROADS[road].map((l, i) => {
      const best = won[l.id];
      const open = l.id <= unlocked;
      const inside: Child[] = open
        ? [el('div', 'toys', ...(Object.keys(l.minimums) as ToyId[]).map((t) => icon(t, 26, toyStage(moodOf(l.id, road))))), el('span', '', l.name), el('span', 'small-stars', best ? stars(best.stars) : UI.newDoor)]
        : [el('span', '', UI.locked)];
      const d = button(undefined, () => this.act.openLevel(i), `door${open ? ' open' : ''}${i === next ? ' main' : ''}`);
      d.append(el('b', '', `${l.id}`), ...(inside.filter(Boolean) as Node[]));
      d.disabled = !open;
      // The doors get darker towards the end of the corridor.
      if (open && l.id > 1 && road === 'nightmare') d.style.background = mix('#ffffff', '#9a86ad', moodOf(l.id, road));
      return d;
    });
    return el('div', 'paper letter wide', el('h1', '', UI.mapTitle), canChoose(save) && this.roads(road), el('div', 'doors', ...doors), this.settings());
  }

  /** Two tabs over the doors. */
  private roads(chosen: Road): HTMLElement {
    const tabs = ROAD_IDS.map((r) => {
      const b = button(`${ROAD_TEXT[r].name} · ${ROAD_TEXT[r].level.toLowerCase()}`, () => this.act.chooseRoad(r), `tab ${r}`);
      b.setAttribute('aria-pressed', `${r === chosen}`);
      return b;
    });
    const row = el('div', 'row tabs', ...tabs);
    row.setAttribute('role', 'group');
    row.setAttribute('aria-label', UI.roads);
    return row;
  }

  private choice(): HTMLElement {
    const cards = ROAD_IDS.map((r) => {
      const { name, level, about } = ROAD_TEXT[r];
      const b = button(undefined, () => this.act.chooseRoad(r), `road ${r}${r === 'christmas' ? ' main' : ''}`);
      const toys: ToyId[] = r === 'christmas' ? ['teddy', 'train', 'robot'] : ['teddy', 'spider', 'doll'];
      b.append(el('b', '', name), el('span', 'level', level), el('div', 'toys', ...toys.map((t) => icon(t, 54, r === 'christmas' ? 0 : 2))), ...about.map((t) => el('span', '', t)));
      return b;
    });
    return el('div', 'paper letter wide', el('h1', '', UI.choiceTitle), el('div', '', UI.choiceText), el('div', 'choices', ...cards));
  }

  private letter(): HTMLElement {
    const { state: s, level } = this.game;
    const goals = Object.entries(s.goal.minimums) as [ToyId, number][];
    return el('div', 'paper letter',
      el('h1', '', `${level.id}. ${level.name}`),
      el('div', '', UI.letterIntro),
      ...goals.map(([t, n]) => el('div', 'wish', icon(t, 36), ` ${n} ${itemName(t)}`)),
      goals.length > 1 && el('div', 'wish', UI.atLeast(s.goal.total)),
      el('ul', '', ...levelNews(level.id, this.game.road).map((t) => el('li', '', t))),
      el('div', 'row', button(UI.start, () => this.act.start(), 'main'), button(UI.toMap, () => this.act.openMap())),
    );
  }

  private paused(): HTMLElement {
    return el('div', 'paper letter',
      el('h1', '', UI.paused),
      el('div', 'row', button(UI.resume, () => this.act.resume(), 'main'), button(UI.retry, () => this.act.restart()), button(UI.toMap, () => this.act.openMap())),
      this.settings(),
    );
  }

  private settings(): HTMLElement {
    const s = this.save().settings;
    const slider = (name: string, key: 'music' | 'effects'): HTMLElement => {
      const i = el('input');
      Object.assign(i, { type: 'range', min: '0', max: '100', step: '5', value: `${Math.round(s[key] * 100)}` });
      i.oninput = () => this.act.change({ [key]: Number(i.value) / 100 });
      return el('label', '', el('span', '', name), i);
    };
    const calm = el('input');
    calm.type = 'checkbox';
    calm.checked = s.calm;
    calm.onchange = () => this.act.change({ calm: calm.checked });
    const box = el('fieldset', 'settings', el('legend', '', UI.settings), slider(UI.music, 'music'), slider(UI.effects, 'effects'), el('label', '', calm, UI.calm), el('small', '', UI.muteTip));
    return box;
  }

  private over(): HTMLElement {
    const { state: s, levelIndex, road } = this.game;
    const r = s.result!;
    const toMap = button(UI.toMap, () => this.act.openMap());
    if (!r.won) {
      return el('div', 'paper letter',
        el('h1', '', `24.12 · ${UI.lost}`),
        el('div', '', UI.lostText),
        ...r.missing.map((m) => el('div', 'wish', icon(m.toy, 36), ` ${UI.short(m.count, itemName(m.toy))}`)),
        r.missingTotal > 0 && r.missing.length === 0 && el('div', 'wish', UI.shortTotal(r.missingTotal)),
        el('div', 'row', button(UI.retry, () => this.act.restart(), 'main'), toMap),
      );
    }
    const onward = levelIndex + 1 < ROADS[road].length;
    // After the introduction comes the choice, not simply the next level.
    const forward = (): void => (levelIndex === 0 ? this.act.openChoice() : this.act.openLevel(levelIndex + 1));
    return el('div', 'paper letter',
      el('h1', '', `24.12 · ${UI.won}`),
      el('div', 'stars', stars(r.stars)),
      el('div', 'wish', UI.wonText(r.delivered)),
      r.secondsLeft > 0 && el('div', 'wish', UI.early(calendarDay(s.tick), `${Math.floor(r.secondsLeft / 60)}:${String(r.secondsLeft % 60).padStart(2, '0')}`)),
      !onward && el('div', 'wish', road === 'christmas' ? UI.allDoneChristmas : UI.allDone),
      el('div', 'row',
        onward && button(UI.next, forward, 'main'),
        button(UI.again, () => this.act.restart(), onward ? '' : 'main'),
        toMap),
    );
  }
}

const stars = (n: number): string => '★'.repeat(n) + '☆'.repeat(3 - n);
