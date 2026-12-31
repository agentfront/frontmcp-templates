import {
  AGENTS_BASE,
  nameOf,
  NODE_MODULES_RULE,
  onCloudflare,
  README_CHAT,
  readmeTop,
  RUNTIME_PACKAGES,
  SITE_WITHOUT_STORES,
  VISIT_COMMENT,
  VITEST_NEXT,
  VITEST_RUNTIME,
  withObject,
} from '../shared.mjs';

export const ABOUT = {
  description: 'A TypeScript MCP server that lets an AI do small things by itself, and makes it wait for a person for big ones.',
  cloudflare: { label: 'MCP Approvals', products: ['Workers', 'Durable Objects'], categories: ['ai'] },
};

export const FOLDERS = ['stores', 'limits'];
export const WITHOUT = ['desk/redis-store.ts'];

/** The shared edits that do not fit this starter. */
export const INSTEAD = ['README.md', 'AGENTS.md'];

export const packagesOf = () => ({ devDependencies: RUNTIME_PACKAGES });

const PASSWORD_ON_CLOUDFLARE = `For one desk behind a password, store the password as a secret of the Worker:

\`\`\`bash
npx wrangler secret put APPROVER_PASSWORD
\`\`\`

For your own computer, write \`APPROVER_PASSWORD=…\` in \`.dev.vars\`, which git ignores.`;

const README = [
  ...readmeTop('approvals'),
  [
    'The button also adds an Upstash Redis store, which remembers what was paid.',
    'There is nothing to fill in, but [plan on Workers Paid](#on-cloudflare). The deployment brings its own store, a Durable Object, which remembers what was paid.',
  ],
  ["on the visitor's own key or on yours", "on the visitor's own key"],
  ['## How a yes works\n', '<!-- dash-content-end -->\n\n## How a yes works\n'],
  ['The page shows the address of your MCP server, and keeps its refunds in memory.', 'The page shows the address of your MCP server. The refunds are in a Durable Object there too, in `.wrangler/`.'],
  ['# the rules, the way in, the chat limits', '# the rules, the way in, and the store in the runtime of Workers'],
  [/To run the rules on Redis too[^]+?`MEMORY_STORE=on npm start`\.\n\n/, `\`npm run build && npm start\` runs the finished Worker on your own computer.\n\n${onCloudflare('The page and the MCP server are one Worker. It has one binding, `REFUNDS`, for the Durable Object that remembers the refunds. Every desk has an object of its own.', PASSWORD_ON_CLOUDFLARE)}`],
  [/\| `KV_REST_API_URL`.+\n/, ''],
  [/\| `MEMORY_STORE`.+\n/, ''],
  [/\| `SHARED_CHAT`.+\n/, ''],
  [/\| `CHAT_MODEL`.+\n/, ''],
  ['One desk, behind this password. At least 12 characters', 'One desk, behind this password. At least 12 characters. A secret of the Worker'],
  ['Without a store, a deployment pays nothing, not even small refunds: it could not count what a ticket got already.', 'Cloudflare runs one copy of each object, wherever the requests come from. It compares and saves in one step, so 20 calls at the same moment pay once.'],
  ['`guide/tell-someone.ts` has the code.', '`guide/tell-someone.ts` has the code. It needs the address of your site in `vars` in `wrangler.jsonc`: `"SITE_URL": "https://your-app.your-name.workers.dev"`.'],
  ["On Vercel all visitors who aren't signed in share them, for each running instance.", "All visitors who aren't signed in share them, for each running copy of the Worker."],
  ['| `desk/refunds.ts`, `desk/*-store.ts` | Saving a change in one step, in memory or in Redis |', '| `desk/refunds.ts`, `desk/refund-store.ts` | Saving a change in one step, in a Durable Object. `desk/memory-store.ts` is for tests |\n| `worker.ts`, `wrangler.jsonc` | The Worker and its binding |'],
  ['the chat limits, and the browser-only path', 'and the browser-only path'],
  ...README_CHAT,
];

const AGENTS = [
  ...AGENTS_BASE,
  NODE_MODULES_RULE,
  ["- Without a store, a deployment pays nothing. Don't add a way around that.", "- The refunds are in the Durable Object of `desk/refund-store.ts`. Don't keep them in memory: a Worker runs in many copies, and forgets.\n- Never wait between looking and writing in a Durable Object. Another request can come in while it waits.\n- Changed what a Durable Object keeps? Then it still finds the old data after a deployment."],
  ['It runs on every store: set `TEST_REDIS_URL` and `TEST_REDIS_TOKEN` to an Upstash database for tests to include Redis.', 'It runs in memory, and on the Durable Object in the runtime of Workers.'],
];

const STORE_TEST = [
  ["import { Redis } from '@upstash/redis';\nimport { afterEach, beforeEach,", 'import { afterAll, afterEach, beforeEach,'],
  ["import { redisStore } from '@/desk/redis-store';\n", "import { objectStore } from '@/desk/open-store';\n"],
  ["import { findTicket } from '@/mcp/tickets';\n", "import { findTicket } from '@/mcp/tickets';\n\nimport { runObject } from './helpers/workers-runtime';\n"],
  [/\/\*\* An empty Redis with[^]+?const stores: \[string, Store \| undefined\]\[\] = \[/, "const runtime = await runObject<Parameters<typeof objectStore>[0]>('desk/refund-store.ts', 'RefundStore');\nafterAll(runtime.stop);\n\nconst stores: [string, Store][] = ["],
  [/ {2}\['Redis', url.+\n/, "  ['a Durable Object', objectStore(await runtime.open())],\n"],
  ["beforeEach(({ skip }) => {\n    if (!store) skip('set TEST_REDIS_URL to run it');\n", 'beforeEach(() => {\n'],
  ['store!', 'store', 'every'],
  [
    "describe('the tools', () => {",
    `describe('after the Worker restarts', () => {
  it('still knows what was paid, which yes was not used, and who is signed in', async () => {
    const [deskId, key] = [newDeskId(), newDeskId()];
    const before = objectStore(await runtime.open());
    const desk = new RefundDesk(before, deskId);
    await desk.refund(cheap, 18_00);
    const held = await desk.refund(ticket, 240_00);
    if (held.kind !== 'waiting') throw new Error(held.kind);
    await desk.decide({ requestId: held.request.id, isYes: true });
    await before.startSession(key, 60);

    await runtime.restart();
    const store = objectStore(await runtime.open());
    const again = new RefundDesk(store, deskId);
    expect((await again.refund(cheap, 18_00)).kind).toBe('already-paid');
    expect((await again.refund(ticket, 240_00)).kind).toBe('paid');
    expect(await store.hasSession(key)).toBe(true);
  });

  it('counts tries together, also when they come at the same moment', async () => {
    const signIns = (await runtime.open()).getByName('sign-ins');
    const counters = [{ key: 'visitor', max: 5, seconds: 60 }, { key: 'everyone', max: 100, seconds: 60 }];
    const tries = await Promise.all(Array.from({ length: 12 }, () => signIns.count(counters)));
    expect(tries.filter((full) => full === -1)).toHaveLength(5);
    await runtime.restart();
    expect(await (await runtime.open()).getByName('sign-ins').count(counters)).toBe(0);
  });
});

describe('the tools', () => {`,
  ],
  ["it.each([240, 18])('pay nothing in a deployment without a store: %i euros'", "it.each([240, 18])('pay nothing in a Worker without its Durable Object: %i euros'"],
];

const ACCESS_TEST = [
  ["it('gets a link to the address it sees, also behind a proxy'", "it('gets a link to the address it called, whatever a header says'"],
  ['new Request(`http://localhost:3000/desk/${desk}/mcp`, {', 'new Request(`${SITE}/desk/${desk}/mcp`, {'],
  ["headers: { host: 'localhost:3000', 'x-forwarded-host': 'trains.example', 'x-forwarded-proto': 'https',", "headers: { host: 'evil.example', 'x-forwarded-host': 'evil.example', 'x-forwarded-proto': 'http',"],
];

export const EDITS = [
  ['wrangler.jsonc', [nameOf('approvals'), ...withObject('REFUNDS', 'RefundStore')]],
  ['vitest.config.ts', [VITEST_RUNTIME, VITEST_NEXT]],
  ['app/page.tsx', [[/\/\*\* The settings are read on every visit.+/, VISIT_COMMENT]]],
  ['app/desk/[desk]/mcp/[[...path]]/route.ts', [['export const maxDuration = 60;\n\n', '']]],
  [
    'lib/source.ts',
    [
      ["import { readFileSync } from 'node:fs';\nimport { join } from 'node:path';\n", "import { readProjectFile } from './project-files';\n"],
      ["readFileSync(join(process.cwd(), 'mcp/tools', file), 'utf8').trim()", 'readProjectFile(`mcp/tools/${file}`)'],
      ["readFileSync(join(process.cwd(), 'guide', file), 'utf8').trim()", 'readProjectFile(`guide/${file}`)'],
      ["readFileSync(join(process.cwd(), 'desk/rules.ts'), 'utf8')", "readProjectFile('desk/rules.ts')"],
    ],
  ],
  ['lib/site.ts', SITE_WITHOUT_STORES],
  [
    'desk/memory-store.ts',
    [
      [/\/\/ Next\.js may load[^]+?const desks = .+\nconst sessions = .+/, 'const desks = new Map<string, MemoryDesk>();\nconst sessions = new Map<string, number>();'],
      ['/** For one process, such as your computer. It forgets everything when that process ends. */', '/** For the tests that run in Node.js. The Worker keeps the refunds in refund-store.ts. */'],
    ],
  ],
  [
    'desk/sign-in-limits.ts',
    [
      [/import \{ Redis \}[^]+?import \{ hasRedis \} from '\.\/open-store';\n/, "import { visitorOf } from '@/lib/visitor';\n\nimport { countTries } from './open-store';\n"],
      [/\/\*\* For one process\. Redis counts[^]+?const memoryCount = countInMemory\(\);\n\n/, ''],
      [/ {2}const count = hasRedis\(\).+\n/, ''],
      ['return (await count(counters)) === -1;', 'return (await countTries(counters)) === -1;'],
    ],
  ],
  ['app/api/desk/route.ts', [['Add Upstash Redis to the project, and deploy again.', 'Put the Durable Object back into wrangler.jsonc, and deploy again.']]],
  ['mcp/refund-tool.ts', [['to add an Upstash Redis store to the project and deploy again.', 'to put the Durable Object back into wrangler.jsonc, and to deploy again.']]],
  ['guide/tell-someone.ts', [['https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}/approvals', '${process.env.SITE_URL}/approvals']]],
  [
    'components/build/index.tsx',
    [
      ['npx vercel env add APPROVER_PASSWORD production\nnpx vercel --prod', 'npx wrangler secret put APPROVER_PASSWORD'],
      ["tell: [sourceOfGuide('tell-someone.ts', 'desk'), { path: 'desk/refunds.ts', code: TELL }]", "tell: [sourceOfGuide('tell-someone.ts', 'desk'), { path: 'desk/refunds.ts', code: TELL }, { path: 'wrangler.jsonc', code: SITE }]"],
      ['const PASSWORD = `', 'const SITE = `"vars": { "SITE_URL": "https://your-app.your-name.workers.dev" },`;\n\nconst PASSWORD = `'],
    ],
  ],
  [
    'components/desk/index.tsx',
    [
      ['This deployment has no store yet', 'This Worker has no store'],
      ['So it pays nothing at all until it has one.', 'So it pays nothing at all until it has one again.'],
      ['<li>In Vercel, open your project, then Storage, and add Upstash Redis.</li>', '<li>Put the Durable Object REFUNDS back into wrangler.jsonc.</li>'],
      [/ {6}<p className="mt-1 max-w-prose text-muted">\n {8}Running it as one process[^]+?<\/p>\n/, ''],
    ],
  ],
  ['tests/refunds.spec.ts', STORE_TEST],
  ['tests/access.spec.ts', ACCESS_TEST],
  ['tests/guide.spec.ts', [["vi.stubEnv('VERCEL_PROJECT_PRODUCTION_URL', 'trains.example')", "vi.stubEnv('SITE_URL', 'https://trains.example')"]]],
  [
    'playwright.config.ts',
    [
      ['const serve = (at: string, env: Record<string, string>) => ({', '/** Each server starts with an empty store of its own. */\nconst serve = (at: string, settings: string[]) => ({'],
      ['npm run start -- -p ${new URL(at).port}`', 'npm run start -- --port ${new URL(at).port} --persist-to ${mkdtempSync(join(tmpdir(), \'refunds-\'))} ${settings.map((setting) => `--var ${setting}`).join(\' \')}`'],
      ["  env: { MEMORY_STORE: 'on', ...env },\n", ''],
      ['[serve(url, {}), serve(lockedUrl, { APPROVER_PASSWORD })]', '[serve(url, []), serve(lockedUrl, [`APPROVER_PASSWORD:${APPROVER_PASSWORD}`])]'],
      ["import { defineConfig, devices } from '@playwright/test';\n", "import { mkdtempSync } from 'node:fs';\nimport { tmpdir } from 'node:os';\nimport { join } from 'node:path';\n\nimport { defineConfig, devices } from '@playwright/test';\n"],
    ],
  ],
  ['README.md', README],
  ['AGENTS.md', AGENTS],
];
