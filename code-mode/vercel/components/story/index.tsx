import { fields } from '@/mcp/farm';

import { FarmStory } from './farm-story';

/** The start of the page. To start without it, delete this folder and its two lines in `app/page.tsx`. */
export function Story({ toolCount }: { toolCount: number }) {
  return <FarmStory toolCount={toolCount} plots={fields.map(({ id, name, crop }) => ({ id, name, crop }))} />;
}
