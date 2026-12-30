/** Who can stand at the door. `me` is a visitor who signed in at a real provider. */
export type Figure = 'mia' | 'theo' | 'olive' | 'me' | 'stranger';

const PHONE = '<g transform="translate(9 -40)"><rect class="phone" x="0" y="-9" width="11" height="18" rx="2.500"/></g>';

/** What makes each of them easy to tell apart, also without color. */
const LOOKS: Record<Figure, string> = {
  mia: '<circle class="head" cx="-3" cy="-91" r="6.500"/><path class="band" d="M-11.500 -80Q0 -87 11.500 -80"/>',
  theo: '<path class="cap" d="M-12.500 -78a12.500 12.500 0 0 1 25 0z"/><path class="cap" d="M8 -79.500h12a2 2 0 0 1 0 4H6z"/>',
  olive: '<path class="scarf" d="M-13 -74a13 13 0 0 1 26 0q-13 -9 -26 0z"/><path class="scarf" d="M-11 -73l-9 5l8 3z"/>',
  me: '',
  stranger: '<path class="hat" d="M-20 -80h40v3.500h-40z"/><path class="hat" d="M-10.500 -80l2 -13h17l2 13z"/><path class="collar" d="M-13 -56l13 8l13 -8v-7h-26z"/>',
};

const KEYS = '<g class="key-ring" transform="translate(-14 -34)"><circle r="5"/><path d="M-1 5l-3 11M2 5l1 12M4 3l7 8"/></g>';

/** One person, with a phone. The feet are at 0. */
export const person = (who: Figure) =>
  `<ellipse class="cast" cx="-6" cy="3" rx="22" ry="8"/><g class="figure of-${who}"><rect class="coat" x="-13" y="-62" width="26" height="60" rx="13"/><rect class="coat-shade" x="-13" y="-62" width="10" height="60" rx="5"/><circle class="head" cy="-76" r="12"/>${LOOKS[who]}${who === 'olive' ? KEYS : ''}${who === 'stranger' ? '' : PHONE}</g>`;

/** Head and shoulders, in a 48 by 48 drawing. */
export const portrait = (who: Figure) =>
  `<circle class="portrait-back of-${who}" cx="24" cy="24" r="24"/><clipPath id="portrait-${who}"><circle cx="24" cy="24" r="24"/></clipPath><g clip-path="url(#portrait-${who})"><g class="of-${who}" transform="translate(24 96) scale(.93)"><rect class="coat" x="-20" y="-60" width="40" height="60" rx="18"/><circle class="head" cy="-76" r="12"/>${LOOKS[who]}</g></g>`;
