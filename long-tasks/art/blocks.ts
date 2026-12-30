import { box, onTop, place } from './iso';

const GLYPHS = {
  cache: 'M28 12a16 16 0 1 0 .1 0M28 19v9l7 4',
  remember: 'M18 13h20v30l-10-8-10 8z',
  approval: 'M19 37l14 2-6-27',
  codecall: 'M13 25l3 15 15 3M25 13l15 3 3 15',
  flags: 'M17 45V12h23l-7 8 7 8H17',
  handles: 'M12 17h32M12 28h32M12 39h17',
  openapi: 'M22 11c-8 0-5 6-5 10s-2 7-6 7c4 0 6 3 6 7s-3 10 5 10M34 11c8 0 5 6 5 10s2 7 6 7c-4 0-6 3-6 7s3 10-5 10',
  skills: 'M28 17c-6-4-12-4-17-3v26c5-1 11-1 17 3c6-4 12-4 17-3V14c-5-1-11-1-17 3v26',
  own: 'M17 17l22 22M39 17L17 39',
};

export type Glyph = keyof typeof GLYPHS;

const COLORS: Partial<Record<Glyph, string>> = { openapi: 'blue', skills: 'violet', own: 'panel' };

/** A cube with a sign on it, for one plugin or adapter. */
export function cube(glyph: Glyph): string {
  const color = COLORS[glyph] ?? 'teal';
  const sign = `<path class="glyph${color === 'panel' ? ' dark' : ''}" d="${GLYPHS[glyph]}"/>`;
  return box(56, 56, 22, color === 'panel' ? undefined : color) + onTop(22, sign);
}

/** The cube on its shadow, in a 112 by 88 drawing. */
export function block(glyph: Glyph): string {
  return `<ellipse class="ground" cy="26" rx="52" ry="15"/>${place([-28, -28], `<g class="lifts">${cube(glyph)}</g>`)}`;
}
