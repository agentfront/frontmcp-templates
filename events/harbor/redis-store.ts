import type { Redis } from '@upstash/redis';

import { HARBOR_SECONDS, LETTERS_KEPT, type Store } from './store';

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

const arrivalsOf = (harbor: string) => `harbor:{${harbor}}:arrivals`;
const lettersOf = (harbor: string) => [`harbor:{${harbor}}:letters`, `harbor:{${harbor}}:letters-in-order`];
const sessionOf = (key: string) => `harbor:session:${key}`;

type Commands = Pick<Redis, 'eval' | 'hvals' | 'hset' | 'hdel' | 'del' | 'set' | 'exists'>;

/** For a deployment, where every request may run on another machine. */
export const redisStore = (redis: Commands): Store => ({
  arrivals: async (harbor) => ((await redis.hvals(arrivalsOf(harbor))) ?? []) as string[],
  arrive: async (harbor, ship, arrival) => Number(await redis.eval(ADD_ONCE_SCRIPT, [arrivalsOf(harbor)], [ship, arrival, HARBOR_SECONDS])) === 1,

  async updateArrival(harbor, ship, arrival) {
    await redis.hset(arrivalsOf(harbor), { [ship]: arrival });
  },

  async leave(harbor, ship) {
    await redis.hdel(arrivalsOf(harbor), ship);
  },

  keepLetter: async (harbor, id, letter) => Number(await redis.eval(KEEP_LETTER_SCRIPT, lettersOf(harbor), [id, letter, HARBOR_SECONDS, LETTERS_KEPT])) === 1,

  async letters(harbor) {
    const letters = (await redis.eval(LETTERS_SCRIPT, lettersOf(harbor), [])) as (string | null)[];
    return letters.filter((letter) => letter !== null).reverse();
  },

  async clear(harbor) {
    await redis.del(arrivalsOf(harbor), ...lettersOf(harbor));
  },

  async startSession(key, seconds) {
    await redis.set(sessionOf(key), 1, { ex: seconds });
  },

  hasSession: async (key) => (await redis.exists(sessionOf(key))) === 1,

  async endSession(key) {
    await redis.del(sessionOf(key));
  },
});
