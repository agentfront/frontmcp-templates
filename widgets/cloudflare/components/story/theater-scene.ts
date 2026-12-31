import { page, question, ticket } from '@/art/papers';
import { SPOTS } from '@/art/theater';
import type { SeatMap } from '@/theater/seat-map';

import { svg, tween } from './motion';

type Spot = readonly [left: number, top: number];

const PAPERS = { question, page, ticket };
const IDS_IN_LINE = 10;

/** Moves the drawing. It only shows what a request or an answer said. */
export class TheaterScene {
  constructor(private readonly drawing: SVGSVGElement) {}

  private find = (selector: string) => this.drawing.querySelector<SVGGElement>(selector)!;
  private seats = () => [...this.drawing.querySelectorAll<SVGGElement>('.audience .seat')];

  private mark(className: string, ids: string[]) {
    for (const seat of this.seats()) seat.classList.toggle(className, ids.includes(seat.dataset.seat!));
  }

  closeCurtain() {
    this.drawing.dataset.curtain = 'closed';
    this.light([]);
    this.mark('is-held', []);
    this.find('.sky').replaceChildren();
  }

  /** The audience sits where the server says that seats are taken, and the curtain lists the free ones. */
  showAsText({ showId, title, rows }: SeatMap) {
    const free = freeSeats(rows);
    this.drawing.dataset.show = showId;
    this.find('.marquee-text').textContent = title;
    this.mark('is-taken', takenSeats(rows));
    this.find('.iron-text').innerHTML = Array.from({ length: Math.ceil(free.length / IDS_IN_LINE) }, (_, line) => `<text x="9" y="${27 + line * 12.5}">${free.slice(line * IDS_IN_LINE, (line + 1) * IDS_IN_LINE).join(' ')}</text>`).join('');
    this.drawing.dataset.curtain = 'text';
  }

  openCurtain() {
    this.drawing.dataset.curtain = 'open';
  }

  seat({ rows }: Pick<SeatMap, 'rows'>) {
    this.mark('is-taken', takenSeats(rows));
  }

  /** A beam from the lamp on every seat that is picked. */
  light(ids: string[]) {
    this.mark('is-picked', ids);
    const [x, y] = SPOTS.lamp;
    this.find('.beams').innerHTML = ids
      .map((id) => SPOTS.seat(id))
      .map(([left, top]) => `<path class="beam" d="M${x + 12} ${y}L${left - 13} ${top}A13 6.500 0 0 0 ${left + 13} ${top}Z"/><ellipse class="pool-of-light" cx="${left}" cy="${top}" rx="13" ry="6.500"/>`)
      .join('');
  }

  hold(ids: string[]) {
    this.mark('is-held', ids);
  }

  ask = () => this.fly('question', SPOTS.chat, SPOTS.boxOffice);
  answer = () => this.fly('page', SPOTS.boxOffice, SPOTS.chat);
  sendTicket = () => this.fly('ticket', SPOTS.boxOffice, SPOTS.chat);

  private async fly(kind: keyof typeof PAPERS, from: Spot, to: Spot) {
    const paper = svg('flying', PAPERS[kind]());
    this.find('.sky').append(paper);
    await tween(850, (share, soft) => {
      if (!paper.isConnected) return false;
      const [left, top] = [from[0] + (to[0] - from[0]) * soft, from[1] + (to[1] - from[1]) * soft - Math.sin(soft * Math.PI) * 46];
      paper.setAttribute('transform', `translate(${left.toFixed(1)} ${top.toFixed(1)}) rotate(${((soft - 0.5) * 14).toFixed(1)}) scale(${(0.8 + Math.sin(share * Math.PI) * 0.35).toFixed(2)})`);
      return true;
    });
    paper.remove();
  }
}

const seatsWith = (mark: string) => (rows: string[]) => rows.flatMap((row, index) => [...row].flatMap((seat, number) => (seat === mark ? [`${'ABCDEFGH'[index]}${number + 1}`] : [])));
export const freeSeats = seatsWith('.');
export const takenSeats = seatsWith('x');
