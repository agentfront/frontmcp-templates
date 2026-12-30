import type { HarborView } from '@/lib/harbor-view';

import { modeOf } from './access';
import { openHarbor } from './harbor';
import { whatIsMissing } from './setup';

/** Everything the page needs to know about the harbor of this browser. */
export async function viewHarbor(id: string): Promise<HarborView> {
  const harbor = openHarbor(id);
  const [arrivals = [], letters = []] = harbor ? await Promise.all([harbor.arrivals(), harbor.letters()]) : [];
  return { mode: modeOf(), missing: whatIsMissing(), arrivals, letters, now: Date.now() };
}
