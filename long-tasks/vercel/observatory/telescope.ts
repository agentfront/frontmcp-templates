/** The page can ask for a quick telescope, so a visitor sees a whole picture in a minute. It changes nothing else. */
export const TELESCOPE_HEADER = 'x-telescope';

export interface Telescope {
  secondsBetween: number;
  failsAt?: number;
}

const NORMAL: Telescope = { secondsBetween: 10 };
const OTHERS = new Map<string, Telescope>([
  ['quick', { secondsBetween: 3 }],
  ['shaky', { secondsBetween: 3, failsAt: 3 }],
]);

export const telescopeFor = (headers: Headers): Telescope => OTHERS.get(headers.get(TELESCOPE_HEADER) ?? '') ?? NORMAL;
