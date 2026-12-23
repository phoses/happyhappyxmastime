import type { ToyId } from '../data/items';
import { ROAD_IDS, type Road } from '../data/years';
import { ROAD_TEXT, UI } from '../data/strings';
import { YEAR_TICKS } from '../data/tuning';
import type { Game } from '../game';
import type { Save, Settings } from '../save';
import { dateAt, yearOf } from '../sim/calendar';
import type { Village } from '../sim/village';
import { button, byTouch, el, icon } from './dom';
import { letterParts, shortOf } from './post';

export interface ScreenActions {
  /** Straight to the village, or to the choice of difficulty when there is none yet. */
  play(): void;
  choose(): void;
  /** To the village of this difficulty, or to empty snow. */
  openRoad(road: Road): void;
  openTutorial(): void;
  start(): void;
  resume(): void;
  /** Back to the first morning of the year that was lost. */
  again(): void;
  /** Back to the very beginning: empty snow and the first letter, or the start of the practice. */
  restart(): void;
  menu(): void;
  /** Forgets the village of this difficulty. */
  newVillage(road: Road): void;
  change(s: Partial<Settings>): void;
}

const yearIn = (v: Village): number => Math.floor(v.tick / YEAR_TICKS) + 1;
export const dateText = (season: number): string => {
  const { day, month } = dateAt(season);
  return `${day}.${month}.`;
};

/** Everything that covers the map: title, choice of difficulty, the first letter, pause, game over and the end of the practice. */
export class Screens {
  private veil = el('div', 'veil');
  private shown = '';

  constructor(root: HTMLElement, private game: Game, private save: () => Save, private act: ScreenActions) {
    root.append(this.veil);
  }

  update(): void {
    const { mode } = this.game;
    const { villages, road } = this.save();
    const key = `${mode}/${mode === 'title' || mode === 'choice' ? `${road}/${ROAD_IDS.map((r) => villages[r]?.tick).join()}` : ''}`;
    if (key === this.shown) return;
    this.shown = key;
    this.veil.style.display = mode === 'play' ? 'none' : 'grid';
    this.veil.classList.toggle('light', mode === 'title');
    if (mode === 'play') {
      this.veil.replaceChildren();
      return;
    }
    const page = { title: () => this.title(), choice: () => this.choice(), letter: () => this.letter(), paused: () => this.paused(), done: () => this.done(), over: () => this.over() }[mode]();
    page.setAttribute('role', 'dialog');
    this.veil.replaceChildren(page);
    page.querySelector<HTMLButtonElement>('button.main')?.focus({ preventScroll: true }); // a long letter should open at its top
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
    const { road, villages } = this.save();
    const mine = road && villages[road];
    return el('div', 'title', word, el('div', 'paper motto', UI.motto),
      button(mine ? UI.carryOn(ROAD_TEXT[road].name, yearIn(mine)) : UI.play, () => this.act.play(), 'main'),
      el('div', 'row', mine && button(UI.difficulty, () => this.act.choose()), button(UI.tutorial, () => this.act.openTutorial())));
  }

  private choice(): HTMLElement {
    const { villages, road } = this.save();
    const cards = ROAD_IDS.map((r) => {
      const { name, mood, about } = ROAD_TEXT[r];
      const b = button(undefined, () => this.act.openRoad(r), `road ${r}${r === (road ?? 'christmas') ? ' main' : ''}`);
      const toys: ToyId[] = r === 'christmas' ? ['teddy', 'train', 'robot'] : ['teddy', 'spider', 'doll'];
      const v = villages[r];
      b.append(el('b', '', name), el('span', 'mood', mood), el('div', 'toys', ...toys.map((t) => icon(t, 54, r === 'christmas' ? 0 : 2))), ...about.map((t) => el('span', '', t)),
        el('span', 'status', v ? UI.villageAt(yearIn(v), dateText(v.tick % YEAR_TICKS)) : UI.noVillage));
      return b;
    });
    return el('div', 'paper letter wide', el('h1', '', UI.choiceTitle), el('div', '', UI.choiceText), el('div', 'choices', ...cards),
      ...ROAD_IDS.map((r) => villages[r] && this.leaving(r, villages[r])),
      el('div', 'row', el('span', '', UI.newHere), button(UI.tutorial, () => this.act.openTutorial()), button(UI.back, () => this.act.menu())),
      this.settings());
  }

  /** The way back to empty snow, with a question in between. */
  private leaving(road: Road, v: Village): HTMLElement {
    const { name } = ROAD_TEXT[road];
    return this.asking(UI.newVillage(name), UI.newVillageSure(name, yearIn(v)), UI.newVillageYes, () => this.act.newVillage(road));
  }

  /** The same way back from inside the game. The practice has nothing to lose, so there it does not ask. */
  private restart(): HTMLElement {
    const { state } = this.game;
    if (!state.road) return el('div', 'row village', button(UI.restart, () => this.act.restart()));
    return this.asking(UI.restart, UI.restartSure(ROAD_TEXT[state.road].name, yearOf(state)), UI.restartYes, () => this.act.restart());
  }

  /** A button that asks before it does something for good. */
  private asking(label: string, question: string, yes: string, act: () => void): HTMLElement {
    const row = el('div', 'row village');
    const first = button(label, () => {
      row.replaceChildren(el('span', '', question), button(yes, act), button(UI.cancel, () => row.replaceChildren(first)));
    });
    row.append(first);
    return row;
  }

  private letter(): HTMLElement {
    return el('div', 'paper letter',
      el('h1', '', this.game.tutorial ? UI.tutorial : UI.year(1)),
      ...letterParts(this.game.state),
      el('div', 'row', button(UI.start, () => this.act.start(), 'main'), button(UI.menu, () => this.act.menu())),
    );
  }

  private paused(): HTMLElement {
    const { past } = this.game.state;
    const add = (n: (p: (typeof past)[number]) => number): number => past.reduce((a, p) => a + n(p), 0);
    return el('div', 'paper letter',
      el('h1', '', UI.paused),
      past.length > 0 && !this.game.tutorial && el('div', 'record', UI.record(past.filter((p) => p.stars > 0).length, past.length, add((p) => p.stars), add((p) => p.toys))),
      el('div', 'row', button(UI.resume, () => this.act.resume(), 'main'), button(UI.menu, () => this.act.menu())),
      this.restart(),
      this.settings(),
    );
  }

  private done(): HTMLElement {
    return el('div', 'paper letter',
      el('h1', '', UI.practiceDone),
      el('div', 'wish', UI.practiceText),
      el('div', 'row', button(UI.toGame, () => this.act.play(), 'main'), button(UI.menu, () => this.act.menu())),
    );
  }

  private over(): HTMLElement {
    const { lost, state } = this.game;
    const year = yearOf(state);
    return el('div', 'paper letter over',
      el('h1', '', UI.gameOver),
      el('div', 'wish', UI.gameOverText(year)),
      lost && el('div', '', UI.somebodyWaits),
      lost && shortOf(lost),
      el('div', 'row', button(UI.yearAgain(year), () => this.act.again(), 'main'), button(UI.menu, () => this.act.menu())),
      // In year 1, starting the year again is already the very beginning.
      year > 1 && this.restart(),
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
    return el('fieldset', 'settings', el('legend', '', UI.settings), slider(UI.music, 'music'), slider(UI.effects, 'effects'), el('label', '', calm, UI.calm), !byTouch.matches && el('small', '', UI.muteTip));
  }
}
