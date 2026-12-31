import type { CallToolResult, MCPClient } from '@ai-sdk/mcp';

import type { HeldSeats, SeatMap } from '@/theater/seat-map';

import { textOf } from './tool-info';

/** What a page could send that the server must not believe. Every one is a real request. */
export const TRICKS = [
  { id: 'price', name: 'Pay one euro', why: 'The tool has no input for a price. The server looks it up, so a page can’t make one up.' },
  { id: 'sold', name: 'Take a sold seat', why: 'The map on the page may be old or changed. The server looks again when it holds.' },
  { id: 'race', name: 'Two people, one seat', why: 'Both asked at the same moment. The store looks and holds in one step, so one gets it.' },
  { id: 'many', name: 'Ask for 500 seats', why: 'The limit is a rule of the server. The button of the page only repeats it.' },
  { id: 'code', name: 'Write HTML as a seat', why: 'A seat is looked up in a list. Whatever is not in it is refused, and is shown as text.' },
  { id: 'release', name: 'Give back a stranger’s seats', why: 'Only the code of a hold gives its seats back, and nobody else hears that code.' },
  { id: 'model', name: 'Call it without a page', why: 'An app that shows no widgets does not find the tool in its list, and can’t call it by its name.' },
] as const;

export type TrickId = (typeof TRICKS)[number]['id'];

/** One request, and what came back. */
export interface Sent {
  name: string;
  input: Record<string, unknown>;
  says: string;
  isRefused: boolean;
}

interface Apps {
  /** An app that shows widgets, and speaks for its page. */
  withWidgets: MCPClient;
  without: MCPClient;
}

const SHOW = 'hamlet';
const MANY = Array.from({ length: 500 }, (_, index) => `${'ABCDEFGH'[index % 8]}${(index % 10) + 1}`);

async function send(client: MCPClient, name: string, input: Record<string, unknown>): Promise<Sent & { hold?: HeldSeats['hold'] }> {
  let result: CallToolResult;
  try {
    result = await client.callTool({ name, arguments: { showId: SHOW, ...input } });
  } catch (error) {
    return { name, input, says: (error as Error).message.split('\n')[0]!, isRefused: true };
  }
  const news = result.structuredContent as HeldSeats | undefined;
  return { name, input, says: news?.summary ?? textOf(result), isRefused: Boolean(result.isError) || (name === 'hold_seats' && !news?.hold), hold: news?.hold };
}

/** The first seat with this mark on the newest map. */
async function findSeat(client: MCPClient, mark: string): Promise<string> {
  const { structuredContent } = await client.callTool({ name: 'show_seats', arguments: { showId: SHOW } });
  const { rows } = structuredContent as unknown as SeatMap;
  const row = rows.findLastIndex((seats) => seats.includes(mark));
  return `${'ABCDEFGH'[row]}${rows[row]!.indexOf(mark) + 1}`;
}

/** Plays a trick, and gives back what the server said. Seats that somebody really got are free again afterwards. */
export async function playTrick(id: TrickId, { withWidgets, without }: Apps): Promise<{ sent: Sent[]; isStopped: boolean }> {
  const hold = (seats: string[], extra = {}) => send(withWidgets, 'hold_seats', { seats, ...extra });
  const giveBack = (code?: string) => code && send(withWidgets, 'release_seats', { code });

  if (id === 'race') {
    const seat = await findSeat(withWidgets, '.');
    const sent = await Promise.all([hold([seat]), hold([seat])]);
    await Promise.all(sent.map((one) => giveBack(one.hold?.code)));
    return { sent, isStopped: sent.filter(({ isRefused }) => isRefused).length === 1 };
  }
  if (id === 'release') {
    const theirs = await hold([await findSeat(withWidgets, '.')]);
    const mine = await send(withWidgets, 'release_seats', { code: 'AAAA-AAAA' });
    await giveBack(theirs.hold?.code);
    return { sent: [mine], isStopped: mine.isRefused };
  }
  const only = await {
    price: async () => hold([await findSeat(withWidgets, '.')], { price: 1 }),
    sold: async () => hold([await findSeat(withWidgets, 'x')]),
    many: () => hold(MANY),
    code: () => hold(['<b>']),
    model: async () => send(without, 'hold_seats', { seats: [await findSeat(withWidgets, '.')] }),
  }[id]();
  return { sent: [only], isStopped: only.isRefused };
}
