import type { Baked } from '@/bakery/kitchen';

/** A bread in a few words, for a small label: its crust, and what went wrong. */
export function inShort({ kind, crust, butterLost, height, layers, cracks }: Baked): string {
  const flaws = [butterLost > 0 && 'butter ran out', height <= 0.85 && 'flat', cracks > 0.3 && 'torn'].filter((flaw) => flaw !== false);
  const inside = kind === 'croissants' ? [`${layers} layers`] : [];
  return [crust, ...(flaws.length ? flaws : inside)].join(', ');
}
