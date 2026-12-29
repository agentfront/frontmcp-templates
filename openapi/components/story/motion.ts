import { craneAt, CROSSING, IDLE_COLUMN, TROLLEY } from '@/art/harbor';

export const prefersStillness = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

type Spot = readonly [number, number];
const move = ([x, y]: Spot, up = 0) => `translate(${x}px, ${y - up}px)`;

const [LIFT, HOOK_DOWN, CABLE_DOWN] = [30, 'translateY(28px)', 'scaleY(1.64)'];
const HOOK_UP = 'translateY(0)';

async function glide(element: Element | null, from: string, to: string, duration: number) {
  if (!element) return;
  const animation = element.animate([{ transform: from }, { transform: to }], { duration, easing: 'cubic-bezier(.45, 0, .25, 1)', fill: 'forwards' });
  await animation.finished.catch(() => undefined);
}

/** Where the crane was left, so the next ride starts there. */
const crane = { at: craneAt(IDLE_COLUMN) as Spot, trolley: [0, 0] as Spot };

const columnsOf = (scene: SVGSVGElement) => new Set((scene.dataset.tools ?? '').split(' ').filter(Boolean));

function place(scene: SVGSVGElement, index: number, isOnQuay: boolean) {
  const columns = columnsOf(scene);
  if (isOnQuay) columns.add(String(index));
  else columns.delete(String(index));
  scene.dataset.tools = [...columns].join(' ');
}

/** The crane takes a crate from the API to the quay, or back. */
export async function carry(scene: SVGSVGElement | null, index: number, isToQuay: boolean): Promise<void> {
  if (!scene) return;
  if (prefersStillness()) return place(scene, index, isToQuay);
  const find = (name: string) => scene.querySelector(name);
  const crate = find(`.tool-${index}`);
  const quay: Spot = [0, 0];
  const [from, to] = isToQuay ? [CROSSING, quay] : [quay, CROSSING];
  const [start, end] = isToQuay ? [TROLLEY.api, TROLLEY.quay] : [TROLLEY.quay, TROLLEY.api];
  const hook = (isDown: boolean) =>
    Promise.all([
      glide(find('.hook'), isDown ? HOOK_UP : HOOK_DOWN, isDown ? HOOK_DOWN : HOOK_UP, 200),
      glide(find('.cable'), isDown ? 'scaleY(1)' : CABLE_DOWN, isDown ? CABLE_DOWN : 'scaleY(1)', 200),
    ]);

  const column = craneAt(index);
  await Promise.all([glide(find('.crane-at'), move(crane.at), move(column), 420), glide(find('.trolley'), move(crane.trolley), move(start), 420)]);
  Object.assign(crane, { at: column, trolley: end });
  await hook(true);
  if (isToQuay) crate?.animate([{ transform: move(from) }], { fill: 'forwards' });
  place(scene, index, true);
  await Promise.all([hook(false), glide(crate, move(from), move(from, LIFT), 200)]);
  await Promise.all([glide(crate, move(from, LIFT), move(to, LIFT), 620), glide(find('.trolley'), move(start), move(end), 620)]);
  await Promise.all([hook(true), glide(crate, move(to, LIFT), move(to), 200)]);
  place(scene, index, isToQuay);
  crate?.getAnimations().forEach((animation) => animation.cancel());
  void hook(false);
}

const FLIGHT = 560;

/** Sends a dot along one of the dotted ways, or back along it. */
export function fly(scene: SVGSVGElement | null, way: 'ask' | 'call', isBack = false): Promise<void> {
  const arc = scene?.querySelector<SVGPathElement>(`.${way}-arc`);
  const dot = scene?.querySelector<SVGGElement>('.mover');
  if (!arc || !dot || prefersStillness()) return Promise.resolve();

  const length = arc.getTotalLength();
  const startedAt = performance.now();
  return new Promise((resolve) => {
    const step = (now: number) => {
      const share = Math.min(1, Math.max(0, (now - startedAt) / FLIGHT));
      const eased = share * share * (3 - 2 * share);
      const { x, y } = arc.getPointAtLength(length * (isBack ? 1 - eased : eased));
      dot.setAttribute('transform', `translate(${x} ${y})`);
      dot.style.opacity = share < 1 ? '1' : '0';
      if (share < 1) requestAnimationFrame(step);
      else resolve();
    };
    requestAnimationFrame(step);
  });
}
