import type { Redis } from '@upstash/redis';

import { HARBOUR_SECONDS, LETTERS_KEPT, type Store } from './store';

/** Adds an entry in one step, so the same ship or the same letter can never come twice. */
const ADD_ONCE_SCRIPT = `
local isNew = redis.call('HSETNX', KEYS[1], ARGV[1], ARGV[2])
redis.call('EXPIRE', KEYS[1], ARGV[3])
return isNew`;

/** The same for a letter, with the order they came in. The oldest make room. */
const KEEP_LETTER_SCRIPT = `
if redis.call('HSETNX', KEYS[1], ARGV[1], ARGV[2]) == 0 then return 0 end
redis.call('RPUSH', KEYS[2], ARGV[1])
if redis.call('LLEN', KEYS[2]) > tonumber(ARGV[4]) then redis.call('HDEL', KEYS[1], redis.call('LPOP', KEYS[2])) end
redis.call('EXPIRE', KEYS[1], ARGV[3])
redis.call('EXPIRE', KEYS[2], ARGV[3])
return 1`;

const LETTERS_SCRIPT = `
local ids = redis.call('LRANGE', KEYS[2], 0, -1)
if #ids == 0 then return {} end
return redis.call('HMGET', KEYS[1], unpack(ids))`;

const arrivalsOf = (harbour: string) => `harbour:{${harbour}}:arrivals`;
const lettersOf = (harbour: string) => [`harbour:{${harbour}}:letters`, `harbour:{${harbour}}:letters-in-order`];
const sessionOf = (key: string) => `harbour:session:${key}`;

type Commands = Pick<Redis, 'eval' | 'hvals' | 'hset' | 'hdel' | 'del' | 'set' | 'exists'>;

/** For a deployment, where every request may run on another machine. */
export const redisStore = (redis: Commands): Store => ({
  arrivals: async (harbour) => ((await redis.hvals(arrivalsOf(harbour))) ?? []) as string[],
  arrive: async (harbour, ship, arrival) => Number(await redis.eval(ADD_ONCE_SCRIPT, [arrivalsOf(harbour)], [ship, arrival, HARBOUR_SECONDS])) === 1,

  async updateArrival(harbour, ship, arrival) {
    await redis.hset(arrivalsOf(harbour), { [ship]: arrival });
  },

  async leave(harbour, ship) {
    await redis.hdel(arrivalsOf(harbour), ship);
  },

  keepLetter: async (harbour, id, letter) => Number(await redis.eval(KEEP_LETTER_SCRIPT, lettersOf(harbour), [id, letter, HARBOUR_SECONDS, LETTERS_KEPT])) === 1,

  async letters(harbour) {
    const letters = (await redis.eval(LETTERS_SCRIPT, lettersOf(harbour), [])) as (string | null)[];
    return letters.filter((letter) => letter !== null).reverse();
  },

  async clear(harbour) {
    await redis.del(arrivalsOf(harbour), ...lettersOf(harbour));
  },

  async startSession(key, seconds) {
    await redis.set(sessionOf(key), 1, { ex: seconds });
  },

  hasSession: async (key) => (await redis.exists(sessionOf(key))) === 1,

  async endSession(key) {
    await redis.del(sessionOf(key));
  },
});
