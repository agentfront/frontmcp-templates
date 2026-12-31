import { useState } from 'react';

import { demoPeople } from '@/house/demo-people';

import type { Holder } from './house-view';
import { useMyHouse } from './my-house';

/** The person a part of the page speaks as: the one chosen here, or else the one in the house above. */
export function useHolder(): [Holder, (holder: Holder) => void] {
  const { view, chosen } = useMyHouse();
  const [picked, pick] = useState<Holder>();
  const first = view?.mode === 'provider' ? 'me' : demoPeople[0].id;
  return [picked ?? chosen ?? first, pick];
}
