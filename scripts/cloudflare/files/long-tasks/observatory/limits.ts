const MOST_AN_HOUR = 100;

function readLimit(setting: string | undefined): number {
  const limit = Number(setting || 60);
  if (Number.isInteger(limit) && limit >= 0 && limit <= MOST_AN_HOUR) return limit;
  throw new Error(`PICTURES_AN_HOUR must be a whole number from 0 to ${MOST_AN_HOUR}, not "${setting}".`);
}

/** Every picture costs the owner of this server about 27 steps and 0.6 MB. */
export const LIMITS = { atWork: 10, anHour: readLimit(process.env.PICTURES_AN_HOUR) };

/** Which limit is reached, if any. */
export function findLimit({ ofThisHour, atWork }: { ofThisHour: number; atWork: number }): string | undefined {
  if (ofThisHour >= LIMITS.anHour) return `${LIMITS.anHour} pictures an hour`;
  return atWork >= LIMITS.atWork ? `${LIMITS.atWork} pictures at the same time` : undefined;
}
