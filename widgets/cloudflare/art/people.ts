/** Who stands in the scene. `guest` is the visitor of the page, and `clerk` works in the box office. */
export type Figure = 'guest' | 'clerk';

const PHONE = '<g transform="translate(9 -40)"><rect class="phone" y="-9" width="11" height="18" rx="2.500"/></g>';
const CAP = '<path class="cap" d="M-12 -80a12 9 0 0 1 24 0z"/><rect class="cap-band" x="-13" y="-81" width="26" height="4" rx="2"/>';

/** One person. The feet are at 0. */
export const person = (who: Figure) =>
  `<ellipse class="cast" cx="-6" cy="3" rx="22" ry="8"/><g class="figure of-${who}"><rect class="coat" x="-13" y="-62" width="26" height="60" rx="13"/><rect class="coat-shade" x="-13" y="-62" width="10" height="60" rx="5"/><circle class="head" cy="-76" r="12"/>${who === 'clerk' ? CAP : PHONE}</g>`;

const COATS = ['violet', 'blue', 'amber', 'teal', 'clay', 'grey'];
const HAIR = ['', '<circle class="head" cy="-32" r="2.800"/>', '', '<path class="hat" d="M-7 -27.500h14v-1.600h-3.500l-.6 -4.500h-5.800l-.6 4.500h-3.500z"/>', '', '<path class="scarf" d="M-5.600 -26a5.600 5.600 0 0 1 11.200 0v3h-11.200z"/>'];

/** Somebody in the audience, seen from behind, with the seat at 0. The same seat always has the same person. */
export function sitter(index: number): string {
  const [coat, hair] = [COATS[(index * 7) % COATS.length], HAIR[(index * 5 + 2) % HAIR.length]];
  return `<g class="sitter"><rect class="coat-${coat}" x="-6.500" y="-20" width="13" height="16" rx="6"/><circle class="head" cy="-25" r="5.200"/>${hair}</g>`;
}
