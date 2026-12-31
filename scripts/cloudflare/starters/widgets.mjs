import {
  AGENTS_BASE,
  nameOf,
  onCloudflare,
  README_CHAT,
  readmeTop,
  RUNTIME_PACKAGES,
  serverKeptIn,
  SHOWN_LIST,
  SITE_WITHOUT_STORES,
  SOURCE,
  TYPESCRIPT_WIDGETS,
  VITEST_RUNTIME,
  VITEST_WIDGETS,
  WIDGET_FILE,
  WIDGET_NEXT_CONFIG,
  withObject,
} from '../shared.mjs';

export const ABOUT = {
  description: 'A TypeScript MCP server that answers with a page in the chat: a seat map where people pick and hold seats.',
  cloudflare: { label: 'MCP Widgets', products: ['Workers', 'Durable Objects'], categories: ['ai'] },
};

export const FOLDERS = ['stores', 'compiled-widgets'];

export const WITHOUT = ['mcp/edited-at.ts', 'components/no-store.tsx', 'theater/redis-store.ts', 'tests/helpers/fake-upstash.ts', 'tests/e2e/no-store.spec.ts', 'tests/e2e/two-servers.spec.ts'];

/** The shared edits that do not fit this starter. */
export const INSTEAD = ['README.md', 'AGENTS.md'];

export const packagesOf = ({ '@frontmcp/sdk': version }) => ({ devDependencies: { ...RUNTIME_PACKAGES, '@frontmcp/uipack': version } });

const README = [
  ...readmeTop('widgets'),
  [
    'The button adds an Upstash Redis store, which remembers the held seats.',
    'There is nothing to fill in, but [plan on Workers Paid](#on-cloudflare). The deployment brings its own store, a Durable Object, which remembers the held seats.',
  ],
  ["It runs on the visitor's own key or on yours.", "It runs on the visitor's own key."],
  ['## How it works\n', '<!-- dash-content-end -->\n\n## How it works\n'],
  ["ui: { template: { file: join(process.cwd(), 'mcp/widgets/seat-map.widget.tsx') } },", "ui: { template: { file: 'mcp/widgets/seat-map.widget.tsx' } },"],
  ['The server builds the page once, when it starts. It has everything in it, React too, about 280 KB.', '`npm run build` makes the page, in `compiled-widgets.ts`, because a Worker has no files. The page has everything in it, React too, about 280 KB.'],
  ['| Held seats | Upstash Redis. On your own computer, in memory | 5 minutes |', '| Held seats | A Durable Object for each show in each hall, in `theater/seat-store.ts` | 5 minutes. Then the object deletes everything it has |'],
  ['| Counts of the shared chat | The same store, by a hash of the network address | 30 days |\n', ''],
  ['Without a store, a deployment shows the seats and holds none, and the page says what to do.', 'Cloudflare runs one copy of each object, wherever the requests come from. It looks and holds in one step, so two people never get one seat.'],
  ['The page shows the address of your MCP server, and keeps everything in memory.', 'The page shows the address of your MCP server. The held seats are in a Durable Object there too, in `.wrangler/`.'],
  ['npm test             # the rules, the attacks, the answers of the server', 'npm test             # the rules, the attacks, the answers of the server, and the store in the runtime of Workers'],
  ['on a desktop and a phone size, and without a store', 'on a desktop and a phone size'],
  [/To test Redis, and two servers[^]+?`npm run build && npm start` is a production server.+\n\n\| Setting[^]+?`CHAT_MODEL`.+\n\n/, `\`npm run build && npm start\` runs the finished Worker on your own computer. ChatGPT and Claude can't reach your computer: deploy first, or use a tunnel.\n\n${onCloudflare('The page and the MCP server are one Worker. It has one binding, `SEATS`, for the Durable Object that keeps the held seats.')}`],
  ['- A widget that needs another package is built on the server when it starts. Add the package to `WIDGET_PACKAGES` in `next.config.ts`, or the deployment is missing it and the page stays empty.', '- A widget has to be in `mcp/widgets/`, and its name has to end in `.widget.tsx`. The build finds it there. It may import other packages.'],
  [
    /We tested the widget there, in Chrome, and in ChatGPT[^]+?They may show it a little differently/,
    'We tested the widget there, in Chrome, with the Worker that `npm run build` makes, in `wrangler dev`. The same widget opened in ChatGPT on the web on December 30, 2026, from the Next.js version of this server, and the model knew the picked seats. We have not tried this version in ChatGPT, Claude or another AI app yet. They may show it a little differently',
  ],
  ['| `theater/open-store.ts`, `redis-store.ts`, `memory-store.ts` | Where held seats are kept |', '| `theater/open-store.ts`, `seat-store.ts` | Where held seats are kept. `memory-store.ts` is for tests |\n| `worker.ts`, `wrangler.jsonc` | The Worker and its binding |\n| `compiled-widgets.ts` | Builds the widgets |'],
  ['the chat limits, and the browser-only path', 'and the browser-only path'],
  ...README_CHAT,
];

const AGENTS = [
  ...AGENTS_BASE,
  ['- Without a store, a deployment holds nothing. Don\'t fall back to memory there: two machines would give one seat to two people.', "- The held seats are in the Durable Object of `theater/seat-store.ts`. Don't keep them in memory: a Worker runs in many copies, and two would give one seat to two people.\n- Never wait between looking and writing in a Durable Object. Another request can come in while it waits.\n- Changed what a Durable Object keeps? Then it still finds the old data after a deployment. A new class needs a new entry in `migrations` in `wrangler.jsonc`."],
  ['A package that a widget imports must be in `WIDGET_PACKAGES` in `next.config.ts`. Otherwise it works on your computer, and is an empty page in a deployment.', 'The build makes its page, with `compiled-widgets.ts`. So a widget has to be in `mcp/widgets/`, its name ends in `.widget.tsx`, and `ui.template.file` is its path from this folder.'],
  [' Set `TEST_REDIS_URL` to an empty Redis, and the tests also run on Redis and on two servers.', ' `npm test` runs the Durable Object in the runtime of Workers.'],
];

const STORE_TEST = [
  ["import { Redis } from '@upstash/redis';\nimport { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';", "import { afterAll, afterEach, describe, expect, it, vi } from 'vitest';"],
  ["import { openStore } from '@/theater/open-store';\nimport { redisStore } from '@/theater/redis-store';\n", "import { objectStore, openStore } from '@/theater/open-store';\n"],
  ["import { serveUpstash } from './helpers/fake-upstash';", "import { runObject } from './helpers/workers-runtime';"],
  [/\/\*\* An empty Redis for tests[^]+?afterAll\(\(\) => closeUpstash\?\.\(\)\);/, "const runtime = await runObject<Parameters<typeof objectStore>[0]>('theater/seat-store.ts', 'SeatStore');\nafterAll(runtime.stop);"],
  ['const stores: [string, Store | undefined][] = [', 'const stores: [string, Store][] = ['],
  ["['Redis', TEST_REDIS_URL ? redisStore(new Redis(upstash)) : undefined],", "['a Durable Object', objectStore(await runtime.open())],"],
  ['  const run = store ? it : it.skip;\n\n', ''],
  [/\n {2}run\(/, '\n  it(', 'every'],
  ['store!.', 'store.', 'every'],
  [
    "describe('the box office', () => {",
    `it('still knows what is held after the Worker restarts', async () => {
  const shelf = randomUUID();
  await objectStore(await runtime.open()).hold(shelf, ['A1'], 'MINE', MINUTES);
  await runtime.restart();
  const store = objectStore(await runtime.open());
  expect(await store.hold(shelf, ['A1'], 'YOURS', MINUTES)).toEqual(['A1']);
  expect(await store.release(shelf, 'MINE')).toEqual(['A1']);
});

describe('the box office', () => {`,
  ],
  ["it('holds nothing in a deployment without a store, and still shows what is sold'", "it('holds nothing in a Worker without its Durable Object, and still shows what is sold'"],
  ["    vi.stubEnv('MEMORY_STORE', 'on');\n    expect(openStore()).toBe(memoryStore);\n", ''],
];

export const EDITS = [
  ['wrangler.jsonc', [nameOf('widgets'), ...withObject('SEATS', 'SeatStore')]],
  ['vitest.config.ts', [VITEST_RUNTIME, ...VITEST_WIDGETS]],
  ['tsconfig.json', TYPESCRIPT_WIDGETS],
  ['lib/source.ts', [...SOURCE, ...SHOWN_LIST, ["read(join(process.cwd(), 'guide', file))", 'readProjectFile(`guide/${file}`)']]],
  ['lib/site.ts', SITE_WITHOUT_STORES],
  ['next.config.ts', WIDGET_NEXT_CONFIG],
  ['mcp/server.ts', [...serverKeptIn('theaterServer'), ["import { ShowSeatsTool } from './tools/show-seats';\n", "import { ShowSeatsTool } from './tools/show-seats';\nimport './widget-files';\n"], ['The server and its widget are built on the first one', 'The server is built on the first one']]],
  ['mcp/tools/show-seats.ts', WIDGET_FILE],
  ['guide/show-poster.ts', WIDGET_FILE],
  [
    'mcp/tools/hold-seats.ts',
    [['This server has no store for its seats yet. The person who runs it has to add an Upstash Redis store to the project, and deploy again.', 'This server has no store for its seats. The person who runs it has to put the Durable Object back into wrangler.jsonc, and deploy again.']],
  ],
  [
    'theater/memory-store.ts',
    [
      [/\/\/ Next\.js may load[^]+?\?\?= new Map\(\)\);/, 'const shelves = new Map<string, Shelf>();'],
      ['/** For one process, such as your computer. It forgets everything when that process ends. */', '/** For the tests that run in Node.js. The Worker keeps the seats in seat-store.ts. */'],
    ],
  ],
  ['app/page.tsx', [["import { NoStore } from '@/components/no-store';\n", ''], ["import { hasStore } from '@/theater/open-store';\n", ''], ['      {!hasStore() && <NoStore />}\n', ''], ['/** The settings are read on every visit, so a store counts as soon as the server starts with it. */', '/** The page asks the server for its tools on every visit. */']]],
  [
    'components/build/build-steps.tsx',
    [['The server builds it once when it starts, and the answer', '<Mono>npm run build</Mono> makes a page of it, and the answer']],
  ],
  [
    'tests/helpers/theater-page.ts',
    [
      ["import { randomInt } from 'node:crypto';\n\n", ''],
      ["test as base, type Locator", "type Locator"],
      [/\/\*\* Every test comes from a network of its own[^]+?\n\}\);\n/, "export { test } from '@playwright/test';\n"],
    ],
  ],
  ['tests/box-office.spec.ts', STORE_TEST],
  ['README.md', README],
  ['AGENTS.md', AGENTS],
];
