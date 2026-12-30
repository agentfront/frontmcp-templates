import { connectInProcess } from '@/lib/server-tools';
import { orders } from '@/mcp/orders';

import { TownStory } from './town-story';
import type { Answer } from './use-story';

const STORY_ORDERS = orders.filter(({ id }) => ['1042', '1043', '1045'].includes(id));

/** The start of the page. To start without it, delete this folder and its two lines in `app/page.tsx`. */
export async function Story() {
  const client = await connectInProcess();
  try {
    const { structuredContent } = await client.callTool({ name: 'track_order', arguments: { id: STORY_ORDERS[0]!.id } });
    return <TownStory orders={STORY_ORDERS} first={structuredContent as Answer} />;
  } finally {
    await client.close();
  }
}
