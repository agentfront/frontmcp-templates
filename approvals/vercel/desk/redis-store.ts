import type { Redis } from '@upstash/redis';

import { LEDGERS_LISTED, secondsToKeep, type Store } from './store';

/** Compares and saves in one step, so two calls at the same moment can never both save. */
const SAVE_SCRIPT = `
if (redis.call('HGET', KEYS[1], ARGV[1]) or '') ~= ARGV[2] then return 0 end
redis.call('HSET', KEYS[1], ARGV[1], ARGV[3])
redis.call('ZADD', KEYS[2], ARGV[4], ARGV[1])
if ARGV[5] ~= '' then
  redis.call('EXPIRE', KEYS[1], ARGV[5])
  redis.call('EXPIRE', KEYS[2], ARGV[5])
end
return 1`;

const LIST_SCRIPT = `
local tickets = redis.call('ZREVRANGE', KEYS[2], 0, ARGV[1])
if #tickets == 0 then return {} end
return redis.call('HMGET', KEYS[1], unpack(tickets))`;

/** The ledgers of a desk, and the order in which they changed. */
const keysOf = (desk: string) => [`refunds:{${desk}}:ledgers`, `refunds:{${desk}}:changed`];

const sessionKeyOf = (key: string) => `refunds:session:${key}`;

/** For a deployment, where every request may run on another machine. */
export const redisStore = (redis: Pick<Redis, 'eval' | 'hget' | 'del' | 'set' | 'exists'>): Store => ({
  read: (desk, ticketId) => redis.hget<string>(keysOf(desk)[0]!, ticketId),

  async save(desk, ticketId, before, after) {
    const input = [ticketId, before ?? '', after, Date.now(), secondsToKeep(desk) ?? ''];
    return Number(await redis.eval(SAVE_SCRIPT, keysOf(desk), input)) === 1;
  },

  async list(desk) {
    const ledgers = (await redis.eval(LIST_SCRIPT, keysOf(desk), [LEDGERS_LISTED - 1])) as (string | null)[];
    return ledgers.filter((ledger) => ledger !== null);
  },

  async clear(desk) {
    await redis.del(...keysOf(desk));
  },

  async startSession(key, seconds) {
    await redis.set(sessionKeyOf(key), 1, { ex: seconds });
  },

  hasSession: async (key) => (await redis.exists(sessionKeyOf(key))) === 1,

  async endSession(key) {
    await redis.del(sessionKeyOf(key));
  },
});
