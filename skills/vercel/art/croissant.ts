import type { Baked } from '../bakery/kitchen';
import { crustOf, round } from './crust';

const SEGMENTS = 7;

/** Draws a croissant from what became of it. `id` keeps the colors of two croissants on one page apart. */
export function drawCroissant({ brown, height, layers, butterLost, cracks }: Baked, id: string): string {
  const { light, middle, deep, line } = crustOf(brown);
  const puff = 0.62 + height * 0.38;
  const threads = Math.min(6, Math.round(Math.log(Math.max(1, layers)) / Math.log(3)) * 2);

  const segments = Array.from({ length: SEGMENTS }, (_, index) => {
    const place = index - (SEGMENTS - 1) / 2;
    const share = place / ((SEGMENTS - 1) / 2);
    const angle = share * 82;
    const turn = (angle * Math.PI) / 180;
    const thick = (58 * (1 - Math.abs(share) ** 2.2 * 0.66)) * puff;
    const wide = 40 * (1 - Math.abs(share) ** 2.4 * 0.5);
    const x = 122 * Math.sin(turn);
    const y = 92 - 82 * Math.cos(turn) - (puff - 0.62) * 26;
    return { order: Math.abs(place), svg: segment(x, y, angle * 0.8, wide, thick, Math.abs(share) === 1) };
  });

  function segment(x: number, y: number, angle: number, wide: number, thick: number, isHorn: boolean): string {
    const foot = isHorn ? 0.3 : 0.74;
    const outline = `M${round(-wide * foot)} ${round(thick * 0.9)}C${round(-wide * 1.12)} ${round(thick * 0.42)} ${round(-wide * 1.2)} ${round(-thick * 0.62)} ${round(-wide * 0.62)} ${round(-thick * 0.9)}C${round(-wide * 0.3)} ${round(-thick * 1.06)} ${round(wide * 0.3)} ${round(-thick * 1.06)} ${round(wide * 0.62)} ${round(-thick * 0.9)}C${round(wide * 1.2)} ${round(-thick * 0.62)} ${round(wide * 1.12)} ${round(thick * 0.42)} ${round(wide * foot)} ${round(thick * 0.9)}C${round(wide * foot * 0.4)} ${round(thick * 1.05)} ${round(-wide * foot * 0.4)} ${round(thick * 1.05)} ${round(-wide * foot)} ${round(thick * 0.9)}Z`;
    const flakes = Array.from({ length: threads }, (_, index) => {
      const side = ((index + 1) / (threads + 1)) * 2 - 1;
      const bend = side * wide * 0.96;
      return `<path d="M${round(bend * 0.66)} ${round(-thick * 0.88)}C${round(bend * 1.12)} ${round(-thick * 0.4)} ${round(bend * 1.1)} ${round(thick * 0.3)} ${round(bend * foot)} ${round(thick * 0.82)}" stroke="${line}" stroke-opacity="${index % 2 ? 0.2 : 0.42}" stroke-width="${index % 2 ? 1.2 : 1.8}"/>`;
    });
    const crack = cracks > 0.3 ? `<path d="M${round(-wide * 0.3)} ${round(-thick * 0.5)}l${round(wide * 0.3)} ${round(thick * 0.22)}l${round(-wide * 0.18)} ${round(thick * 0.24)}l${round(wide * 0.34)} ${round(thick * 0.3)}" stroke="${light}" stroke-width="${round(1 + cracks * 1.8)}"/>` : '';
    return `<g transform="translate(${round(x)} ${round(y)}) rotate(${round(angle)})" fill="none" stroke-linecap="round">
      <path d="${outline}" fill="url(#${id}-crust)" stroke="${line}" stroke-width="1.6"/>
      ${flakes.join('')}${crack}
      <path d="M${round(-wide * 0.3)} ${round(-thick * 0.8)}C${round(-wide * 0.66)} ${round(-thick * 0.74)} ${round(-wide * 0.78)} ${round(-thick * 0.36)} ${round(-wide * 0.7)} ${round(-thick * 0.02)}" stroke="#fff" stroke-opacity="${round(0.5 * (1 - brown * 0.8))}" stroke-width="${round(wide * 0.15)}"/>
    </g>`;
  }

  const butter = butterLost > 0 ? `<ellipse cx="6" cy="110" rx="${round(90 + butterLost * 70)}" ry="${round(10 + butterLost * 12)}" fill="#f6cf5a" fill-opacity="0.75"/><ellipse cx="-30" cy="116" rx="34" ry="4" fill="#fff" fill-opacity="0.5"/>` : '';
  return `<defs><linearGradient id="${id}-crust" x1="0.2" y1="0" x2="0.7" y2="1"><stop offset="0" stop-color="${light}"/><stop offset="0.42" stop-color="${middle}"/><stop offset="1" stop-color="${deep}"/></linearGradient></defs>
    <ellipse cx="0" cy="101" rx="158" ry="16" fill="#23272f" fill-opacity="0.13"/>${butter}
    ${segments.sort((one, two) => two.order - one.order).map(({ svg }) => svg).join('')}`;
}
