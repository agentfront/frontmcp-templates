import type { Baked } from '../bakery/kitchen';
import { drawCroissant } from './croissant';
import { drawLoaf } from './loaf';

/** What came out of the oven, as SVG. The page and the widget use the same drawing. `id` keeps two of them on one page apart. */
export function drawBaked(baked: Baked, id: string): string {
  const draw = baked.kind === 'loaf' ? drawLoaf : drawCroissant;
  return `<svg viewBox="-190 -80 380 206" role="img" aria-label="${describe(baked)}">${draw(baked, id)}</svg>`;
}

/** What a baker says who looks at it. */
export function describe({ kind, crust, height, layers, butterLost, cracks }: Baked): string {
  const rise = height > 0.85 ? 'light and high' : height > 0.45 ? 'a little flat' : 'flat and heavy';
  const inside = kind === 'croissants' ? [`${layers} layers`] : [];
  const flaws = [butterLost > 0 && 'butter ran out', cracks > 0.3 && 'the crust is torn'].filter((flaw) => flaw !== false);
  return [`${kind === 'loaf' ? 'A' : ''} ${crust} ${kind}`.trim(), rise, ...inside, ...flaws].join(', ');
}
