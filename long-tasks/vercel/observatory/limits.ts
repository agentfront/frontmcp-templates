import { getWorld } from 'workflow/runtime';

import { readPages } from './pages';

const HOUR = 60 * 60 * 1000;

/** Every start reads this many runs, so a higher limit would make it slower. */
const MOST_AN_HOUR = 100;

function readLimit(setting: string | undefined): number {
  const limit = Number(setting || 60);
  if (Number.isInteger(limit) && limit >= 0 && limit <= MOST_AN_HOUR) return limit;
  throw new Error(`PICTURES_AN_HOUR must be a whole number from 0 to ${MOST_AN_HOUR}, not "${setting}".`);
}

/** Every picture costs the owner of this server about 66 events and 2.3 MB. */
export const LIMITS = { atWork: 10, anHour: readLimit(process.env.PICTURES_AN_HOUR) };

/** Which limit is reached, if any. The engine knows the runs of all instances. */
export async function findLimit(now = Date.now()): Promise<string | undefined> {
  const world = await getWorld();
  const newest = await readPages(
    (cursor) => world.runs.list({ pagination: { limit: MOST_AN_HOUR, sortOrder: 'desc', cursor }, resolveData: 'none' }),
    (runs) => runs.length >= MOST_AN_HOUR,
  );
  const ofThisHour = newest.filter(({ createdAt }) => now - createdAt.getTime() < HOUR);
  if (ofThisHour.length >= LIMITS.anHour) return `${LIMITS.anHour} pictures an hour`;
  const atWork = ofThisHour.filter(({ status }) => status === 'pending' || status === 'running');
  return atWork.length >= LIMITS.atWork ? `${LIMITS.atWork} pictures at the same time` : undefined;
}
