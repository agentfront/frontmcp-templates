import type { HarbourView } from '@/lib/harbour-view';

import { modeOf } from './access';
import { openHarbour } from './harbour';
import { whatIsMissing } from './setup';

/** Everything the page needs to know about the harbour of this browser. */
export async function viewHarbour(id: string): Promise<HarbourView> {
  const harbour = openHarbour(id);
  const [arrivals = [], letters = []] = harbour ? await Promise.all([harbour.arrivals(), harbour.letters()]) : [];
  return { mode: modeOf(), missing: whatIsMissing(), arrivals, letters, now: Date.now() };
}
