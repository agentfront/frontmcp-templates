import { env as bindings } from 'cloudflare:workers';

export type Missing = 'store' | 'address' | 'secret';

type Environment = Partial<Record<string, string>>;

/** The build writes the answer in here, so no setting can change it. While you develop, the secret may be made up. */
const isDeployed = () => process.env.NODE_ENV === 'production';

const LOCAL_HOSTS = ['localhost', '127.0.0.1', '[::1]'];

const isLocal = (address: string) => URL.canParse(address) && new URL(address).protocol === 'http:' && LOCAL_HOSTS.includes(new URL(address).hostname);

/** An address that starts with https://, or one on your own computer. */
const isGoodAddress = (address = '') => isLocal(address) || (URL.canParse(address) && new URL(address).protocol === 'https:');

/** Your own computer. Only there may letters go to an address that is not public. */
export const isOnThisComputer = (env: Environment = process.env) => !isDeployed() || isLocal(env.SITE_URL ?? '');

const SHORTEST_SECRET = 32;

/** What a deployment still needs before it can promise anything. */
export function whatIsMissing(env: Environment = process.env): Missing | undefined {
  if (!isDeployed()) return undefined;
  if (!bindings.HARBORS || !bindings.SERVER) return 'store';
  if (!isGoodAddress(env.SITE_URL)) return 'address';
  return (env.JWT_SECRET?.length ?? 0) < SHORTEST_SECRET ? 'secret' : undefined;
}

export const HOW_TO_FIX: Record<Missing, string> = {
  store: 'This Worker has no store, so it could not remember who asked. Put the Durable Objects back into wrangler.jsonc and deploy again.',
  address: 'This Worker does not know its address, so nobody can sign in. Write it into wrangler.jsonc, as SITE_URL in vars, and deploy again.',
  secret: 'This Worker has no JWT_SECRET, so nobody can sign in. Set it to at least 32 random characters with npx wrangler secret put JWT_SECRET.',
};
