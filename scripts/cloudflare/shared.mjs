/** Texts and edits that several Cloudflare versions share. */

export const REPOSITORY = 'agentfront/frontmcp-templates';
export const EXAMPLE_ADDRESS = 'https://your-app.your-name.workers.dev';

export const deployButton = (template) =>
  `[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/${REPOSITORY}/tree/main/${template}/cloudflare)`;

/** The start of a README, up to the text under the button. */
export const readmeTop = (template) => [
  [/^(# .+)\n\n(.+)\n\n(!\[.+)\n\n.+Deploy with Vercel.+\n/, `$1\n\n$3\n\n${deployButton(template)}\n\n<!-- dash-content-start -->\n\n$2\n`],
  ['It runs in a Next.js app', 'It runs on Cloudflare Workers'],
  ['](./app/opengraph-image.png)', '](./public/opengraph-image.png)'],
];

/** The shared chat is not in a Cloudflare version. */
export const README_CHAT = [
  ['A visitor can always chat on their own key.', 'A visitor can chat on their own key.'],
  [/To let visitors chat without a key[^]+?(?=## Where things are)/, ''],
  ['| `app/api/chat/` | The shared chat |\n', ''],
];

export const WORKER_RULES = `- A Worker has no files at run time. The page shows code through \`lib/project-files.ts\`, which puts it in the build.
- Keep the \`compatibility_flags\` in \`wrangler.jsonc\`. Without \`fetch_redirect_error\`, the page answers with an error.
- Keep \`@modelcontextprotocol/client\` in \`package.json\`. FrontMCP loads it only when it needs it, but the build fails without it.
`;

export const AGENTS_BASE = [
  ['inside a Next.js app.', 'on Cloudflare Workers.'],
  ['`app/` and `components/`.', '`app/` and `components/`. It is written as for Next.js 16, and vinext builds it for Workers.'],
  ['- The shared chat costs money. Count every message with `takeMessage` before you call a model.\n', WORKER_RULES],
  [/\n<!-- BEGIN:nextjs-agent-rules -->[^]+$/, ''],
];

/** The page shows files that the build put in, because a Worker can't read any. */
export const SOURCE = [
  ["import { readFileSync } from 'node:fs';\nimport { join } from 'node:path';\n", "import { readProjectFile } from './project-files';\n"],
  ["const read = (path: string) => readFileSync(path, 'utf8').trim();\n\n", ''],
];

/** For a `source.ts` with a list of files that all look the same. */
export const SHOWN_LIST = [
  ['const SHOWN = {\n', 'const SHOWN = [\n'],
  [/ {2}('[^']+'): \(\) => read\(join\(process\.cwd\(\), '[^']+'\)\),/, '  $1,', 'every'],
  [/,\n\};\n\nexport const sourceOf =/, ',\n] as const;\n\nexport const sourceOf ='],
  ['(path: keyof typeof SHOWN): SourceFile => ({ path, code: SHOWN[path]() })', '(path: (typeof SHOWN)[number]): SourceFile => ({ path, code: readProjectFile(path) })'],
];

/** A new build is a new copy of the Worker, so the server needs no look at the time of its files. */
export const serverKeptIn = (name) => [
  ["import { editedAt } from './edited-at';\n", ''],
  [
    new RegExp(`// Next\\.js may load[^]+?const shared = globalThis as \\{ ${name}[^]+?return shared\\.${name}!\\.handler;\\n\\}\\n`),
    `let handler: Promise<WebFetchHandler> | undefined;

function open(): Promise<WebFetchHandler> {
  handler ??= build().catch((error: unknown) => {
    handler = undefined;
    throw error;
  });
  return handler;
}
`,
  ],
  ['const handler = await open();\n  return handler(', 'return (await open())('],
];

export const PLAYWRIGHT_PORT = ['npm run start -- -p ${TEST_PORT}', 'npm run start -- --port ${TEST_PORT}'];

export const nameOf = (template) => ['"frontmcp-starter"', `"frontmcp-${template}"`];

const PAID_PLAN = `Plan on [Workers Paid](https://developers.cloudflare.com/workers/platform/pricing/), which is $5 a month. A fresh copy of the Worker builds the MCP server on its first request, and that takes more than the 10 ms of processor time that the free plan allows.`;

/** `more` says what a deployment needs besides the two commands. */
export const onCloudflare = (whatItIs, more = '') => `## On Cloudflare

${whatItIs} The page is written as for Next.js, and [vinext](https://vinext.dev) builds it for Workers.

\`\`\`bash
npm run build && npm run deploy
\`\`\`

The first time, Wrangler asks you to sign in. The name of the Worker is in \`wrangler.jsonc\`.

${more && `${more}\n\n`}${PAID_PLAN}

`;

/** A Worker with an entry of its own, which exports the classes of its Durable Objects. */
export const withObjects = (objects) => [
  ['"main": "vinext/server/fetch-handler"', '"main": "worker.ts"'],
  [
    '  "observability"',
    `  // The first deployment creates ${Object.keys(objects).length > 1 ? 'them. They are' : 'it. It is'} on the free plan too
  "durable_objects": { "bindings": [${Object.entries(objects).map(([name, className]) => `{ "name": "${name}", "class_name": "${className}" }`).join(', ')}] },
  "migrations": [{ "tag": "v1", "new_sqlite_classes": [${Object.values(objects).map((name) => `"${name}"`).join(', ')}] }],
  "observability"`,
  ],
];

export const withObject = (binding, className) => withObjects({ [binding]: className });

/** The runtime of Workers for tests, and its types. */
export const RUNTIME_PACKAGES = { '@cloudflare/workers-types': '^5.20261217.1', esbuild: '^0.28.0', miniflare: '^5.20261217.0' };

/** The tests run in Node.js, which has no `cloudflare:workers`. */
export const VITEST_RUNTIME = [
  "resolve: { alias: { '@': fileURLToPath(new URL('.', import.meta.url)) } },",
  "resolve: { alias: { '@': fileURLToPath(new URL('.', import.meta.url)), 'cloudflare:workers': fileURLToPath(new URL('tests/helpers/cloudflare-workers.ts', import.meta.url)) } },",
];

/** vinext stands for Next.js in the build, and in the tests too. */
export const VITEST_NEXT = ["'cloudflare:workers': ", "'next/server': 'vinext/shims/server', 'cloudflare:workers': "];

export const VITEST_WIDGETS = [
  ["import { defineConfig } from 'vitest/config';\n", "import { defineConfig } from 'vitest/config';\n\nimport { compiledWidgets } from './compiled-widgets.ts';\n"],
  ['export default defineConfig({\n', 'export default defineConfig({\n  plugins: [compiledWidgets()],\n'],
];

/** The page of a widget is built before the Worker runs, so its path starts in this folder. */
export const WIDGET_FILE = [
  ["import { join } from 'node:path';\n\n", ''],
  [/join\(process\.cwd\(\), ('mcp\/widgets\/[\w.-]+')\)/, '$1'],
];

/** The deployment brings its own store, so the button adds none. */
export const SITE_WITHOUT_STORES = [
  [/\/\*\* .+Upstash Redis.+\n/, ''],
  [/const STORES = .+\n/, ''],
  ['&stores=${encodeURIComponent(JSON.stringify(STORES))}', ''],
];

export const WIDGET_NEXT_CONFIG = [[/\/\*\* The server builds the widget when it starts.+\nconst WIDGET_PACKAGES.+\n\n/, ''], [/ {2}outputFileTracingIncludes: \{\n.+\n {2}\},\n/, '']];

/** The configuration of Vite imports a file with its ending. */
export const TYPESCRIPT_WIDGETS = [['    "noEmit": true,\n', '    "noEmit": true,\n    "allowImportingTsExtensions": true,\n']];

export const VISIT_COMMENT = '/** The settings are read on every visit, so a new one works as soon as the Worker has it. */';

/** The rule about Next.js and node_modules, which some originals have. */
export const NODE_MODULES_RULE = [/- Keep `serverExternalPackages.+\n/, ''];

export const WORKBENCH = [
  ['{ tools, sharedChat }', '{ tools }'],
  ['; sharedChat: boolean }', ' }'],
  [' sharedChat={sharedChat}', ''],
];

const OWN_TRANSPORT = [/new SwitchableTransport\(new DefaultChatTransport\(\{ api.+\}\)\)/, 'new SwitchableTransport()'];

/** All of the chat but the line that shows an error. */
const chatOnOwnKey = (transport = OWN_TRANSPORT) => [
  ['DefaultChatTransport, ', ''],
  ["import { MAX_MESSAGE_LENGTH } from '@/lib/chat-messages';\n", ''],
  [/(function Chat\(\{.*?)sharedChat, /, '$1'],
  [/sharedChat: boolean;\s+/, ''],
  transport,
  ['useState(!sharedChat)', 'useState(true)'],
  ['sharedChat || ownKey', 'ownKey'],
  ["{ownKey ? `On your ${ownKey.providerName} key, straight from this browser.` : 'Free to try, with limits.'}", 'On your {ownKey?.providerName} key, straight from this browser.'],
  ["{ownKey ? 'Change key' : 'Use your own key'}", 'Change key'],
  ['        maxLength={MAX_MESSAGE_LENGTH}\n', ''],
  [/\nfunction readError[^]+$/, ''],
];

export const CHAT_ON_OWN_KEY = chatOnOwnKey();

export const chatWith = (transport) => [...chatOnOwnKey(transport), ['{readError(error)}', "{error.message || 'The assistant could not answer.'}"]];
export const CHAT = chatWith();

/** A workbench where the visitor speaks as one of several people. */
export const WORKBENCH_WITH_PERSON = [
  ['  sharedChat: boolean;\n', ''],
  ['{ sources, sharedChat, holder', '{ sources, holder'],
  [' sharedChat={sharedChat}', ''],
];

/** The example of the secrets belongs to the project, and the file with real ones never does. */
export const GITIGNORE_SECRETS = [['.dev.vars*\n', '.dev.vars*\n!.dev.vars.example\n']];

/** The address of a deployment is a setting. A request never decides it. */
export const withAddress = (whatFails) => [
  '  // The first deployment creates',
  `  // Write the address of your Worker here after the first deployment, such as ${EXAMPLE_ADDRESS}. ${whatFails}
  "vars": { "SITE_URL": "" },
  // The first deployment creates`,
];

/** The button of Cloudflare asks for the secret in .dev.vars.example, and needs nothing in its address. */
export const SITE_WITH_SECRET = [
  ...SITE_WITHOUT_STORES,
  [/const SECRET = .+\n/, ''],
  ['&env=JWT_SECRET&envDescription=${encodeURIComponent(SECRET)}', ''],
];

/** A Durable Object counts for all copies of the Worker. `global` is the name under which an original shares its counts in memory. */
export const limitsWith = (global) => [
  [/import \{ Redis \}[^]+?import \{ hasRest \} from '\.\/setup';\n/, "import { visitorOf } from '@/lib/visitor';\n\nimport { countTries } from './open-store';\n"],
  [
    global
      ? new RegExp(`/\\*\\* For one process\\. Redis counts[^]+?const memoryCount = \\(shared\\.${global}.+\\n\\n`)
      : /\/\*\* For one process\. Redis counts[^]+?const memoryCount = countInMemory\(\);\n\n/,
    '',
  ],
  [/ {2}const count = hasRest\(\).+\n/, ''],
  ['return (await count(counters)) === -1;', 'return (await countTries(counters)) === -1;'],
];

/** Cloudflare refuses a request that brings this header itself, so only a Worker on this computer gets it. */
export const OWN_NETWORK = ["await use({ 'x-real-ip': `10.${randomInt(256)}.${randomInt(256)}.${randomInt(256)}` });", "// Cloudflare refuses a request that brings this header itself\n    await use(process.env.BASE_URL ? {} : { 'cf-connecting-ip': `10.${randomInt(256)}.${randomInt(256)}.${randomInt(256)}` });"];

/** For a README, when a deployment needs its address and a secret. */
export const SETTINGS_ON_CLOUDFLARE = `A deployment needs two settings, and lets nobody in without them. The page says which one is missing.

1. **Its address.** Deploy once, and open the page. Then write its address into \`wrangler.jsonc\`, and deploy again: \`"vars": { "SITE_URL": "${EXAMPLE_ADDRESS}" }\`. A request can't say it, because whoever sends a request can write any address into it.
2. **A secret.** The deploy button asks for it. Otherwise run \`npx wrangler secret put JWT_SECRET\`, and paste what \`openssl rand -hex 32\` answers.`;
