import type { Redis } from '@upstash/redis';

import type { Store } from './store';

/** A held seat is one field: its code, and when the hold ends by the clock of Redis. */
const NOW = `
local clock = redis.call('TIME')
local now = clock[1] * 1000 + math.floor(clock[2] / 1000)
local function codeOf(value)
  local code, endsAt = string.match(value or '', '^(.-) (%d+)$')
  if code and tonumber(endsAt) > now then return code end
end`;

/** Looks and holds in one step, so two people can never both get a seat. */
const HOLD_SCRIPT = `${NOW}
local taken = {}
for i = 3, #ARGV do
  if codeOf(redis.call('HGET', KEYS[1], ARGV[i])) then table.insert(taken, ARGV[i]) end
end
if #taken > 0 then return taken end
for i = 3, #ARGV do
  redis.call('HSET', KEYS[1], ARGV[i], ARGV[1] .. ' ' .. string.format('%d', now + ARGV[2]))
end
redis.call('PEXPIRE', KEYS[1], ARGV[2])
return {}`;

const HELD_SCRIPT = `${NOW}
local all, held = redis.call('HGETALL', KEYS[1]), {}
for i = 1, #all, 2 do
  if codeOf(all[i + 1]) then table.insert(held, all[i]) end
end
return held`;

const RELEASE_SCRIPT = `${NOW}
local all, released = redis.call('HGETALL', KEYS[1]), {}
for i = 1, #all, 2 do
  if codeOf(all[i + 1]) == ARGV[1] then
    redis.call('HDEL', KEYS[1], all[i])
    table.insert(released, all[i])
  end
end
return released`;

const keyOf = (shelf: string) => [`seats:${shelf}`];

/** For a deployment, where every request may run on another machine. */
export const redisStore = (redis: Pick<Redis, 'eval'>): Store => ({
  hold: (shelf, seats, code, milliseconds) => redis.eval(HOLD_SCRIPT, keyOf(shelf), [code, milliseconds, ...seats]) as Promise<string[]>,
  held: (shelf) => redis.eval(HELD_SCRIPT, keyOf(shelf), []) as Promise<string[]>,
  release: (shelf, code) => redis.eval(RELEASE_SCRIPT, keyOf(shelf), [code]) as Promise<string[]>,
});
