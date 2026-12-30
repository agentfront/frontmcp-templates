/** Who stands in the scene. `guest` is the visitor of the page, and `baker` is the model. */
export type Figure = 'guest' | 'baker';

const PHONE = '<g transform="translate(9 -40)"><rect class="phone" y="-9" width="11" height="18" rx="2.500"/></g>';
const APRON = '<path class="apron" d="M-9 -44h18v30a9 9 0 0 1 -18 0z"/><path class="apron-string" d="M-9 -44l-2 -9M9 -44l2 -9"/>';
const HAT = '<path class="baker-hat" d="M-10 -84v-9a8 8 0 0 1 3 -15a9 9 0 0 1 15 1a8 8 0 0 1 2 14v9z"/>';

/** One person. The feet are at 0. */
export const person = (who: Figure) =>
  `<ellipse class="cast" cx="-6" cy="3" rx="22" ry="8"/><g class="figure of-${who}"><rect class="coat" x="-13" y="-62" width="26" height="60" rx="13"/><rect class="coat-shade" x="-13" y="-62" width="10" height="60" rx="5"/><circle class="head" cy="-76" r="12"/>${who === 'baker' ? APRON + HAT : PHONE}</g>`;
