type Environment = Partial<Record<string, string>>;

/** Upstash's REST address. The page counts tries and chat messages there. */
export const hasRest = (env: Environment = process.env) => Boolean(env.KV_REST_API_URL ?? env.UPSTASH_REDIS_REST_URL);

/** The same store as a normal Redis address. FrontMCP keeps the sign-ins there. */
export const redisAddress = (env: Environment = process.env) => env.REDIS_URL ?? env.KV_URL;

/** Your own computer, or a server that is one process and never more. Only there may memory be the store. */
export const isOneProcess = (env: Environment = process.env) => env.NODE_ENV !== 'production' || env.MEMORY_STORE === 'on';

const PROVIDER_SETTINGS = ['SIGN_IN_PROVIDER', 'SIGN_IN_CLIENT_ID', 'SIGN_IN_CLIENT_SECRET'] as const;

/** With one of the three settings, the demo is over: the made-up people never come back because another one is missing. */
export const signInMode = (env: Environment = process.env) => (PROVIDER_SETTINGS.some((name) => env[name]) ? 'provider' : 'demo');

export interface Missing {
  what: 'store' | 'secret' | 'provider';
  title: string;
  steps: string[];
}

const SHORTEST_SECRET = 32;
const LOCAL_HOSTS = ['localhost', '127.0.0.1', '[::1]'];

function isProviderAddress(address: string): boolean {
  if (!URL.canParse(address)) return false;
  const { protocol, hostname } = new URL(address);
  return protocol === 'https:' || (protocol === 'http:' && LOCAL_HOSTS.includes(hostname));
}

function missingProvider(env: Environment): Missing | undefined {
  if (signInMode(env) === 'demo') return undefined;
  const unset = PROVIDER_SETTINGS.filter((name) => !env[name]);
  if (unset.length > 0) {
    return { what: 'provider', title: `The sign-in is only half set up: ${unset.join(' and ')} is missing`.replace(/( and .*) is missing/, '$1 are missing'), steps: [`Set ${unset.join(' and ')}, or remove all three SIGN_IN settings to get the demo back.`, 'Deploy again.'] };
  }
  if (isProviderAddress(env.SIGN_IN_PROVIDER!)) return undefined;
  return { what: 'provider', title: 'SIGN_IN_PROVIDER is not an https address', steps: ['Set it to the address of your provider, such as https://login.example.com.', 'Deploy again.'] };
}

/** What this server still needs before it lets anybody in. */
export function whatIsMissing(env: Environment = process.env): Missing | undefined {
  const provider = missingProvider(env);
  if (provider || isOneProcess(env)) return provider;
  if (!hasRest(env) || !redisAddress(env)) {
    return { what: 'store', title: 'This deployment has no store yet', steps: ['In Vercel, open your project, then Storage, and add Upstash Redis.', 'Deploy again.'] };
  }
  if ((env.JWT_SECRET?.length ?? 0) >= SHORTEST_SECRET) return undefined;
  return {
    what: 'secret',
    title: 'This deployment has no secret yet',
    steps: ['Make one with openssl rand -hex 32. It needs at least 32 characters.', 'In Vercel, open your project, then Settings and Environment Variables, and save it as JWT_SECRET.', 'Deploy again.'],
  };
}

export const explain = ({ title, steps }: Missing) => `${title}. Nobody can sign in until then. ${steps.join(' ')}`;
