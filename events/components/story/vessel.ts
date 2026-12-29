import { PIER_DEPTH, WAITS_AT } from '@/art/harbour';
import type { Course } from '@/art/course';
import { project } from '@/art/iso';
import { drawShip, type Ship } from '@/art/ship';

import { prefersStillness, svg, Traveller, tween } from './motion';

/** On the water, distances for each second. */
const PACE = { speed: 128, push: 74 };
const WAKE_EVERY = 14;
const FADE = 80;

/** One ship on its way over the water. */
export class Vessel {
  private readonly element = svg('g', 'ship');
  private readonly tag: SVGGElement;
  private traveller = new Traveller(0, PACE);
  private seen = 1;
  private drawnAt = NaN;
  private wakeAt = 0;

  constructor(
    private readonly scene: SVGSVGElement,
    private readonly ship: Ship,
    private readonly course: Course,
    name: string,
    private readonly namedFrom = WAITS_AT + 8,
  ) {
    const width = name.length * 9.5 + 24;
    this.tag = svg('g', 'tag', `<g class="tag-size"><rect x="${-width / 2}" y="-28" width="${width}" height="27" rx="13.5"/><text y="-9">${name}</text></g>`);
    this.layer('ships').append(this.element);
    this.layer('tags').append(this.tag);
  }

  sailIn = () => this.traveller.goTo(this.course.length);
  sailToWaitingPlace = (isInAHurry = false) => this.traveller.goTo(WAITS_AT, isInAHurry);
  sailAway = () => this.traveller.goTo(0, true);

  /** Is gone, and can come again. */
  async vanish() {
    if (this.traveller.distance === 0) return;
    await tween(320, (share) => {
      this.seen = 1 - share;
      this.draw();
    });
    this.traveller = new Traveller(0, PACE);
    this.seen = 1;
    this.draw();
  }

  /** Puts the ship at its pier, as if it had been there before. */
  startAtPier() {
    this.traveller.distance = this.course.length;
    void this.traveller.goTo(this.course.length);
  }

  move(milliseconds: number, now: number) {
    this.traveller.step(milliseconds);
    if (this.traveller.distance !== this.drawnAt) this.draw();
    const bob = prefersStillness() ? 0 : Math.sin(now / 700 + this.course.length) * 1.3;
    this.element.setAttribute('transform', `translate(0 ${bob.toFixed(2)})`);
  }

  remove() {
    this.element.remove();
    this.tag.remove();
  }

  private layer = (name: string) => this.scene.querySelector<SVGGElement>(`.${name}`)!;

  private draw() {
    const { distance } = this.traveller;
    const pose = this.course.at(distance);
    this.element.innerHTML = drawShip(this.ship, pose);
    this.element.style.opacity = String(Math.min(1, distance / FADE) * this.seen);
    // While a ship waits outside, the question to the visitor stands where its name would be
    this.tag.style.opacity = String(Math.max(0, Math.min(1, (distance - this.namedFrom) / 40)) * this.seen);
    const layer = this.layer(pose.x + pose.y < PIER_DEPTH ? 'ships-behind' : 'ships');
    if (this.element.parentNode !== layer) layer.append(this.element);
    const [left, top] = project([pose.x, pose.y, this.ship.label]);
    this.tag.setAttribute('transform', `translate(${left} ${top})`);
    if (Math.abs(distance - this.wakeAt) > WAKE_EVERY) this.leaveWake();
    this.drawnAt = distance;
  }

  /** Two small waves that spread behind the ship. */
  private leaveWake() {
    const isFirst = Number.isNaN(this.drawnAt);
    this.wakeAt = this.traveller.distance;
    if (isFirst || prefersStillness()) return;
    const { x, y } = this.course.at(this.wakeAt - this.ship.length * 0.42);
    const wake = svg('ellipse', 'wake');
    const [left, top] = project([x, y]);
    wake.setAttribute('transform', `translate(${left} ${top})`);
    wake.setAttribute('rx', '17');
    wake.setAttribute('ry', '8.5');
    wake.addEventListener('animationend', () => wake.remove());
    this.layer('wakes').append(wake);
  }
}
