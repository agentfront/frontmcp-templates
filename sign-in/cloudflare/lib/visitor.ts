import { createHash } from 'node:crypto';

/** One home or phone can use a whole /64 of IPv6 addresses, so they count as one visitor. */
export function networkOf(address: string): string {
  if (!address.includes(':')) return address;
  const [head = '', tail] = address.split('::');
  const start = head.split(':').filter(Boolean);
  const end = tail?.split(':').filter(Boolean) ?? [];
  const zeros = tail === undefined ? [] : Array<string>(Math.max(0, 8 - start.length - end.length)).fill('0');
  return [...start, ...zeros, ...end].slice(0, 4).join(':');
}

/** A visitor's id: a hash, so the store holds no readable address. Cloudflare writes this header itself, so a visitor can't choose it. */
export function visitorOf(request: Request): string {
  const address = networkOf(request.headers.get('cf-connecting-ip') ?? 'local');
  return createHash('sha256').update(address).digest('hex').slice(0, 32);
}
