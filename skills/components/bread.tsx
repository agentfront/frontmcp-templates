import { drawBaked } from '@/art/baked';
import type { Baked } from '@/bakery/kitchen';

/** One bread, drawn from what the kitchen says about it. `id` keeps the colors of two breads apart. */
export const Bread = ({ baked, id, className = '' }: { baked: Baked; id: string; className?: string }) => (
  <div className={`bread ${className}`} dangerouslySetInnerHTML={{ __html: drawBaked(baked, id) }} />
);
