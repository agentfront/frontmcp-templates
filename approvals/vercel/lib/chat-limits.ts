import { createHash } from 'node:crypto';

import type { Redis } from '@upstash/redis';

export interface Limit {
  scope: 'visitor' | 'everyone';
  max: number;
  seconds: number;
  label: string;
}

const MINUTE = 60;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** What the shared chat allows. Change the numbers here. */
export const LIMITS: Limit[] = [
  { scope: 'visitor', max: 4, seconds: MINUTE, label: '4 messages a minute' },
  { scope: 'visitor', max: 20, seconds: HOUR, label: '20 messages an hour' },
  { scope: 'visitor', max: 40, seconds: DAY, label: '40 messages a day' },
  { scope: 'visitor', max: 200, seconds: 30 * DAY, label: '200 messages in 30 days' },
  { scope: 'everyone', max: 30, seconds: MINUTE, label: '30 messages a minute from all visitors' },
  { scope: 'everyone', max: 120, seconds: HOUR, label: '120 messages an hour from all visitors' },
  { scope: 'everyone', max: 300, seconds: DAY, label: '300 messages a day from all visitors' },
];

export interface Counter {
  key: string;
  max: number;
  seconds: number;
}

/** Counts one message on every counter, or on none: returns the index of the first full counter, or -1. */
export type CountMessage = (counters: Counter[]) => Promise<number>;

const COUNT_SCRIPT = `
for i, key in ipairs(KEYS) do
  if tonumber(redis.call('GET', key) or '0') >= tonumber(ARGV[2 * i - 1]) then return i - 1 end
end
for i, key in ipairs(KEYS) do
  redis.call('INCR', key)
  redis.call('EXPIRE', key, ARGV[2 * i])
end
return -1`;

/** Projects on Vercel that share one store still count for themselves. */
export function countInRedis(redis: Pick<Redis, 'eval'>, project = process.env.VERCEL_PROJECT_ID): CountMessage {
  return (counters) =>
    redis.eval(
      COUNT_SCRIPT,
      counters.map(({ key }) => (project ? `${project}:${key}` : key)),
      counters.flatMap(({ max, seconds }) => [max, seconds]),
    ) as Promise<number>;
}

export interface ReachedLimit extends Limit {
  retryAfterSeconds: number;
}

/** Counts a visitor's message, or says which limit it reached and when that one starts again. */
export async function takeMessage(count: CountMessage, visitor: string, now = Date.now()): Promise<ReachedLimit | undefined> {
  const nowSeconds = Math.floor(now / 1000);
  const counters = LIMITS.map(({ scope, max, seconds }) => ({
    key: `chat:${scope === 'visitor' ? visitor : 'everyone'}:${seconds}:${Math.floor(nowSeconds / seconds)}`,
    max,
    seconds,
  }));
  const reached = LIMITS[await count(counters)];
  return reached && { ...reached, retryAfterSeconds: reached.seconds - (nowSeconds % reached.seconds) };
}

export function formatWait(seconds: number): string {
  const [size, unit] = seconds < MINUTE ? [1, 'second'] : seconds < HOUR ? [MINUTE, 'minute'] : seconds < DAY ? [HOUR, 'hour'] : [DAY, 'day'];
  const count = Math.ceil(seconds / size);
  return `${count} ${unit}${count === 1 ? '' : 's'}`;
}

/** One home or phone can use a whole /64 of IPv6 addresses, so they count as one visitor. */
export function networkOf(address: string): string {
  if (!address.includes(':')) return address;
  const [head = '', tail] = address.split('::');
  const start = head.split(':').filter(Boolean);
  const end = tail?.split(':').filter(Boolean) ?? [];
  const zeros = tail === undefined ? [] : Array<string>(Math.max(0, 8 - start.length - end.length)).fill('0');
  return [...start, ...zeros, ...end].slice(0, 4).join(':');
}

/** A visitor's id: a hash, so the store holds no readable address. */
export function visitorOf(request: Request): string {
  const address = networkOf(request.headers.get('x-real-ip') ?? 'local');
  return createHash('sha256').update(address).digest('hex').slice(0, 32);
}

/** The shared chat costs money, so it stays off until `SHARED_CHAT` is `on` and there is a store to count in. */
export function isSharedChatOn(env: NodeJS.ProcessEnv = process.env): boolean {
  return env.SHARED_CHAT === 'on' && Boolean(env.KV_REST_API_URL ?? env.UPSTASH_REDIS_REST_URL);
}

/** BotID runs only on Vercel. Elsewhere its script is missing, and would hold back every question. */
export const HAS_BOT_CHECK = Boolean(process.env.VERCEL);
