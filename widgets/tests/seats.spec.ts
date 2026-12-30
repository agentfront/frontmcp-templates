import { describe, expect, it } from 'vitest';

import { findSeat, findTogether, priceOf, SEATS, SEATS_IN_ROW, ROWS } from '@/theater/seats';
import { shows } from '@/theater/shows';

const all = new Set(SEATS.map(({ id }) => id));
const idsOf = (groups: { id: string }[][]) => groups.map((group) => group.map(({ id }) => id).join(' '));

describe('the hall', () => {
  it('has a plan of every show that fits it', () => {
    for (const { sold } of shows) {
      expect(sold).toHaveLength(ROWS.length);
      for (const row of sold) expect(row).toMatch(new RegExp(`^[x.]{${SEATS_IN_ROW}}$`));
    }
  });

  it('knows a seat by its number, however it is written', () => {
    expect(findSeat(' d6 ')?.id).toBe('D6');
    for (const wrong of ['', 'D', 'D0', 'D11', 'I1', 'D06', '6D', '__proto__', 'constructor']) expect(findSeat(wrong)).toBeUndefined();
  });

  it('prices a seat by its row', () => {
    expect(priceOf([findSeat('A1')!, findSeat('C1')!, findSeat('H1')!])).toBe(42_00 + 34_00 + 24_00);
  });
});

describe('seats next to each other', () => {
  it('finds them at the aisle, in front of the stage and in the middle', () => {
    expect(idsOf(findTogether(all, 2, 'aisle'))[0]).toMatch(/^[DE](4 [DE]5|6 [DE]7)$/);
    expect(idsOf(findTogether(all, 2, 'stage'))[0]).toMatch(/^A/);
    expect(idsOf(findTogether(all, 2, 'middle'))[0]).toMatch(/^[DE]/);
  });

  it('puts a group on both sides of the aisle only when it does not fit on one', () => {
    const pairs = idsOf(findTogether(all, 2));
    expect(pairs.some((pair) => /5 .6/.test(pair))).toBe(false);
    expect(findTogether(all, 6)[0]).toHaveLength(6);
  });

  it('names no seat twice, and none that is taken', () => {
    const free = new Set([...all].filter((id) => !id.startsWith('D')));
    const seats = findTogether(free, 3).flat();
    expect(new Set(seats).size).toBe(seats.length);
    expect(seats.every(({ id }) => free.has(id))).toBe(true);
  });

  it('finds nothing when there is nothing', () => {
    expect(findTogether(new Set(['A1', 'A3', 'B2']), 2)).toEqual([]);
  });
});
