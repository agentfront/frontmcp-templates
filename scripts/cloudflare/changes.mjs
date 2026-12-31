/** What is different on Cloudflare. See scripts/platforms.mjs. */

import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { ROOT } from '../projects.mjs';
import { deployButton, EXAMPLE_ADDRESS, REPOSITORY } from './shared.mjs';
import * as skills from './starters/skills.mjs';
import * as widgets from './starters/widgets.mjs';

/** The starters whose differences fill a file of their own. */
const STARTERS = { skills, widgets };

/** The starters that have a Cloudflare version. */
export const TEMPLATES = ['starter', 'openapi', 'code-mode', ...Object.keys(STARTERS)];

/** What no file of a Cloudflare version may still say. */
export const LEFTOVERS = /vercel|botid|upstash|ai gateway|shared ?chat/i;

export const FILES = 'scripts/cloudflare/files';
export const foldersOf = (template) => ['all', ...(STARTERS[template]?.FOLDERS ?? []), template].map((folder) => `${FILES}/${folder}`);

/** In `app/`, the picture of a link preview would be a part of the Worker, and a third of its size. In `public/` it is a file beside it. */
const PICTURE_MOVED = { 'app/opengraph-image.png': 'public/opengraph-image.png' };
const ALT_TEXT = 'app/opengraph-image.alt.txt';

/** The chat on the owner's credit needs a store and a gateway, so it is not in the Cloudflare versions. */
const LEFT_OUT = [
  '.env.example',
  'app/api/chat/route.ts',
  'lib/chat-error.ts',
  'lib/chat-limits.ts',
  'lib/chat-messages.ts',
  'tests/chat-limits.spec.ts',
  'tests/chat-messages.spec.ts',
  'tests/chat-route.spec.ts',
];

export function choiceOf(template) {
  const own = STARTERS[template];
  return own ? { without: [...LEFT_OUT, ALT_TEXT, ...own.WITHOUT], moved: PICTURE_MOVED } : { without: LEFT_OUT };
}


const ADDRESS_FROM_REQUEST = `/** A Worker learns its address from the request. A link preview needs it for the picture. */
export async function generateMetadata(): Promise<Metadata> {
  const host = (await headers()).get('host');
  return { ...about, metadataBase: new URL(\`https://\${host}\`) };
}

`;

const LAYOUT = [
  ["from 'next/font/google';\n", "from 'next/font/google';\nimport { headers } from 'next/headers';\n"],
  ['export const metadata: Metadata', 'const about: Metadata'],
  ['export const viewport', `${ADDRESS_FROM_REQUEST}export const viewport`],
];

const readAltText = (template) => readFileSync(join(ROOT, template, 'vercel', ALT_TEXT), 'utf8').trim();

const pictureOf = (template) => [
  ['const about: Metadata', `const picture = {\n  url: '/opengraph-image.png',\n  width: 2400,\n  height: 1260,\n  alt: '${readAltText(template)}',\n};\n\nconst about: Metadata`],
  ['return { ...about, metadataBase: new URL(`https://${host}`) };', "return { ...about, metadataBase: new URL(`https://${host}`), openGraph: { images: [picture] }, twitter: { card: 'summary_large_image', images: [picture] } };"],
];

const PAGE = [
  ["import { BotIdClient } from 'botid/client';\n\n", ''],
  ["import { HAS_BOT_CHECK, isSharedChatOn } from '@/lib/chat-limits';\n", ''],
  ['  const sharedChat = isSharedChatOn();\n', ''],
  ["      {sharedChat && HAS_BOT_CHECK && <BotIdClient protect={[{ path: '/api/chat', method: 'POST' }]} />}\n", ''],
  [' sharedChat={sharedChat}', ''],
];

const WORKBENCH = [
  ['{ tools, sharedChat }', '{ tools }'],
  ['; sharedChat: boolean }', ' }'],
  [' sharedChat={sharedChat}', ''],
];

const CHAT = [
  ['DefaultChatTransport, ', ''],
  ["import { MAX_MESSAGE_LENGTH } from '@/lib/chat-messages';\n", ''],
  ['function Chat({ sharedChat, ', 'function Chat({ '],
  [/sharedChat: boolean;\s+/, ''],
  [/new SwitchableTransport\(new DefaultChatTransport\(\{ api.+\}\)\)/, 'new SwitchableTransport()'],
  ['useState(!sharedChat)', 'useState(true)'],
  ['sharedChat || ownKey', 'ownKey'],
  ["{ownKey ? `On your ${ownKey.providerName} key, straight from this browser.` : 'Free to try, with limits.'}", 'On your {ownKey?.providerName} key, straight from this browser.'],
  ["{ownKey ? 'Change key' : 'Use your own key'}", 'Change key'],
  ['        maxLength={MAX_MESSAGE_LENGTH}\n', ''],
  ['{readError(error)}', "{error.message || 'The assistant could not answer.'}"],
  [/\nfunction readError[^]+$/, ''],
];

const CONNECT = [
  ['const DEPLOYED_HOST = process.env.NEXT_PUBLIC_VERCEL_PROJECT_PRODUCTION_URL;\n\n', ''],
  ["`https://${DEPLOYED_HOST ?? 'your-app.vercel.app'}`", `'${EXAMPLE_ADDRESS}'`],
];

const ASSISTANT_TEST = [
  ['createAgentUIStreamResponse, createGateway, ', ''],
  ["import { describeChatError } from '@/lib/chat-error';\n", ''],
  [/\nit\.each\([^]+$/, ''],
];

const siteOf = (template) => [
  [`tree/main/${template}/vercel`, `tree/main/${template}/cloudflare`],
  [`https://vercel.com/new/clone?project-name=frontmcp-${template}&repository-name=frontmcp-${template}&repository-url=\${encodeURIComponent(REPOSITORY)}`, 'https://deploy.workers.cloudflare.com/?url=${REPOSITORY}'],
];

const firstStepOf = (template) => [
  ["import { REPOSITORY } from '@/lib/site';\n", ''],
  [
    /npx create-next-app@latest (\S+) --example \$\{REPOSITORY\}(\\n|\n)cd \S+(?:\\n|\n)npm run dev/,
    `npx degit ${REPOSITORY}/${template}/cloudflare $1$2cd $1$2npm install$2npm run dev`,
  ],
];

const ON_CLOUDFLARE = `## On Cloudflare

The page and the MCP server are one Worker, with no database and no other binding. The page is written as for Next.js, and [vinext](https://vinext.dev) builds it for Workers.

\`\`\`bash
npm run build && npm run deploy
\`\`\`

The first time, Wrangler asks you to sign in. The name of the Worker is in \`wrangler.jsonc\`.

Plan on [Workers Paid](https://developers.cloudflare.com/workers/platform/pricing/), which is $5 a month. A fresh copy of the Worker builds the MCP server on its first request. That took 190 to 270 ms of processor time on a laptop, and the free plan allows 10 ms for a request. After that, a tool call took 5 to 8 ms, and the page 11 to 13 ms.

`;

const readmeOf = (template) => [
  [/^(# .+)\n\n(.+)\n\n(!\[.+)\n\n.+Deploy with Vercel.+\n/, `$1\n\n$3\n\n${deployButton(template)}\n\n<!-- dash-content-start -->\n\n$2\n`],
  ['It runs in a Next.js app', 'It runs on Cloudflare Workers'],
  ['There is nothing to fill in.', 'There is nothing to fill in, but [plan on Workers Paid](#on-cloudflare).'],
  ['A visitor can always chat on their own key.', 'A visitor can chat on their own key.'],
  ['`https://your-app.vercel.app/mcp`', `\`${EXAMPLE_ADDRESS}/mcp\``],
  ['## Run it\n', '<!-- dash-content-end -->\n\n## Run it\n'],
  [/To let visitors chat without a key[^]+?`CHAT_MODEL`.+\n\n/, ''],
  ['| `app/api/chat/` | The shared chat |\n', ''],
];

const AGENTS = [
  ['inside a Next.js app.', 'on Cloudflare Workers.'],
  ['`app/` and `components/`.', '`app/` and `components/`. It is written as for Next.js 16, and vinext builds it for Workers.'],
  ['- The shared chat costs money. Count every message with `takeMessage` before you call a model.\n', ''],
  [
    /- Keep `serverExternalPackages.+\n/,
    `- A Worker has no files at run time. The page shows code through \`lib/project-files.ts\`, which puts it in the build.
- Keep the \`compatibility_flags\` in \`wrangler.jsonc\`. Without \`fetch_redirect_error\`, the page answers with an error.
- Keep \`@modelcontextprotocol/client\` in \`package.json\`. FrontMCP loads it only when it needs it, but the build fails without it.
`,
  ],
];

const SERVER = [
  ['The same on your computer as on Vercel', 'The same on your computer as on Cloudflare'],
  ['// Rate limits count per instance. Set `redis` to count them across all instances', '// Rate limits count for each running copy of the Worker'],
];

const TYPESCRIPT = [
  [/ {4}"plugins": \[[^]+? {4}\],\n/, ''],
  ['    "next-env.d.ts",\n', ''],
  [/,\n {4}"\.next\/types[^]+?(?=\n {2}\])/, ''],
];

/** The edits that are the same in every template, but for its name. */
const sharedEdits = (template) => [
  ['app/layout.tsx', LAYOUT],
  ['app/page.tsx', PAGE],
  ['app/mcp/[[...path]]/route.ts', [['export const maxDuration = 60;\n\n', '']]],
  ['components/workbench.tsx', WORKBENCH],
  ['components/chat.tsx', CHAT],
  ['components/connect.tsx', CONNECT],
  ['components/build/index.tsx', firstStepOf(template)],
  ['components/build/build-steps.tsx', [['the repository Vercel made for you', 'the repository Cloudflare made for you']]],
  ['lib/site.ts', siteOf(template)],
  ['lib/assistant.ts', [["The shared chat runs it on the server, a visitor's own key runs it in their browser.", "It runs in the visitor's browser, on their own key."]]],
  ['mcp/server.ts', SERVER],
  ['next.config.ts', [[/ {2}\/\/ FrontMCP loads.+\n.+serverExternalPackages.+\n/, '']]],
  ['tests/assistant.spec.ts', ASSISTANT_TEST],
  ['tsconfig.json', TYPESCRIPT],
  ['README.md', readmeOf(template)],
  ['AGENTS.md', AGENTS],
];

const ownEdits = {
  starter: [
    [
      'README.md',
      [
        ["on the visitor's own key or on yours", "on the visitor's own key"],
        ['the server, the chat limits and the forms', 'the server and the forms'],
        ["The chat limits, the browser-only path for a visitor's key, and the forms", "The browser-only path for a visitor's key, and the forms"],
        ['## Add a tool\n', `${ON_CLOUDFLARE}## Add a tool\n`],
      ],
    ],
  ],
  openapi: [
    [
      'wrangler.jsonc',
      [
        ['"frontmcp-starter"', '"frontmcp-openapi"'],
        [
          '"compatibility_flags": ["nodejs_compat", "fetch_redirect_error"],',
          '// global_fetch_strictly_public lets it call your API also when that is a Worker of the same account\n  "compatibility_flags": ["nodejs_compat", "fetch_redirect_error", "global_fetch_strictly_public"],',
        ],
      ],
    ],
    [
      'components/build/index.tsx',
      [
        ["{ path: '.env.local', code: 'API_URL=https://api.example.com/v1' }", `{ path: 'wrangler.jsonc', code: '"vars": { "API_URL": "https://api.example.com/v1" },' }`],
        ["{ path: '.env.local', code: 'API_KEY=your-api-key' }", "{ path: 'Terminal', code: '# For your Worker\\nnpx wrangler secret put API_KEY\\n\\n# For your computer\\necho \"API_KEY=your-api-key\" > .dev.vars' }"],
      ],
    ],
    [
      'components/build/build-steps.tsx',
      [[/On Vercel, add API_URL[^']+/, 'Then delete the sample API, and the story that is about it. The README has the steps.']],
    ],
    [
      'README.md',
      [
        ['the server, the sample API, the chat limits and the forms', 'the server, the sample API and the forms'],
        ["The chat limits, the browser-only path for a visitor's key, and the forms", "The browser-only path for a visitor's key, and the forms"],
        ['## Bring your own API\n', `${ON_CLOUDFLARE}## Bring your own API\n`],
        [
          "in `.env.local` and in your project's settings on Vercel.",
          'in `wrangler.jsonc`: `"vars": { "API_URL": "https://api.example.com/v1" }`. The value may not end in a slash.',
        ],
        ['4. Delete the sample API in `app/api/hotel`,', '4. In `mcp/api-url.ts`, keep one line: `export const apiUrl = process.env.API_URL!;`\n5. Delete the sample API in `app/api/hotel`,'],
        [
          'Set `API_KEY`, and add one line',
          'Store the key with `npx wrangler secret put API_KEY`. For your computer, write `API_KEY=your-api-key` in `.dev.vars`, which git ignores. Then add one line',
        ],
        [
          /`app\/api\/hotel` is part of this app, and [^]+?(?=\n\n## Where)/,
          `\`app/api/hotel\` is part of this Worker. A Worker can't be sure to reach its own address, so \`mcp/api-url.ts\` hands the requests for the sample to its code, and none leaves the Worker. That is only for the sample: with \`API_URL\` set, every call goes to your API over the network.

The rooms and bookings are made up, nothing is stored, and what could change or reveal something needs a key that nobody has until you set \`API_KEY\`. You can open the sample yourself at \`/api/hotel/rooms/attic\`.`,
        ],
      ],
    ],
  ],
  'code-mode': [
    ['wrangler.jsonc', [['"frontmcp-starter"', '"frontmcp-code-mode"']]],
    ['app/plain/mcp/[[...path]]/route.ts', [['export const maxDuration = 60;\n\n', '']]],
    ['mcp/script-limits.ts', [['never hands it to Node.js. The default runtime does not work on Vercel', 'never runs it as code. The default runtime does not work on Workers']]],
    ['AGENTS.md', [['The default runtime fails on Vercel.', 'The default runtime fails on Workers.']]],
    [
      'README.md',
      [
        ["on the visitor's own key or on yours", "on the visitor's own key"],
        ['the tools, the sandbox, the chat limits', 'the tools and the sandbox'],
        ["is counted, the chat limits, and the browser-only path", 'is counted, and the browser-only path'],
        ['does not work on Vercel: its package is not part of the deployment, and every script fails.', "does not work on Workers: it runs a script as code, and a Worker can't run code it gets as text."],
        ['On Vercel all visitors', 'All visitors'],
        ['for each running instance.', 'for each running copy of the Worker.'],
        ['## Add a tool\n', `${ON_CLOUDFLARE}## Add a tool\n`],
      ],
    ],
  ],
};

/** A starter with a file of its own names what it does not share, and says it there in its own way. */
export function editsOf(template) {
  const own = STARTERS[template];
  if (!own) return [...sharedEdits(template), ...ownEdits[template]];
  return [...sharedEdits(template).filter(([file]) => !own.INSTEAD.includes(file)), ['app/layout.tsx', pictureOf(template)], ...own.EDITS];
}

const PACKAGE = {
  starter: {
    description: 'A TypeScript MCP server with tools, an in-chat widget and tests, plus a page where you can call every tool.',
    cloudflare: { label: 'FrontMCP Starter', products: ['Workers'], categories: ['starter', 'ai'] },
  },
  openapi: {
    description: 'Turn an OpenAPI file into an MCP server, and pick the operations the model may see.',
    cloudflare: { label: 'OpenAPI to MCP', products: ['Workers'], categories: ['ai'] },
  },
  'code-mode': {
    description: 'A TypeScript MCP server with 41 tools that a model calls with one script, in a sandbox.',
    cloudflare: { label: 'Code Mode MCP Server', products: ['Workers'], categories: ['ai'] },
  },
};

const SCRIPTS = {
  dev: 'vite dev --port 3000',
  build: 'vite build',
  start: 'wrangler dev --config dist/server/wrangler.json',
  deploy: 'wrangler deploy --config dist/server/wrangler.json',
};

/** FrontMCP loads it only when it needs it. */
export const MCP_CLIENT = { '@modelcontextprotocol/client': '^2.6.0' };

const ADDED_DEPENDENCIES = {
  ...MCP_CLIENT,
  'react-server-dom-webpack': '^19.3.1',
  vinext: '^1.4.9',
};

const ADDED_DEV_DEPENDENCIES = {
  '@cloudflare/vite-plugin': '^1.72.4',
  '@vitejs/plugin-react': '^6.4.0',
  '@vitejs/plugin-rsc': '^0.5.41',
  vite: '^8.4.6',
  wrangler: '^4.177.0',
};

export function packageOf(template, { name, version, scripts, dependencies, devDependencies, ...rest }) {
  const { '@upstash/redis': _redis, botid: _botid, esbuild: _esbuild, next: _next, ...kept } = dependencies;
  const { ioredis: _ioredis, ...keptForWork } = devDependencies;
  const own = STARTERS[template]?.packagesOf?.(dependencies);
  return {
    name,
    version,
    ...(STARTERS[template]?.ABOUT ?? PACKAGE[template]),
    ...rest,
    scripts: { ...scripts, ...SCRIPTS },
    dependencies: sortByName({ ...kept, ...ADDED_DEPENDENCIES, ...own?.dependencies }),
    devDependencies: sortByName({ ...keptForWork, ...ADDED_DEV_DEPENDENCIES, ...own?.devDependencies }),
  };
}

export const sortByName = (packages) => Object.fromEntries(Object.entries(packages).sort(([one], [other]) => (one < other ? -1 : 1)));
