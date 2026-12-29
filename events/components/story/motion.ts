export const prefersStillness = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Something newer took over the harbour. */
export class Superseded extends Error {}

/** Distances for each second, and how softly something starts and stops. */
export interface Pace {
  speed: number;
  push: number;
}

/** A slow frame moves things as far as this many milliseconds would, so nothing ever jumps. */
const LONGEST_FRAME = 40;
const HURRY = 1.7;

/** Something that goes along a line. `goTo` only changes where it goes, so a new order in the middle of the way needs no jump. */
export class Traveller {
  private speed = 0;
  private target: number;
  private hurry = 1;
  private arrived: () => void = () => undefined;
  /** False once it is where the last order sent it. */
  isMoving = false;

  constructor(
    public distance: number,
    private readonly pace: Pace,
  ) {
    this.target = distance;
  }

  /** Done when it is there, or when it got another order. */
  goTo(target: number, isInAHurry = false): Promise<void> {
    this.arrived();
    this.target = target;
    this.isMoving = true;
    this.hurry = isInAHurry ? HURRY : 1;
    if (prefersStillness()) this.distance = target;
    return new Promise((resolve) => {
      this.arrived = resolve;
    });
  }

  /** Starts a new line at its beginning, as fast as it was on the old one. */
  startOver() {
    this.distance = 0;
  }

  /** Goes on for one frame. */
  step(milliseconds: number) {
    const seconds = Math.min(milliseconds, LONGEST_FRAME) / 1_000;
    const [speed, push] = [this.pace.speed * this.hurry, this.pace.push * this.hurry];
    const gap = this.target - this.distance;
    if (Math.abs(gap) < 0.5 && Math.abs(this.speed) < push * 0.05) {
      this.speed = 0;
      this.distance = this.target;
      this.isMoving = false;
      this.arrived();
      return;
    }
    const wanted = Math.sign(gap) * Math.min(speed, Math.sqrt(1.7 * push * Math.abs(gap)));
    this.speed += Math.max(-push * seconds, Math.min(push * seconds, wanted - this.speed));
    this.distance += this.speed * seconds;
  }
}

const ease = (share: number) => share * share * (3 - 2 * share);

/** Draws one short movement, frame by frame. With reduced motion, only its end. */
export function tween(milliseconds: number, draw: (share: number) => void): Promise<void> {
  if (prefersStillness()) {
    draw(1);
    return Promise.resolve();
  }
  let done = 0;
  let last = performance.now();
  return new Promise((resolve) => {
    const step = (now: number) => {
      done = Math.min(1, done + Math.min(Math.max(0, now - last), LONGEST_FRAME) / milliseconds);
      last = now;
      draw(ease(done));
      if (done < 1) requestAnimationFrame(step);
      else resolve();
    };
    requestAnimationFrame(step);
  });
}

export const svg = <Name extends keyof SVGElementTagNameMap>(name: Name, className: string, content = '') => {
  const element = document.createElementNS('http://www.w3.org/2000/svg', name);
  element.setAttribute('class', className);
  element.innerHTML = content;
  return element;
};
