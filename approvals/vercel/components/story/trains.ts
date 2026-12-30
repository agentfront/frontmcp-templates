import { STOPS, TRACKS, visibleIn, type Way } from '@/art/railway';
import { drawVehicle, locomotive, wagon, type Vehicle } from '@/art/train';
import { project } from '@/art/iso';

const prefersStillness = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Distances on the ground for each second. A train speeds up and brakes softly, and keeps one speed in between. */
const SPEED = 215;
const PUSH = 300;
const HURRY = 1.7;
/** A slow frame moves a train as far as this many milliseconds would, so it never jumps. */
const LONGEST_FRAME = 40;
const STEAM_EVERY = { moving: 170, standing: 1_100 };

interface Load {
  color: string;
  /** Coins on every wagon, pile by pile. */
  piles: number[][];
  label: string;
}

const svg = <Name extends keyof SVGElementTagNameMap>(name: Name, className: string) => {
  const element = document.createElementNS('http://www.w3.org/2000/svg', name);
  element.setAttribute('class', className);
  return element;
};

/** One train. `driveTo` only changes where it goes, so a new order in the middle of the way needs no jump. */
export class Train {
  way: Way = 'asks';
  front = STOPS.home;
  private speed = 0;
  private target = STOPS.home;
  private hurry = 1;
  private arrived: () => void = () => undefined;
  private watched?: { distance: number; pass: () => void };
  private isDrawn = false;
  private lastSteam = 0;
  readonly length: number;
  readonly wagons: { vehicle: Vehicle; element: SVGGElement; depth: number }[];
  private readonly tag = svg('g', 'tag');

  constructor(
    private readonly scene: SVGSVGElement,
    { color, piles, label }: Load,
  ) {
    const vehicles = [locomotive(color), ...piles.map((coins) => wagon(color, coins))];
    this.wagons = vehicles.map((vehicle) => ({ vehicle, element: svg('g', 'wagon'), depth: 0 }));
    this.length = vehicles.reduce((total, { length }) => total + length, 0);
    const width = label.length * 10 + 22;
    this.tag.innerHTML = `<g class="tag-size"><rect x="${-width / 2}" y="-30" width="${width}" height="28" rx="14"/><text y="-10">${label}</text></g>`;
    scene.querySelector('.tags')?.append(this.tag);
  }

  /** Sends the train to a place on its way. It is done when the train stands there, or got another order. */
  driveTo(target: number, { inAHurry = false } = {}): Promise<void> {
    this.arrived();
    this.target = target;
    this.hurry = inAHurry ? HURRY : 1;
    if (prefersStillness()) this.front = target;
    this.isDrawn = false;
    return new Promise((resolve) => {
      this.arrived = resolve;
    });
  }

  leaveThroughOffice = (way: Way) => {
    this.way = way;
    return this.driveTo(STOPS.office(way, this.length));
  };

  goHome = (inAHurry = false) => this.driveTo(STOPS.home, { inAHurry });

  /** Done when the front of the train is past this place. */
  passes = (distance: number) =>
    new Promise<void>((resolve) => {
      this.watched = { distance, pass: resolve };
    });

  /** Goes on for one frame, and draws the train when it moved. */
  move(milliseconds: number, now: number) {
    const seconds = Math.min(milliseconds, LONGEST_FRAME) / 1_000;
    const gap = this.target - this.front;
    if (Math.abs(gap) > 0.4 || Math.abs(this.speed) > 8) {
      const fastest = SPEED * this.hurry;
      const wanted = Math.sign(gap) * Math.min(fastest, Math.sqrt(1.7 * PUSH * this.hurry * Math.abs(gap)));
      const push = PUSH * this.hurry * seconds;
      this.speed += Math.max(-push, Math.min(push, wanted - this.speed));
      this.front += this.speed * seconds;
      this.isDrawn = false;
    } else {
      this.speed = 0;
    }
    if (!this.isDrawn) this.draw();
    this.steam(now);
    if (this.watched && this.front > this.watched.distance) this.watched.pass();
    if (this.speed === 0) this.arrived();
  }

  remove() {
    for (const { element } of this.wagons) element.remove();
    this.tag.remove();
  }

  private draw() {
    this.isDrawn = true;
    let front = this.front;
    for (const wagonAt of this.wagons) {
      const { vehicle, element } = wagonAt;
      const pose = TRACKS[this.way].at(front - vehicle.length / 2);
      element.innerHTML = drawVehicle(vehicle, pose);
      element.setAttribute('clip-path', visibleIn(this.way, front, vehicle.length));
      wagonAt.depth = pose.x + pose.y;
      front -= vehicle.length;
    }
    const { vehicle: last } = this.wagons.at(-1)!;
    const middle = TRACKS[this.way].at(this.front - this.length + last.length / 2);
    const [left, top] = project([middle.x, middle.y, last.height + 12]);
    this.tag.setAttribute('transform', `translate(${left.toFixed(1)} ${top.toFixed(1)})`);
    const isOnItsWay = this.front > STOPS.home + this.length * 0.75 && this.front < STOPS.office(this.way, 0);
    this.tag.classList.toggle('is-shown', isOnItsWay);
  }

  private steam(now: number) {
    const isInside = this.front < STOPS.home + 40 || this.front > STOPS.office(this.way, 0) - 10;
    const every = this.speed === 0 ? STEAM_EVERY.standing : STEAM_EVERY.moving;
    if (isInside || now - this.lastSteam < every || prefersStillness()) return;
    this.lastSteam = now;
    const { x, y } = TRACKS[this.way].at(this.front - 12);
    const [left, top] = project([x, y, 50]);
    const puff = svg('circle', 'steam');
    puff.setAttribute('cx', String(left));
    puff.setAttribute('cy', String(top));
    puff.setAttribute('r', '6');
    puff.addEventListener('animationend', () => puff.remove());
    this.scene.querySelector('.tags')?.prepend(puff);
  }
}

/** Every train on the railway, and the one clock that moves them all. */
export class TrainYard {
  readonly trains = new Set<Train>();
  private frame = 0;
  private last = 0;

  constructor(private readonly scene: SVGSVGElement) {}

  add(load: Load): Train {
    const train = new Train(this.scene, load);
    this.trains.add(train);
    this.scene.querySelector('.trains')?.append(...train.wagons.map(({ element }) => element));
    if (!this.frame) {
      this.last = performance.now();
      this.frame = requestAnimationFrame(this.step);
    }
    return train;
  }

  remove(train: Train) {
    train.remove();
    this.trains.delete(train);
  }

  stop() {
    cancelAnimationFrame(this.frame);
    this.frame = 0;
    for (const train of this.trains) this.remove(train);
  }

  private readonly step = (now: number) => {
    for (const train of this.trains) train.move(now - this.last, now);
    this.last = now;
    this.sort();
    this.frame = this.trains.size > 0 ? requestAnimationFrame(this.step) : 0;
  };

  /** What is nearer to the visitor is drawn later. */
  private sort() {
    const layer = this.scene.querySelector('.trains');
    const wagons = [...this.trains].flatMap((train) => train.wagons).sort((one, other) => one.depth - other.depth);
    if (wagons.some(({ element }, index) => layer?.children[index] !== element)) layer?.replaceChildren(...wagons.map(({ element }) => element));
  }
}
