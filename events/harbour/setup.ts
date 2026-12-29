export type Missing = 'store' | 'secret';

type Environment = Partial<Record<string, string>>;

/** Upstash's REST address. The page's own small records are kept there. */
export const hasRest = (env: Environment = process.env) => Boolean(env.KV_REST_API_URL ?? env.UPSTASH_REDIS_REST_URL);

/** The same store as a normal Redis address. FrontMCP keeps sign-ins, subscriptions and letters on their way there. */
export const redisAddress = (env: Environment = process.env) => env.REDIS_URL ?? env.KV_URL;

/** Your own computer, or a server that is one process and never more. Only there may memory be the store. */
export const isOneProcess = (env: Environment = process.env) => env.NODE_ENV !== 'production' || env.MEMORY_STORE === 'on';

const SHORTEST_SECRET = 32;

/** What a deployment still needs before it can promise anything. */
export function whatIsMissing(env: Environment = process.env): Missing | undefined {
  if (isOneProcess(env)) return undefined;
  if (!hasRest(env) || !redisAddress(env)) return 'store';
  return (env.JWT_SECRET?.length ?? 0) < SHORTEST_SECRET ? 'secret' : undefined;
}

export const HOW_TO_FIX: Record<Missing, string> = {
  store: 'This server has no store, so it could not remember who asked. Add an Upstash Redis store to the project and deploy again.',
  secret: 'This server has no JWT_SECRET, so nobody can sign in. Set it to at least 32 random characters and deploy again.',
};
