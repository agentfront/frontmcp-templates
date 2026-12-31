import {
  AGENTS_BASE,
  chatWith,
  EXAMPLE_ADDRESS,
  GITIGNORE_SECRETS,
  limitsWith,
  nameOf,
  NODE_MODULES_RULE,
  onCloudflare,
  OWN_NETWORK,
  README_CHAT,
  readmeTop,
  RUNTIME_PACKAGES,
  SETTINGS_ON_CLOUDFLARE,
  SITE_WITH_SECRET,
  SOURCE,
  VISIT_COMMENT,
  VITEST_NEXT,
  VITEST_RUNTIME,
  withAddress,
  withObjects,
} from '../shared.mjs';

export const ABOUT = {
  description: 'A TypeScript MCP server that speaks first. You ask once, and it tells your AI app with a signed message when it happens.',
  cloudflare: {
    label: 'MCP Events',
    products: ['Workers', 'Durable Objects'],
    categories: ['ai'],
    bindings: {
      JWT_SECRET: { description: 'Signs the tokens. At least 32 random characters, for example from: openssl rand -hex 32' },
      SITE_URL: { description: 'The address of this Worker: `https://`, the project name above, and the `workers.dev` name of your account. You can also write it into `wrangler.jsonc` after the first deployment. Without it, nobody can sign in.' },
    },
  },
};

export const FOLDERS = ['stores', 'limits'];
export const WITHOUT = [
  'harbor/redis-store.ts',
  'mcp/edited-at.ts',
  'tests/helpers/fake-upstash.ts',
  'tests/shared-chat.spec.ts',
  'tests/e2e/no-store.spec.ts',
  'tests/e2e/two-servers.spec.ts',
];

/** The shared edits that do not fit this starter. */
export const INSTEAD = ['README.md', 'AGENTS.md', 'components/chat.tsx', 'components/workbench.tsx', 'lib/assistant.ts'];

export const packagesOf = () => ({ devDependencies: RUNTIME_PACKAGES });

const WHEN_NOBODY_TAKES_IT = `**A Worker does nothing between two requests.** The first try happens before \`publish\` answers. A letter that nobody took then waits until something else is published, at least 30 seconds later.

If your app publishes often, that is enough. If not, wake the Worker up every minute:

1. Let \`worker.ts\` say this:

\`\`\`ts
import worker from 'vinext/server/fetch-handler';

import { sendAgain } from './guide/send-again';

export { HarborStore } from './harbor/harbor-store';
export { ServerStore } from './harbor/server-store';
export default { ...worker, scheduled: sendAgain };
\`\`\`

2. Add this line to \`wrangler.jsonc\`, and deploy again:

\`\`\`json
"triggers": { "crons": ["* * * * *"] },
\`\`\`

That is 1,440 more requests a day. We tried it on a computer, with \`wrangler dev\`: an inbox that was broken got its letter 30 seconds later.

`;

const README = [
  ...readmeTop('events'),
  [
    'The button asks for one secret, `JWT_SECRET`, and adds an Upstash Redis store, which remembers who asked. When the deployment is ready, open the page, and add the address it shows to ChatGPT.',
    'The button asks for one secret, `JWT_SECRET`. The deployment brings its own stores, two kinds of Durable Objects, which remember who asked. When it is ready, open the page, and [tell the Worker its address](#on-cloudflare). Then add the address of the server to ChatGPT.',
  ],
  [/\| Vercel Connect .+\n/, ''],
  ["It runs on the visitor's own key or on yours.", "It runs on the visitor's own key."],
  ['## How it works\n', '<!-- dash-content-end -->\n\n## How it works\n'],
  [/\*\*When the next try happens depends[^]+?(?=## Run it\n)/, WHEN_NOBODY_TAKES_IT],
  ['The page shows the address of your MCP server, and keeps everything in memory.', 'The page shows the address of your MCP server. The harbors and the subscriptions are in Durable Objects there too, in `.wrangler/`. The secret is made up while you develop.'],
  ['# the seal, who is told, the way in, the chat limits', '# the seal, who is told, the way in, and the stores in the runtime of Workers'],
  ['with a password and without a store', 'with a password and without settings'],
  [
    /To test two servers on one store too[^]+?`mcp\/own-inbox-only\.ts` sees to that\.\n\n/,
    `\`npm run build && npm start\` runs the finished Worker on your own computer. It wants both settings, like a deployment:

\`\`\`bash
npm start -- --port 8787 --var SITE_URL:http://localhost:8787 --var JWT_SECRET:$(openssl rand -hex 32)
\`\`\`

ChatGPT can't reach your computer: deploy first, or use a tunnel, and set \`SITE_URL\` to its address. Letters go to public addresses and to the page's own inbox, never to other programs on your computer: \`mcp/own-inbox-only.ts\` sees to that.

${onCloudflare('The page and the MCP server are one Worker. It has two bindings for Durable Objects. `HARBORS` has an object for every harbor. `SERVER` has one object for the sign-ins and the subscriptions.', SETTINGS_ON_CLOUDFLARE)}`,
  ],
  ['| `JWT_SECRET` | In production | Signs', '| `SITE_URL` | In a deployment | The address of this site, in `vars` in `wrangler.jsonc` |\n| `JWT_SECRET` | In a deployment | A secret of the Worker. Signs'],
  [/\| `KV_REST_API_URL`.+\n/, ''],
  [/\| `SITE_URL` \| Outside Vercel.+\n/, ''],
  [/\| `MEMORY_STORE`.+\n/, ''],
  [/\| `SHARED_CHAT`.+\n/, ''],
  [/\| `CHAT_MODEL`.+\n/, ''],
  [
    'Without a store or without `JWT_SECRET`, a deployment promises nothing: nobody can sign in or ask. The page says what to do.',
    'Without its address or without `JWT_SECRET`, a deployment promises nothing: nobody can sign in or ask. Store secrets with `npx wrangler secret put`. For your own computer, `.dev.vars` can hold them. Copy `.dev.vars.example` for it. Git ignores the copy.',
  ],
  ['https://your-app.vercel.app', EXAMPLE_ADDRESS],
  ['VS Code, Grok Build (Cursor) and Vercel Connect are from their documentation. We have not tried Vercel Connect with this template. Remove', 'VS Code and Grok Build (Cursor) are from their documentation. Remove'],
  ['They count for each running instance.', 'They count for each running copy of the Worker.'],
  ['That is one more message to the model, and it counts as one.', 'That is one more message to the model, on the same key.'],
  ['| `harbor/harbor.ts`, `harbor/*-store.ts` | The ships that are in and the letters, in memory or in Redis |', '| `harbor/harbor.ts`, `harbor/harbor-store.ts` | The ships that are in and the letters, in a Durable Object. `harbor/memory-store.ts` is for tests |\n| `harbor/server-store.ts` | The Durable Object in which FrontMCP keeps the sign-ins and the subscriptions |\n| `worker.ts`, `wrangler.jsonc` | The Worker, its bindings and its address |'],
  ['the chat limits, and the browser-only path', 'and the browser-only path'],
  ...README_CHAT,
];

const AGENTS = [
  ...AGENTS_BASE,
  NODE_MODULES_RULE,
  ['- Without a store or without `JWT_SECRET`, a deployment promises nothing.', '- Without `SITE_URL` or without `JWT_SECRET`, a deployment promises nothing.'],
  ['is for one process on your own computer. Never', 'is for your own computer. Never'],
  [
    /- FrontMCP needs the TCP address of Redis.+\n/,
    "- Harbors, sign-ins and subscriptions are in the Durable Objects of `harbor/harbor-store.ts` and `harbor/server-store.ts`. Don't keep them in memory: a Worker runs in many copies.\n- Never wait between looking and writing in a Durable Object. Another request can come in while it waits.\n- `setup.ts` reads `process.env.NODE_ENV` by its full name, because the build writes the value in there. Read in another way, it is empty in a Worker.\n- Keep `global_fetch_strictly_public` in `wrangler.jsonc`. Without it, a deployed Worker can't write to its own inbox.\n",
  ],
  [/ Set `TEST_REDIS_URL` to an empty Redis for tests.+/, ' `tests/store.spec.ts` runs the Durable Objects in the runtime of Workers.'],
];

const SERVER = [
  ["// FrontMCP loads this package at run time. Without this line, a deployment is missing it\nimport 'ioredis';\n", ''],
  ["import { App, FrontMcpInstance, type WebFetchHandler } from '@frontmcp/sdk';\n", "import { App, FrontMcpInstance, type WebFetchHandler } from '@frontmcp/sdk';\nimport { CloudflareDurableObjectStorageAdapter } from '@frontmcp/utils';\n"],
  ["import { mainSecret, secretFor } from '@/harbor/secrets';\nimport { HOW_TO_FIX, isOneProcess, redisAddress, whatIsMissing } from '@/harbor/setup';", "import { serverStorage } from '@/harbor/open-store';\nimport { mainSecret, secretFor } from '@/harbor/secrets';\nimport { HOW_TO_FIX, isOnThisComputer, whatIsMissing } from '@/harbor/setup';"],
  ["import { editedAt } from './edited-at';\n", ''],
  [/const ownInboxes = \(\) => .+/, "const ownInboxes = (site = '') => (site.startsWith('https:') ? [`${site}/api/app/letters/`] : []);"],
  ['encrypts what it keeps in Redis', 'encrypts what it keeps in its store'],
  ['  const address = redisAddress();\n  const redis = address ? { url: address } : undefined;\n', '  const storage = serverStorage();\n'],
  ['plugins: isOneProcess()', 'plugins: isOnThisComputer()'],
  ["tokenStorage: redis ? { redis } : 'memory',", "tokenStorage: storage ? { adapter: new CloudflareDurableObjectStorageAdapter(storage) } : 'memory',"],
  ['...(redis && { store: { redis } }),', "...(storage && { store: { type: 'cloudflare-durable-object', cloudflareDurableObject: storage } }),"],
  ['allowedCallbacks: ownInboxes(),', 'allowedCallbacks: ownInboxes(site),'],
  ['...(isOneProcess() && {', '...(isOnThisComputer() && {'],
  ['  version: number;\n', ''],
  ['// Next.js may load this file once for each route, and all of them need the same server\n', '// It is not a variable of this file, so that a test can start over with other settings\n'],
  ['const version = editedAt();\n', ''],
  ['  if (shared.harborServer?.version !== version) {', '  if (!shared.harborServer) {'],
  ['shared.harborServer = { visitor, handler, version };', 'shared.harborServer = { visitor, handler };'],
  ['  return shared.harborServer!;', '  return shared.harborServer;'],
];

const MISSING_NOTICE = [
  [
    /  store: \{[^]+?\n\};\n/,
    `  store: {
    title: 'This Worker has no store',
    text: 'Without one, it would forget who asked. So it promises nothing until it has one again.',
    steps: ['Put the Durable Objects HARBORS and SERVER back into wrangler.jsonc.', 'Deploy again.'],
  },
  address: {
    title: 'This Worker does not know its address yet',
    text: 'Without it, no AI app can tell that a sign-in is for this server.',
    steps: ['Copy the address of this page, without a path. It starts with https://.', 'Write it into wrangler.jsonc, as SITE_URL in vars.', 'Deploy again.'],
  },
  secret: {
    title: 'This Worker has no secret yet',
    text: 'Without one, nobody can sign in and no letter can be sealed.',
    steps: ['Make one with openssl rand -hex 32.', 'Save it with npx wrangler secret put JWT_SECRET. The Worker has it a moment later.'],
  },
};
`,
  ],
  [/ {6}<p className="mt-1 max-w-prose text-\[15px\] text-muted">\n {8}Running it as one process[^]+?<\/p>\n/, ''],
];

const ACCESS_TEST = [
  ["import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';", "import { env } from 'cloudflare:workers';\nimport { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';"],
  ["describe('a deployment', () => {\n", "describe('a deployment', () => {\n  /** Nobody gets as far as the stores in these tests, so empty ones will do. */\n  const bind = (store?: object) => Object.assign(env, { HARBORS: store, SERVER: store });\n  afterEach(() => bind());\n\n"],
  ["    vi.stubEnv('MEMORY_STORE', '');\n", "    vi.stubEnv('SITE_URL', '');\n"],
  ['vi.stubEnv(name, value);\n  };\n', "vi.stubEnv(name, value);\n    bind('HARBORS' in settings ? undefined : {});\n  };\n"],
  [/const STORE = .+/, "const ADDRESS = { SITE_URL: 'https://harbor.example' };"],
  [/    \['a store', \{\}, 'store'.+\n.+\n/, "    ['its stores', { HARBORS: '' }, 'store', 'back into wrangler.jsonc'],\n    ['its address', {}, 'address', 'SITE_URL in vars'],\n    ['an address with https', { SITE_URL: 'http://harbor.example' }, 'address', 'SITE_URL in vars'],\n    ['a whole address', { SITE_URL: 'harbor.example' }, 'address', 'SITE_URL in vars'],\n"],
  ["['a secret', STORE,", "['a secret', ADDRESS,"],
  ['{ ...STORE, JWT_SECRET', '{ ...ADDRESS, JWT_SECRET'],
];

const GUIDE_TEST = [
  ['https://your-app.vercel.app/events/publish', `${EXAMPLE_ADDRESS}/events/publish`],
  [
    /it\('the wake-up call the page teaches[^]+?\n\}\);\n/,
    `it('the wake-up call the README teaches tells nobody anything', async () => {
  const { sendAgain } = await import('@/guide/send-again');
  const send = vi.fn();
  vi.stubGlobal('fetch', send);
  await sendAgain();
  expect(send).not.toHaveBeenCalled();
});
`,
  ],
];

export const EDITS = [
  [
    'wrangler.jsonc',
    [
      nameOf('events'),
      ...withObjects({ HARBORS: 'HarborStore', SERVER: 'ServerStore' }),
      withAddress('Without it, nobody can sign in'),
      ['  "compatibility_flags": ["nodejs_compat", "fetch_redirect_error"],', '  // global_fetch_strictly_public lets it write to its own inbox\n  "compatibility_flags": ["nodejs_compat", "fetch_redirect_error", "global_fetch_strictly_public"],'],
    ],
  ],
  ['.gitignore', GITIGNORE_SECRETS],
  ['vitest.config.ts', [VITEST_RUNTIME, VITEST_NEXT]],
  ['app/page.tsx', [[/\/\*\* The settings are read on every visit.+/, VISIT_COMMENT]]],
  ['app/api/harbor/ships/route.ts', [['export const maxDuration = 60;\n\n', '']]],
  ['app/events/publish/route.ts', [['export const maxDuration = 60;\n\n', '']]],
  ['lib/source.ts', [...SOURCE, ["read(join(process.cwd(), 'mcp/tools', file))", 'readProjectFile(`mcp/tools/${file}`)'], [/read\(join\(process\.cwd\(\), ('(?:mcp|harbor)\/[^']+\.ts')\)\)/, 'readProjectFile($1)', 'every'], ["read(join(process.cwd(), 'guide', file))", 'readProjectFile(`guide/${file}`)']]],
  ['lib/site.ts', SITE_WITH_SECRET],
  ['components/chat.tsx', [...chatWith(['new SwitchableTransport(shared)', 'new SwitchableTransport()']), [/const shared = new DefaultChatTransport\([^]+?\n\}\);\n\n/, ''], ['letIn, noteFollowing, signInPage }', 'letIn, noteFollowing }']]],
  ['components/workbench.tsx', [['  sharedChat: boolean;\n', ''], ['{ sources, sharedChat }', '{ sources }'], [' sharedChat={sharedChat}', '']]],
  ['harbor/limits.ts', limitsWith()],
  ['harbor/memory-store.ts', [
    [/\/\/ Next\.js may load[^]+?const harbors = .+\nconst sessions = .+/, 'const harbors = new Map<string, MemoryHarbor>();\nconst sessions = new Map<string, number>();'],
    ['/** For one process, such as your computer. It forgets everything when that process ends. */', '/** For the tests that run in Node.js. The Worker keeps the harbors in harbor-store.ts. */'],
  ]],
  ['harbor/secrets.ts', [['One process on your own computer makes up a secret when it has none. It is gone when that process ends.', 'While you develop, a secret is made up when there is none. It is gone when the server stops.']]],
  ['mcp/server.ts', SERVER],
  ['mcp/ai-apps.ts', [["  // Vercel Connect\n  'https://connect.vercel.com/callback',\n", '']]],
  ['mcp/own-inbox-only.ts', [
    ["import { originOf } from '@/lib/origin';\n", "import { originOf } from '@/lib/origin';\nimport { siteAddress } from '@/lib/site-address';\n"],
    [
      /\/\*\* Whether an address is the inbox[^]+?\n\}\n/,
      `/** Whether an address is the inbox of this very server. While you develop it has no fixed address, so there the request before it names it. */
function isOwnInbox(address: string, request: Request | undefined): boolean {
  const own = siteAddress() ?? (request && originOf(request));
  return own !== undefined && address.startsWith(\`\${own}/api/app/letters/\`);
}
`,
    ],
  ]],
  ['mcp/events/ship-arrived.ts', [['Polling reads the memory of one process, and on Vercel every request may run on another one', 'Polling reads the memory of one copy of the Worker, and the next request may come to another one']]],
  ['components/missing-notice.tsx', MISSING_NOTICE],
  ['components/build/index.tsx', [
    ['npx vercel env add PUBLISH_SECRET production\nnpx vercel --prod', 'npx wrangler secret put PUBLISH_SECRET'],
    ['npx vercel env add HARBOR_PASSWORD production\nnpx vercel --prod', 'npx wrangler secret put HARBOR_PASSWORD'],
  ]],
  ['components/build/build-steps.tsx', [['On Vercel, a letter that nobody took is sent again only when something else is published. If that is too rare in your app, a small cron job helps.', 'A Worker does nothing between two requests, so a letter that nobody took is sent again only when something else is published. If that is too rare in your app, a cron trigger helps.']]],
  ['guide/tell-customer.ts', [['https://your-app.vercel.app', EXAMPLE_ADDRESS]]],
  ['tests/access.spec.ts', ACCESS_TEST],
  ['tests/guide.spec.ts', GUIDE_TEST],
  ['tests/own-address.spec.ts', [
    ['is yours, or the one Vercel knows, and nothing on your own computer', 'is the one in the settings, and nothing while you develop'],
    [/    const vercel = \{[^]+?(?=    expect\(siteAddress\(\{\}\)\))/, "    expect(siteAddress({ SITE_URL: 'https://mine.example/start' })).toBe('https://mine.example');\n"],
  ]],
  ['tests/helpers/site.ts', [
    ['  // As `next start` does\n  process.env.PORT = String(port);\n', ''],
    ['/** A browser of one person:', '/** The next request makes a new server, with the settings and the stores of that moment. */\nexport const forgetServer = () => Object.assign(globalThis, { harborServer: undefined });\n\n/** A browser of one person:'],
  ]],
  ['tests/helpers/harbor-page.ts', [OWN_NETWORK]],
  ['README.md', README],
  ['AGENTS.md', AGENTS],
];
