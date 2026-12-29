import { bird, letter } from '@/art/bird';

import { prefersStillness, svg, Traveller, tween } from './motion';

export type Spot = readonly [left: number, top: number];

const PACE = { speed: 330, push: 520 };
const SAMPLES = 60;

/** A line through the air: from one spot to another, over a hill of this height. */
class Arc {
  private readonly lengths: number[] = [0];

  constructor(
    private readonly from: Spot,
    private readonly to: Spot,
    private readonly rise: number,
  ) {
    for (let index = 1; index <= SAMPLES; index++) {
      const [before, here] = [this.on((index - 1) / SAMPLES), this.on(index / SAMPLES)];
      this.lengths.push(this.lengths.at(-1)! + Math.hypot(here[0] - before[0], here[1] - before[1]));
    }
  }

  get length() {
    return this.lengths.at(-1)!;
  }

  at(distance: number): Spot {
    const next = Math.max(1, this.lengths.findIndex((length) => length >= distance));
    const [before, after] = [this.lengths[next - 1]!, this.lengths[next]!];
    const share = after === before ? 0 : (distance - before) / (after - before);
    return this.on((next - 1 + Math.max(0, Math.min(1, share))) / SAMPLES);
  }

  private on(share: number): Spot {
    const [middleX, middleY] = [(this.from[0] + this.to[0]) / 2, Math.min(this.from[1], this.to[1]) - this.rise];
    const mix = (from: number, middle: number, to: number) => (1 - share) ** 2 * from + 2 * share * (1 - share) * middle + share ** 2 * to;
    return [mix(this.from[0], middleX, this.to[0]), mix(this.from[1], middleY, this.to[1])];
  }
}

/** A bird that brings a letter. It carries it under its feet. */
export class Bird {
  readonly element: SVGGElement;
  private readonly traveller = new Traveller(0, PACE);
  private arc?: Arc;
  private spot: Spot;

  constructor(
    scene: SVGSVGElement,
    private readonly nest: Spot,
    { isParrot = false } = {},
  ) {
    this.spot = nest;
    this.element = svg('g', `bird${isParrot ? ' parrot' : ''}`, `<g class="looks"><g transform="translate(0 21)">${letter()}</g>${bird()}</g>`);
    this.element.dataset.pose = 'sits';
    scene.querySelector('.sky')!.append(this.element);
    this.show();
  }

  async flyTo(spot: Spot, rise: number): Promise<void> {
    this.arc = new Arc(this.spot, spot, rise);
    this.element.dataset.pose = 'flies';
    // It looks where it goes
    this.element.querySelector('.looks')!.setAttribute('transform', spot[0] > this.spot[0] + 4 ? 'scale(-1 1)' : '');
    this.traveller.startOver();
    await this.traveller.goTo(this.arc.length);
  }

  async flyHome(): Promise<void> {
    const arc = this.flyTo(this.nest, 50);
    const mine = this.arc;
    await arc;
    if (this.arc !== mine) return;
    this.element.querySelector('.looks')!.setAttribute('transform', '');
    this.element.dataset.pose = 'sits';
  }

  take = (isForged = false) => {
    this.element.classList.add('has-letter');
    this.element.classList.toggle('is-forged', isForged);
  };

  drop = () => this.element.classList.remove('has-letter');

  move(milliseconds: number) {
    if (!this.arc || !this.traveller.isMoving) return;
    this.traveller.step(milliseconds);
    this.spot = this.arc.at(this.traveller.distance);
    this.show();
  }

  remove = () => this.element.remove();

  private show() {
    this.element.setAttribute('transform', `translate(${this.spot[0].toFixed(1)} ${this.spot[1].toFixed(1)})`);
  }
}

/** A letter without a bird. */
export class LooseLetter {
  private readonly element: SVGGElement;

  constructor(
    private readonly scene: SVGSVGElement,
    { isForged = false } = {},
  ) {
    this.element = svg('g', `loose${isForged ? ' is-forged' : ''}`, letter());
    scene.querySelector('.sky')!.append(this.element);
  }

  /** Comes out of the server, and gets its seal. */
  async rise([left, top]: Spot): Promise<void> {
    this.element.classList.add('unsealed');
    await tween(520, (share) => this.place(left, top + 58 * (1 - share), 0.3 + 0.8 * share));
    this.element.classList.replace('unsealed', 'sealed');
    await tween(420, () => undefined);
  }

  /** Slips into the phone. */
  async goIn([left, top]: Spot): Promise<void> {
    await tween(360, (share) => {
      this.place(left, top - 14 * (1 - share), 1 - 0.75 * share);
      this.element.style.opacity = String(Math.min(1, 2.4 - 2.4 * share));
    });
    this.remove();
  }

  /** Bounces off, turns over and over, and lands in the water. */
  async fall([fromX, fromY]: Spot, [toX, toY]: Spot): Promise<void> {
    await tween(1_150, (share) => {
      const height = 4 * 70 * share * (1 - share);
      this.place(fromX + (toX - fromX) * share, fromY + (toY - fromY) * share - height, 1, 380 * share);
    });
    this.splash([toX, toY]);
    await tween(700, (share) => {
      this.place(toX, toY + 9 * share, 1 - 0.25 * share, 380);
      this.element.style.opacity = String(1 - share);
    });
    this.remove();
  }

  remove = () => this.element.remove();

  private place(left: number, top: number, size: number, turn = 0) {
    this.element.setAttribute('transform', `translate(${left.toFixed(1)} ${top.toFixed(1)}) rotate(${turn.toFixed(1)}) scale(${size.toFixed(3)})`);
  }

  private splash([left, top]: Spot) {
    if (prefersStillness()) return;
    for (const size of ['small', 'large']) {
      const ring = svg('g', `splashes ${size}`, '<ellipse class="splash" rx="22" ry="11"/>');
      ring.setAttribute('transform', `translate(${left} ${top + 6})`);
      ring.firstElementChild!.addEventListener('animationend', () => ring.remove());
      this.scene.querySelector('.wakes')!.append(ring);
    }
  }
}
