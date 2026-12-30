import type { Baked } from '../bakery/kitchen';
import { crustOf, round } from './crust';

/** Draws a round loaf from what became of it: flat when it had no time to rise, torn when the dough was dry. */
export function drawLoaf({ brown, height, cracks }: Baked, id: string): string {
  const { light, middle, deep, line } = crustOf(Math.min(1, brown + 0.08));
  const top = round(96 - (62 + height * 84));
  const side = 150 + (1 - height) * 14;
  const outline = `M${-side} 84C${-side - 6} ${round(top * 0.3 + 40)} -92 ${top} 0 ${top}C92 ${top} ${side + 6} ${round(top * 0.3 + 40)} ${side} 84C${side - 20} 106 ${-side + 20} 106 ${-side} 84Z`;
  const cuts = [-74, -26, 26, 74].map((x) => {
    const start = round(top + 14 + Math.abs(x) * 0.24);
    const end = round(start + 34 + height * 26);
    const lean = x * 0.5;
    return `<path d="M${x} ${start}C${round(x + lean * 0.5 - 14)} ${round((start * 2 + end) / 3)} ${round(x + lean - 14)} ${round((start + end * 2) / 3)} ${round(x + lean)} ${end}C${round(x + lean + 12)} ${round((start + end * 2) / 3)} ${round(x + lean * 0.5 + 14)} ${round((start * 2 + end) / 3)} ${x} ${start}Z" fill="${light}" stroke="${line}" stroke-width="1.4"/>`;
  });
  const tears = cracks > 0.3 ? `<path d="M-120 58l26 -10l14 16l30 -12l20 14l34 -10l22 12l30 -14" fill="none" stroke="${light}" stroke-width="${round(2 + cracks * 3)}" stroke-linejoin="round"/>` : '';
  const flour = [[-96, 0.5], [-52, 0.32], [0, 0.26], [50, 0.32], [98, 0.5]].map(([x, drop]) => `<ellipse cx="${x}" cy="${round(top + (84 - top) * drop! - 4)}" rx="15" ry="4" fill="#fff" fill-opacity="${round((1 - brown) * 0.7)}"/>`);
  return `<defs><linearGradient id="${id}-crust" x1="0.3" y1="0" x2="0.6" y2="1"><stop offset="0" stop-color="${light}"/><stop offset="0.35" stop-color="${middle}"/><stop offset="1" stop-color="${deep}"/></linearGradient></defs>
    <ellipse cx="0" cy="98" rx="172" ry="17" fill="#23272f" fill-opacity="0.13"/>
    <path d="${outline}" fill="url(#${id}-crust)" stroke="${line}" stroke-width="2"/>${cuts.join('')}${flour.join('')}${tears}`;
}
