import type { ShowId } from '@/theater/shows';

import { SETS } from './sets';

/** Where the best part of each set is. */
const FROM: Record<ShowId, number> = { tempest: 72, dream: 82, hamlet: 126 };

export const POSTER_BOX = '0 0 112 78';

/** The set of a show as a small picture. */
export const poster = (show: ShowId) => `<g transform="translate(${-FROM[show]} -8)">${SETS[show].map(({ draw }) => draw).join('')}</g>`;
