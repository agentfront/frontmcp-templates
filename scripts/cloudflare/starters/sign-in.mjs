import {
  AGENTS_BASE,
  CHAT_ON_OWN_KEY,
  EXAMPLE_ADDRESS,
  GITIGNORE_SECRETS,
  limitsWith,
  nameOf,
  onCloudflare,
  OWN_NETWORK,
  README_CHAT,
  readmeTop,
  RUNTIME_PACKAGES,
  SHOWN_LIST,
  SITE_WITH_SECRET,
  SOURCE,
  VISIT_COMMENT,
  VITEST_NEXT,
  VITEST_RUNTIME,
  withAddress,
  withObject,
  WORKBENCH_WITH_PERSON,
} from '../shared.mjs';

export const ABOUT = {
  description: 'A TypeScript MCP server that knows who asks. Three people ask the same question, and each gets their own answer.',
  cloudflare: {
    label: 'MCP Sign-in',
    products: ['Workers', 'Durable Objects'],
    categories: ['ai', 'authentication'],
    bindings: { JWT_SECRET: { description: 'Signs the keys. At least 32 random characters, for example from: openssl rand -hex 32' } },
  },
};

export const FOLDERS = ['stores', 'limits'];
export const WITHOUT = ['mcp/edited-at.ts', 'tests/helpers/fake-upstash.ts', 'tests/e2e/no-store.spec.ts', 'tests/e2e/two-servers.spec.ts'];

/** The shared edits that do not fit this starter. */
export const INSTEAD = ['README.md', 'AGENTS.md', 'components/chat.tsx', 'components/workbench.tsx', 'components/connect.tsx', 'lib/assistant.ts'];

export const packagesOf = ({ '@frontmcp/sdk': version }) => ({ dependencies: { '@frontmcp/utils': version }, devDependencies: RUNTIME_PACKAGES });

const SETTINGS_ON_CLOUDFLARE = `A deployment needs two settings, and lets nobody in without them. The page says which one is missing.

1. **Its address.** Deploy once, and open the page. Then write its address into \`wrangler.jsonc\`, and deploy again: \`"vars": { "SITE_URL": "${EXAMPLE_ADDRESS}" }\`. A request can't say it, because whoever sends a request can write any address into it.
2. **A secret.** The deploy button asks for it. Otherwise run \`npx wrangler secret put JWT_SECRET\`, and paste what \`openssl rand -hex 32\` answers.`;

const README = [
  ...readmeTop('sign-in'),
  [
    'The button asks for one secret, `JWT_SECRET`, and adds an Upstash Redis store, which remembers the sign-ins. When the deployment is ready, open the page, and add the address it shows to ChatGPT.',
    'The button asks for one secret, `JWT_SECRET`. The deployment brings its own store, a Durable Object, which remembers the sign-ins. When it is ready, open the page, and [tell the Worker its address](#on-cloudflare). Then add the address of the server to ChatGPT.',
  ],
  ["It runs on the visitor's own key or on yours.", "It runs on the visitor's own key."],
  ['## How it works\n', '<!-- dash-content-end -->\n\n## How it works\n'],
  ['https://your-app.vercel.app/oauth/provider/sign-in/callback', `${EXAMPLE_ADDRESS}/oauth/provider/sign-in/callback`],
  ['2. **Set three settings** in your project, and deploy again:', '2. **Set three settings** with `npx wrangler secret put`, one after the other:'],
  [/A preview deployment has an address of its own, so add that one.+/, 'So a preview of your Worker, which has another address, lets nobody in.'],
  ['The page shows the address of your MCP server, and keeps everything in memory.', 'The page shows the address of your MCP server. The sign-ins are in a Durable Object there too, in `.wrangler/`. The address and the secret are made up while you develop.'],
  ['# who gets in, the attacks, a full sign-in at a made-up provider', '# who gets in, the attacks, a full sign-in at a made-up provider, and the store in the runtime of Workers'],
  ['with a provider and without a store', 'with a provider and without settings'],
  [
    /To test two servers on one store too[^]+?and set `SITE_URL` to its address\.\n\n/,
    `\`npm run build && npm start\` runs the finished Worker on your own computer. It wants both settings, like a deployment:

\`\`\`bash
npm start -- --port 8787 --var SITE_URL:http://localhost:8787 --var JWT_SECRET:$(openssl rand -hex 32)
\`\`\`

ChatGPT can't reach your computer: deploy first, or use a tunnel, and set \`SITE_URL\` to its address.

${onCloudflare('The page and the MCP server are one Worker. It has one binding, `HOUSE`, for the Durable Object that remembers the sign-ins and counts the tries.', SETTINGS_ON_CLOUDFLARE)}`,
  ],
  ['| `JWT_SECRET` | In production | Signs', '| `SITE_URL` | In a deployment | The address of this site, in `vars` in `wrangler.jsonc` |\n| `JWT_SECRET` | In a deployment | A secret of the Worker. Signs'],
  [/\| `KV_REST_API_URL`.+\n/, ''],
  [/\| `SITE_URL` \| Outside Vercel.+\n/, ''],
  [/\| `MEMORY_STORE`.+\n/, ''],
  [/\| `SHARED_CHAT`.+\n/, ''],
  [/\| `CHAT_MODEL`.+\n/, ''],
  ['Without a store or without `JWT_SECRET`, a deployment lets nobody in. The page says what to do.', 'For your own computer, `.dev.vars` can hold them. Copy `.dev.vars.example` for it. Git ignores the copy.'],
  ['count for each running instance', 'count for each running copy of the Worker'],
  ['| `house/limits.ts` | How often somebody may try |', '| `house/limits.ts` | How often somebody may try |\n| `house/house-store.ts`, `house/open-store.ts` | The Durable Object, and who uses it |\n| `worker.ts`, `wrangler.jsonc` | The Worker, its binding and its address |'],
  ['the chat limits, and the browser-only path', 'and the browser-only path'],
  ...README_CHAT,
];

const AGENTS = [
  ...AGENTS_BASE,
  ["- Without a store or without `JWT_SECRET`, a deployment lets nobody in. Don't add a way around that.", "- Without `SITE_URL` or without `JWT_SECRET`, a deployment lets nobody in. Don't add a way around that."],
  ['- FrontMCP needs the TCP address of Redis (`REDIS_URL`). The limits use the REST address.\n', "- The sign-ins and the counted tries are in the Durable Object of `house/house-store.ts`. Don't keep them in memory: a Worker runs in many copies.\n- Never wait between looking and writing in a Durable Object. Another request can come in while it waits.\n- `isDeployed` reads `process.env.NODE_ENV` by its full name, because the build writes the value in there. Read in another way, it is empty in a Worker.\n"],
  [/- Keep `import 'ioredis'`.+\n/, ''],
  [' Set `TEST_REDIS_URL` to an empty Redis, and the browser tests also start two servers on it.', ' `tests/store.spec.ts` runs the Durable Object in the runtime of Workers, with a new copy of the server for every step.'],
];

const SETUP_TEST = [
  ["import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';", "import { env } from 'cloudflare:workers';\nimport { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';"],
  ['  vi.unstubAllEnvs();\n  forgetServer();\n});\n\nconst STORE = ', "  vi.unstubAllEnvs();\n  bind(undefined);\n  forgetServer();\n});\n\n/** Nobody gets as far as the store in these tests, so an empty one will do. */\nconst bind = (house: object | undefined) => Object.assign(env, { HOUSE: house });\nconst STORE = "],
  [/const STORE = .+/, "const ADDRESS = { SITE_URL: 'https://house.example' };"],
  [
    /  \['a store', \{\}, 'store'[^]+?(?=\]\)\('a deployment)/,
    `  ['its store', { HOUSE: '' }, 'store', 'HOUSE back into wrangler.jsonc'],
  ['its address', {}, 'address', 'SITE_URL in vars'],
  ['an address with https', { SITE_URL: 'http://house.example' }, 'address', 'SITE_URL in vars'],
  ['a whole address', { SITE_URL: 'house.example' }, 'address', 'SITE_URL in vars'],
  ['a secret', ADDRESS, 'secret', 'JWT_SECRET'],
  ['a long secret', { ...ADDRESS, JWT_SECRET: 'short' }, 'secret', 'JWT_SECRET'],
  ['all three settings of the provider', { ...ADDRESS, JWT_SECRET: 'x'.repeat(32), SIGN_IN_CLIENT_ID: 'house' }, 'provider', 'SIGN_IN_PROVIDER and SIGN_IN_CLIENT_SECRET are missing'],
`,
  ],
  [
    "Object.entries({ NODE_ENV: 'production', MEMORY_STORE: '', JWT_SECRET: '', ...settings })) vi.stubEnv(name, value);",
    "Object.entries({ NODE_ENV: 'production', SITE_URL: '', JWT_SECRET: '', ...settings })) vi.stubEnv(name, value);\n  bind('HOUSE' in settings ? undefined : {});",
  ],
  [
    "it('is complete with a store and a secret', () => {\n  expect(whatIsMissing({ NODE_ENV: 'production', ...STORE, JWT_SECRET: 'x'.repeat(32) })).toBeUndefined();",
    "it('is complete with a store, an address and a secret', () => {\n  vi.stubEnv('NODE_ENV', 'production');\n  bind({});\n  expect(whatIsMissing({ ...ADDRESS, JWT_SECRET: 'x'.repeat(32) })).toBeUndefined();",
  ],
  [
    /  const vercel = \{[^]+?(?=\n\n  vi\.stubEnv\('SITE_URL')/,
    `  expect(siteAddress({ SITE_URL: 'https://my.house.example/some/path' })).toBe('https://my.house.example');
  vi.stubEnv('NODE_ENV', 'production');
  expect(siteAddress({})).toBe('${EXAMPLE_ADDRESS}');
  vi.unstubAllEnvs();`,
  ],
];

export const EDITS = [
  ['wrangler.jsonc', [nameOf('sign-in'), ...withObject('HOUSE', 'HouseStore'), withAddress('Without it, nobody can sign in')]],
  ['.gitignore', GITIGNORE_SECRETS],
  ['vitest.config.ts', [VITEST_RUNTIME, VITEST_NEXT]],
  ['app/page.tsx', [
    [/\/\*\* The settings are read on every visit.+/, VISIT_COMMENT],
    ["import { signInMode } from '@/house/setup';", "import { signInMode, whatIsMissing } from '@/house/setup';"],
    ['<OtherAddress origin={origin} />', "{whatIsMissing()?.what !== 'address' && <OtherAddress origin={origin} />}"],
  ]],
  ['app/api/page/mcp/[holder]/route.ts', [['export const maxDuration = 60;\n\n', ''], ["'x-real-ip', 'x-forwarded-for'", "'cf-connecting-ip'"]]],
  ['lib/source.ts', [...SOURCE, ...SHOWN_LIST, ["read(join(process.cwd(), 'guide', file))", 'readProjectFile(`guide/${file}`)']]],
  ['lib/site.ts', SITE_WITH_SECRET],
  // Without its address, a Worker can't tell its own page from another site. So it says what is missing first
  ['lib/answers.ts', [
    ['  if (!isFromThisSite(request)) return refuse(403, `This works only on ${siteAddress()}.`);\n  const missing = whatIsMissing();\n  return missing && refuse(503, explain(missing));', '  const missing = whatIsMissing();\n  if (missing) return refuse(503, explain(missing));\n  return isFromThisSite(request) ? undefined : refuse(403, `This works only on ${siteAddress()}.`);'],
    ['the request comes from this page, and the server is ready', 'the server is ready, and the request comes from this page'],
  ]],
  ['components/chat.tsx', [...CHAT_ON_OWN_KEY, ['{problem ?? readError(error!)}', "{problem ?? (error?.message || 'The assistant could not answer.')}"]]],
  ['components/workbench.tsx', WORKBENCH_WITH_PERSON],
  ['house/limits.ts', limitsWith('houseCount')],
  ['house/site-address.ts', [
    ['type Environment =', "import { isDeployed, isGoodAddress } from './setup';\n\ntype Environment ="],
    ['/** Your own address, then the ones Vercel knows. A request', '/** The address in the settings. A request'],
    [
      /  if \(env\.SITE_URL\)[^]+?`http:\/\/localhost:\$\{env\.PORT \?\? 3000\}`;/,
      `  if (isGoodAddress(env.SITE_URL)) return new URL(env.SITE_URL!).origin;
  return isDeployed() ? '${EXAMPLE_ADDRESS}' : \`http://localhost:\${env.PORT ?? 3000}\`;`,
    ],
  ]],
  ['mcp/server.ts', [
    ["// FrontMCP loads this package at run time. Without this line, a deployment is missing it\nimport 'ioredis';\n", ''],
    ["import { editedAt } from './edited-at';\n", ''],
    [
      /\/\/ Next\.js may load[^]+?return shared\.houseServer!\.handler;\n\}\n/,
      `// It is not a variable of this file, so that a test can start over with other settings
const shared = globalThis as { houseServer?: Promise<WebFetchHandler> };

function open(): Promise<WebFetchHandler> {
  shared.houseServer ??= build().catch((error: unknown) => {
    shared.houseServer = undefined;
    throw error;
  });
  return shared.houseServer;
}
`,
    ],
  ]],
  ['mcp/sign-in.ts', [
    ["import { redisAddress, signInMode } from '@/house/setup';", "import { signInStore } from '@/house/open-store';\nimport { signInMode } from '@/house/setup';"],
    [/function shared\(\) \{\n {2}const redis = redisAddress\(\);\n {2}return \{\n([^]+?)\n {2}\};\n\}/, 'function shared() {\n  return {\n$1\n  };\n}'],
    ["tokenStorage: redis ? { redis: { url: redis } } : ('memory' as const),", 'tokenStorage: signInStore(),'],
  ]],
  ['components/missing-notice.tsx', [
    ['{ missing: { what, title, steps } }', '{ missing: { title, steps } }'],
    [/ {6}\{what !== 'provider' && \([^]+?\n {6}\)\}\n/, ''],
  ]],
  ['components/build/index.tsx', [
    ['npx vercel env add SIGN_IN_PROVIDER production       # such', 'npx wrangler secret put SIGN_IN_PROVIDER       # such'],
    ['npx vercel env add SIGN_IN_CLIENT_ID production', 'npx wrangler secret put SIGN_IN_CLIENT_ID'],
    ['npx vercel env add SIGN_IN_CLIENT_SECRET production\nnpx vercel --prod', 'npx wrangler secret put SIGN_IN_CLIENT_SECRET'],
  ]],
  ['tests/setup.spec.ts', SETUP_TEST],
  ['tests/helpers/site.ts', [["'x-real-ip': this.network", "'cf-connecting-ip': this.network"], ['  // As `next start` does\n', '  // The address of a site that is not deployed\n']]],
  ['tests/helpers/house-page.ts', [OWN_NETWORK]],
  ['tests/who-asks.spec.ts', [["'x-real-ip': '203.0.113.9'", "'cf-connecting-ip': '203.0.113.9'"]]],
  ['README.md', README],
  ['AGENTS.md', AGENTS],
];
