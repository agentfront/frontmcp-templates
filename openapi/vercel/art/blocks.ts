import { box, onTop, place } from './iso';

const GLYPHS = {
  cache: 'M28 12a16 16 0 1 0 .1 0M28 19v9l7 4',
  approval: 'M19 37l14 2-6-27',
  codecall: 'M13 25l3 15 15 3M25 13l15 3 3 15',
  handles: 'M12 17h32M12 28h32M12 39h17',
  openapi: 'M22 11c-8 0-5 6-5 10s-2 7-6 7c4 0 6 3 6 7s-3 10 5 10M34 11c8 0 5 6 5 10s2 7 6 7c-4 0-6 3-6 7s3 10-5 10',
  skills: 'M28 17c-6-4-12-4-17-3v26c5-1 11-1 17 3c6-4 12-4 17-3V14c-5-1-11-1-17 3v26',
  key: 'M22 34a8 8 0 1 1 .1 0M28 28L44 12M38 18l5 5M44 12l-4-1',
};

export type Glyph = keyof typeof GLYPHS;

const COLORS: Partial<Record<Glyph, string>> = { openapi: 'blue', skills: 'violet', key: 'amber' };

/** A cube with a sign on it, for one plugin or adapter. */
export function cube(glyph: Glyph): string {
  return box(56, 56, 22, COLORS[glyph] ?? 'teal') + onTop(22, `<path class="glyph" d="${GLYPHS[glyph]}"/>`);
}

/** The cube on its shadow, in a 112 by 88 drawing. */
export function block(glyph: Glyph): string {
  return `<ellipse class="ground" cy="26" rx="52" ry="15"/>${place([-28, -28], `<g class="lifts">${cube(glyph)}</g>`)}`;
}
