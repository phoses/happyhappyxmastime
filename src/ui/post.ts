import type { Stock, ToyId } from '../data/items';
import { itemName, UI, yearNews } from '../data/strings';
import type { Game } from '../game';
import { drawFlight, FLIGHT_SECONDS } from '../render/flight';
import type { View } from '../render/scene';
import { yearOf } from '../sim/calendar';
import { sum, type GameState, type Result } from '../sim/state';
import { button, el, icon, type Child } from './dom';

/** What is wished for, and what is new. The same words on the first morning and on every New Year. */
export function letterParts(s: GameState): Child[] {
  const goals = Object.entries(s.goal.minimums) as [ToyId, number][];
  const least = goals.reduce((a, [, n]) => a + n, 0);
  return [
    el('div', '', UI.letterIntro),
    el('div', 'wishlist', ...goals.map(([t, n]) => el('span', 'wish', icon(t, 32), ` ${n} ${itemName(t)}`))),
    goals.length > 1 && s.goal.total > least && el('div', 'wish', UI.atLeast(s.goal.total)),
    el('ul', '', ...yearNews(yearOf(s), s.road).map((t) => el('li', '', t))),
  ];
}

/** What the sleigh had to leave without. */
export const shortOf = (r: Result): HTMLElement =>
  el('div', 'missing', ...r.missing.map((m) => el('span', '', icon(m.toy, 24), ` ${UI.short(m.count, itemName(m.toy))}`)), r.missing.length === 0 && UI.shortTotal(r.missingTotal));

export const stars = (n: number): string => '★'.repeat(n) + '☆'.repeat(3 - n);

const CARD = { width: 236, height: 150 };
const CARD_STAYS = FLIGHT_SECONDS + 5;
/** On a small screen there is room for one thing at a time. */
const narrow = matchMedia('(max-width: 900px), (max-height: 500px)');

/** Post that arrives while the game goes on: the new list, and a postcard from Santa's flight. Nothing here stops the clock. */
export class Post {
  private letter = el('div', 'paper post news');
  private card = el('div', 'paper post postcard');
  private flight?: { toys: Stock; odd: Stock; since: number; g: CanvasRenderingContext2D };
  private reading = false;

  constructor(root: HTMLElement, private game: Game) {
    this.letter.setAttribute('role', 'region');
    this.letter.setAttribute('aria-label', UI.letter);
    this.card.setAttribute('role', 'status');
    root.append(this.letter, this.card);
  }

  /** Another village: old post does not belong here. */
  clear(): void {
    this.reading = false;
    delete this.flight;
  }

  read(): void {
    this.reading = true;
    this.letter.replaceChildren(
      el('h2', '', this.game.tutorial ? UI.practice : UI.year(yearOf(this.game.state))),
      el('div', 'pages', ...letterParts(this.game.state)),
      button(UI.gotIt, () => { this.reading = false; }),
    );
  }

  toggle(): void {
    if (this.reading) this.reading = false;
    else this.read();
  }

  christmas(year: number, toys: Stock, odd: Stock, r: Result, time: number): void {
    const picture = el('canvas');
    const dpr = Math.min(2, devicePixelRatio || 1);
    Object.assign(picture, { width: CARD.width * dpr, height: CARD.height * dpr });
    this.flight = { toys, odd, since: time, g: picture.getContext('2d')! };
    const close = button('✕', () => { delete this.flight; }, 'shut');
    close.setAttribute('aria-label', UI.close);
    this.card.replaceChildren(...([
      picture, close,
      el('h2', '', UI.christmasOf(year), ' ', el('span', 'stars', stars(r.stars))),
      el('div', '', UI.flown(r.toys, sum(odd))),
      el('div', '', r.full ? UI.fullList : UI.somebodyWaits),
      !r.full && shortOf(r),
    ].filter(Boolean) as Node[]));
  }

  /** Called every frame. */
  update(view: View): void {
    const visible = this.game.mode === 'play' || this.game.mode === 'paused';
    this.letter.style.display = visible && this.reading ? '' : 'none';
    if (this.flight && view.time - this.flight.since > CARD_STAYS) delete this.flight;
    this.card.style.display = visible && this.flight && !(this.reading && narrow.matches) ? '' : 'none';
    if (!visible || !this.flight) return;
    const { g, toys, odd, since } = this.flight;
    drawFlight(g, toys, odd, { ...CARD, dpr: g.canvas.width / CARD.width, time: view.time, still: view.still }, view.time - since);
  }
}
