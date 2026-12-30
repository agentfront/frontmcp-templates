import { listOperations } from '@/lib/api-operations';

import { HarborStory } from './harbor-story';

/** The start of the page. To start without it, delete this folder and its two lines in `app/page.tsx`. */
export function Story() {
  return <HarborStory operations={listOperations()} />;
}
