import type { Letter } from './harbour-view';

/** A letter about a ship, in one sentence. */
export const tellArrival = ({ data: { ship, cargo, pier } }: Pick<Letter, 'data'>) => `The ${String(ship)} is at pier ${String(pier)}, with ${String(cargo)}.`;

/** From the moment it happened to the moment the letter was here. */
export function timeToArrive({ happenedAt, receivedAt }: Letter): string {
  const milliseconds = Math.max(1, receivedAt - happenedAt);
  return milliseconds < 1_000 ? `${milliseconds}\u00a0ms` : `${(milliseconds / 1_000).toFixed(1)}\u00a0s`;
}

export const timeOf = (moment: number) => new Date(moment).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
