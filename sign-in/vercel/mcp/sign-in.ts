import { demoPeople } from '@/house/demo-people';
import { redisAddress, signInMode } from '@/house/setup';
import { PROVIDER_ID, siteAddress } from '@/house/site-address';

import { allowedApps } from './ai-apps';
import { signInPage } from './sign-in-page';

/** What both ways to sign in share: where sign-ins are kept, which apps may ask, and who made the keys. */
function shared() {
  const redis = redisAddress();
  return {
    // Without it, a provider would send people back to http://localhost:3000
    local: { issuer: siteAddress() },
    tokenStorage: redis ? { redis: { url: redis } } : ('memory' as const),
    dcr: allowedApps(),
  };
}

/** DEMO: anybody may choose any of the three made-up people. There is no password, and only sample data behind it. */
const demoSignIn = () => ({
  ...shared(),
  mode: 'local' as const,
  login: { render: signInPage, fields: { person: { type: 'text' as const } } },
  authenticate: async ({ fields }: { fields: Record<string, string | undefined> }) => {
    const person = demoPeople.find(({ id }) => id === fields.person);
    return person ? { ok: true as const, sub: `demo:${person.id}` } : { ok: false as const, message: 'Nobody of that name lives here.' };
  },
});

/** People sign in at your own provider. It says who they are, and `house/residents.ts` says where they live. */
const providerSignIn = () => ({
  ...shared(),
  mode: 'remote' as const,
  provider: process.env.SIGN_IN_PROVIDER!,
  clientId: process.env.SIGN_IN_CLIENT_ID!,
  clientSecret: process.env.SIGN_IN_CLIENT_SECRET!,
  scopes: ['openid', 'profile', 'email'],
  providerConfig: { id: PROVIDER_ID },
});

/** The `auth` block of the server. The settings choose, and nothing in a request can. */
export const signIn = () => (signInMode() === 'demo' ? demoSignIn() : providerSignIn());
