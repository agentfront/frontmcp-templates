export const prefersStillness = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Something newer took over the house. */
export class Superseded extends Error {}

export const pause = (milliseconds: number) => (prefersStillness() ? Promise.resolve() : new Promise<void>((resolve) => setTimeout(resolve, milliseconds)));

/** A slow frame moves things as far as this many milliseconds would, so nothing ever jumps. */
const LONGEST_FRAME = 40;

const ease = (share: number) => share * share * (3 - 2 * share);

/** Draws one short movement, frame by frame, until `draw` says to stop. With reduced motion, only its end. */
export function tween(milliseconds: number, draw: (share: number, soft: number) => boolean | void): Promise<void> {
  if (prefersStillness()) {
    draw(1, 1);
    return Promise.resolve();
  }
  let done = 0;
  let last = performance.now();
  return new Promise((resolve) => {
    const step = (now: number) => {
      done = Math.min(1, done + Math.min(Math.max(0, now - last), LONGEST_FRAME) / milliseconds);
      last = now;
      const isStopped = draw(done, ease(done)) === false;
      if (done < 1 && !isStopped) requestAnimationFrame(step);
      else resolve();
    };
    requestAnimationFrame(step);
  });
}

export const svg = (className: string, content = '') => {
  const element = document.createElementNS('http://www.w3.org/2000/svg', 'g');
  element.setAttribute('class', className);
  element.innerHTML = content;
  return element;
};
