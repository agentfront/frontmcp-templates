import { hasStore } from './open-store';

type Environment = Partial<Record<string, string>>;

/** The build writes the answer in here, so no setting can change it. While you develop, the address and the secret may be made up. */
export const isDeployed = () => process.env.NODE_ENV === 'production';

const PROVIDER_SETTINGS = ['SIGN_IN_PROVIDER', 'SIGN_IN_CLIENT_ID', 'SIGN_IN_CLIENT_SECRET'] as const;

/** With one of the three settings, the demo is over: the made-up people never come back because another one is missing. */
export const signInMode = (env: Environment = process.env) => (PROVIDER_SETTINGS.some((name) => env[name]) ? 'provider' : 'demo');

export interface Missing {
  what: 'store' | 'address' | 'secret' | 'provider';
  title: string;
  steps: string[];
}

const SHORTEST_SECRET = 32;
const LOCAL_HOSTS = ['localhost', '127.0.0.1', '[::1]'];

/** An address that starts with https://, or one on your own computer. */
export function isGoodAddress(address = ''): boolean {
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
  if (isGoodAddress(env.SIGN_IN_PROVIDER)) return undefined;
  return { what: 'provider', title: 'SIGN_IN_PROVIDER is not an https address', steps: ['Set it to the address of your provider, such as https://login.example.com.', 'Deploy again.'] };
}

/** What this server still needs before it lets anybody in. */
export function whatIsMissing(env: Environment = process.env): Missing | undefined {
  const provider = missingProvider(env);
  if (provider || !isDeployed()) return provider;
  if (!hasStore()) {
    return { what: 'store', title: 'This Worker has no store', steps: ['Put the Durable Object HOUSE back into wrangler.jsonc.', 'Deploy again.'] };
  }
  if (!isGoodAddress(env.SITE_URL)) {
    return {
      what: 'address',
      title: 'This Worker does not know its address yet',
      steps: ['Copy the address of this page, without a path. It starts with https://.', 'Write it into wrangler.jsonc, as SITE_URL in vars.', 'Deploy again.'],
    };
  }
  if ((env.JWT_SECRET?.length ?? 0) >= SHORTEST_SECRET) return undefined;
  return {
    what: 'secret',
    title: 'This Worker has no secret yet',
    steps: ['Make one with openssl rand -hex 32. It needs at least 32 characters.', 'Save it with npx wrangler secret put JWT_SECRET. The Worker has it a moment later.'],
  };
}

export const explain = ({ title, steps }: Missing) => `${title}. Nobody can sign in until then. ${steps.join(' ')}`;
