/** What flies between the chat and the box office, each around its middle. */
export const question = () => '<g class="paper"><path class="bubble" d="M-17 -12h34a5 5 0 0 1 5 5v12a5 5 0 0 1 -5 5h-24l-8 7v-7h-2a5 5 0 0 1 -5 -5v-12a5 5 0 0 1 5 -5z"/><path class="bubble-line" d="M-13 -4h26M-13 3h16"/></g>';

const DOTS = Array.from({ length: 15 }, (_, index) => `<rect class="${[3, 7, 8].includes(index) ? 'dot-picked' : 'dot'}" x="${-15 + (index % 5) * 6.4}" y="${-3 + Math.floor(index / 5) * 6}" width="4.600" height="4.200" rx="1.200"/>`).join('');

/** The widget: a page with a stage and seats on it. */
export const page = () => `<g class="paper"><rect class="sheet" x="-21" y="-19" width="42" height="38" rx="4"/><path class="sheet-stage" d="M-15 -14h30v5q-15 6 -30 0z"/>${DOTS}</g>`;

export const ticket = () => '<g class="paper"><path class="ticket" d="M-22 -11h44v7a4 4 0 0 0 0 8v7h-44v-7a4 4 0 0 0 0 -8z"/><path class="ticket-line" d="M9 -8v16"/><path class="ticket-star" d="M-7 -7l2.200 4.600l5 .7l-3.600 3.500l.9 5l-4.500 -2.400l-4.500 2.400l.9 -5l-3.600 -3.500l5 -.7z"/></g>';
