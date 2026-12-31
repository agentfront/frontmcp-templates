import { formatEuros } from '@/lib/money';
import { whenOf } from '@/theater/seat-map';
import { describeGroup, findTogether, SEATS, ZONES, type Seat } from '@/theater/seats';
import type { Show } from '@/theater/shows';

const MOST_TIPS = 3;

/** The answer in words, for the model and for an app that shows no widgets. A list of every free seat would help nobody. */
export function describeSeats(show: Show, free: ReadonlySet<string>, people: number, marked: Seat[]): string {
  const byPrice = ZONES.map(({ name, rows, cents }) => `${[...free].filter((id) => rows.includes(id[0]!)).length} ${name.toLowerCase()} (${formatEuros(cents)})`);
  const together = findTogether(free, people).slice(0, MOST_TIPS).map(describeGroup);
  return [
    `${show.title}, ${whenOf(show)}: ${free.size} of ${SEATS.length} seats are free, ${byPrice.join(', ')}.`,
    together.length > 0 ? `Best for ${people} together: ${together.join('; ')}.` : `There are no ${people} free seats next to each other.`,
    ...(marked.length > 0 ? [`Marked on the map: ${describeGroup(marked)}.`] : []),
  ].join(' ');
}
