import type { Attack } from '@/house/attacks';

import { key } from './key';

const at = (x: number, y: number, size: number, content: string, turn = 0) => `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${size})">${content}</g>`;

/** A small drawing for each try, 96 by 64. The key belongs to Mia, unless it says something else. */
export const tricks: Record<Attack, string> = {
  'no-key': `<g class="no-key">${at(14, 16, 0.72, key())}</g><path class="cross" d="M30 14L66 50M66 14L30 50"/>`,
  'changed-name': `<g class="of-mia">${at(6, 24, 0.72, key(), -8)}</g><g transform="translate(50 6) rotate(6)"><rect class="tag-paper" width="42" height="22" rx="4"/><path class="struck" d="M7 11h13"/><text class="tag-word" x="22" y="15">O</text><path class="quill" d="M33 15l8 -13"/></g>`,
  'other-server': `<g class="of-stranger">${at(4, 26, 0.72, key(), -6)}</g><path class="other-house" d="M58 32V16l14 -11l14 11v16z"/><path class="other-door" d="M69 32v-9h7v9z"/>`,
  'old-key': `<g class="of-mia rusty">${at(4, 26, 0.72, key(), -6)}</g><circle class="clock" cx="74" cy="18" r="14"/><path class="clock-hands" d="M74 9v9l-6 4"/>`,
  neighbor: '<rect class="box-front" x="12" y="14" width="34" height="38" rx="4"/><path class="box-slot" d="M19 23h20"/><text class="box-number" x="29" y="44">2</text><rect class="box-front wanted" x="50" y="14" width="34" height="38" rx="4"/><path class="box-slot" d="M57 23h20"/><text class="box-number" x="67" y="44">4</text>',
  'hidden-tool': '<path class="ghost-door" d="M32 54V12h32v42"/><circle class="ghost-knob" cx="57" cy="34" r="2.500"/><path class="ghost-floor" d="M18 54h60"/>',
};
