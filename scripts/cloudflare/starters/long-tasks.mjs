import {
  AGENTS_BASE,
  nameOf,
  onCloudflare,
  README_CHAT,
  readmeTop,
  RUNTIME_PACKAGES,
  serverKeptIn,
  SHOWN_LIST,
  SOURCE,
  TYPESCRIPT_WIDGETS,
  VITEST_RUNTIME,
  VITEST_WIDGETS,
  WIDGET_FILE,
  withObjects,
} from '../shared.mjs';

export const ABOUT = {
  description: 'A TypeScript MCP server for work that takes longer than a chat waits. It answers at once, and the work goes on in Cloudflare Workflows.',
  cloudflare: { label: 'MCP Long Tasks', products: ['Workers', 'Workflows', 'Durable Objects'], categories: ['ai'] },
};

export const FOLDERS = ['stores', 'compiled-widgets'];
export const WITHOUT = ['instrumentation.ts', 'mcp/edited-at.ts', 'observatory/pages.ts', 'tests/helpers/fake-upstash.ts'];

/** The shared edits that do not fit this starter. */
export const INSTEAD = ['README.md', 'AGENTS.md', 'next.config.ts', 'mcp/server.ts'];

export const packagesOf = ({ '@frontmcp/sdk': version }) => ({ devDependencies: { ...RUNTIME_PACKAGES, '@frontmcp/uipack': version } });

const PRICES = 'https://developers.cloudflare.com/workflows/reference/pricing/';
const LIMITS = 'https://developers.cloudflare.com/workflows/reference/limits/';
const WORKER_LIMITS = 'https://developers.cloudflare.com/workers/platform/limits/';

const COSTS = `One picture is 27 steps, if every wait is counted as one: 12 exposures, 11 pauses, 3 for the question and 1 for the end. The steps return 12 stacks, 0.6 MB together, which the engine keeps for a day. With [the prices of December 2026](${PRICES}):

- **Workers Free** has 3,000 steps a day. That is about 110 pictures. But plan on Workers Paid, because [the free plan allows 10 ms of computing](#on-cloudflare) for a request.
- **Workers Paid** is $5 a month, with 500,000 steps. That is about 18,500 pictures. 1,000 more are about $0.22. At the limit of 60 an hour, day and night, the steps of a month are about $6 more.
- **While the telescope waits**, no Worker runs, and you pay for no computing.
- **The page in the chat** asks every 2 seconds, about 60 times for a picture. Every question is a request to the Worker and one to a Durable Object. The page asks less often when the server fails, and not at all when nobody looks at it.

This is an estimate. We have not seen a bill for it.

`;

const KEPT = `| What | Where | How long |
| --- | --- | --- |
| The picture and its log | A Durable Object for each picture, in \`observatory/picture-store.ts\` | A day after the start. Then the object deletes everything it has |
| What the steps returned | Cloudflare Workflows | A day after the end |
| When pictures started, by a hash of the id | One Durable Object, in \`observatory/start-counter.ts\` | An hour |
| The id | In the chat, and in the browser that started a picture on the page | Until the chat or the browser's data is deleted |

On your own computer, all of it is in \`.wrangler/\`.

Cloudflare does not say on which version of your code a waiting picture goes on after a deployment. The engine finds a step again by its name. So let open pictures end before you change the names or the order of the steps.

`;

const README = [
  ...readmeTop('long-tasks'),
  ['[Vercel Workflow](https://vercel.com/docs/workflows)', '[Cloudflare Workflows](https://developers.cloudflare.com/workflows/)'],
  ['There is nothing to fill in: no secret, no store.', 'There is nothing to fill in, but [plan on Workers Paid](#on-cloudflare). The deployment brings its own engine and stores.'],
  ['and the log, the failed step and its second attempt come from the engine.', 'and the failed step really runs a second time. The steps write the log as they go.'],
  ["It runs on the visitor's own key or on yours.", "It runs on the visitor's own key."],
  ['## How it works\n', '<!-- dash-content-end -->\n\n## How it works\n'],
  ['The workflow opens a question and sleeps. `answer_question` wakes it.', 'The workflow asks a question and waits. `answer_question` wakes it.'],
  ["`get_picture` reads the engine's log, and", '`get_picture` reads what the steps wrote down, and'],
  [
    /for \(let number = 1;[^]+?\n\}\n```\n/,
    `for (let number = 1; number <= EXPOSURES; number++) {
  if (number === RULES.cloudsAfter + 1 && (await askAboutClouds(key, step)) === 'stop') break;
  if (number > 1) await step.sleep(\`wait for exposure \${number}\`, order.secondsBetween * 1000);
  const stackSoFar = stack;
  stack = await step.do(\`exposure \${number}\`, AGAIN, ({ attempt }) => takeExposure(order, key, number, attempt, stackSoFar));
}
\`\`\`
`,
  ],
  [
    /for a tool, and a function on Vercel may run[^]+?each step gets the time of a function\./,
    `for a tool. When the caller is gone, a Worker has [30 seconds](${WORKER_LIMITS}) to finish. FrontMCP's own tasks and jobs run in the process of the server. That is right for a server that stays up. A Worker does not: nothing starts them again when it is gone. A workflow can pause for [up to 5 years](${LIMITS}), and a step has no limit of time.`,
  ],
  ['so nobody finds a key in the Vercel dashboard. The engine\'s own names for a run never leave the server.', 'so nobody finds a key in the Cloudflare dashboard. The name of a run never leaves the server.'],
  ["or the engine's own names", 'or the name of a run'],
  ['| The engine lists the runs of all instances. Two starts at the same moment on two instances can both get in |', '| One Durable Object counts for all copies of the Worker, in one step. Two starts at the same moment never get the same place |'],
  ['| In the memory of each instance |', '| In the memory of each running copy of the Worker |'],
  [/The address comes from the `X-Forwarded-For` header[^]+?only the first two limits hold\./, 'The address comes from the `CF-Connecting-IP` header. Cloudflare writes it, and refuses a request that brings one.'],
  [/We measured one picture on our own computer[^]+?(?=## What is kept, and where\n)/, COSTS],
  [/\| What \| Where \| How long \|[^]+?(?=## Run it\n)/, KEPT],
  ['You need Node.js 24 or later, and no Vercel account.', 'You need Node.js 24 or later, and no Cloudflare account.'],
  ['For a production server on your own computer, use `npm run build && npm start`.', '`npm run build && npm start` runs the finished Worker on your own computer.'],
  [
    /Try this: take a picture, stop the server with `kill -9`[^]+?On Vercel, the engine does\./,
    'Try this: take a picture, wait for the clouds, stop the server with `kill -9`, and start it again. The picture still asks, and your answer brings the work back. Stop it between two exposures, and the picture stays as it is: the engine of `wrangler dev` does not wake up by itself after a restart. The engine of Cloudflare does.',
  ],
  ['npx workflow web     # every run, step and wait, in your browser\n', ''],
  ['npm test             # the work, the limits, the attacks', 'npm test             # the work, the limits, the attacks, on the engine and the stores in the runtime of Workers'],
  ["ChatGPT and Claude can't reach your computer: deploy first, or use a tunnel.\n\n", `ChatGPT and Claude can't reach your computer: deploy first, or use a tunnel.\n\n${onCloudflare('The page and the MCP server are one Worker. It has three bindings. `TAKE_PICTURE` is the workflow. `PICTURES` has a Durable Object for every picture, and `STARTS` has one that counts. In a deployment, `npx wrangler workflows instances list frontmcp-long-tasks` shows every run.')}`],
  ['The limit of all visitors together, from 0 to 100. It is 60 unless you set it', 'The limit of all visitors together, from 0 to 100, in `vars` in `wrangler.jsonc`. It is 60 unless you set it'],
  [/\| `SHARED_CHAT`.+\n/, ''],
  [/\| `CHAT_MODEL`.+\n/, ''],
  ['`createHook` waits for a person, and `sleep` ends the wait.', '`step.waitForEvent` waits for a person, and its `timeout` ends the wait.'],
  ['and add both tools in `mcp/server.ts`.', 'and add both tools in `mcp/server.ts`. The workflow also needs a line in `worker.ts` and a binding in `wrangler.jsonc`. The page shows both.'],
  ['What a step returns is stored, and so is what it gets. Pass an address of a large file, and not the file.', 'What a step returns is stored, and may have 1 MiB. Return the address of a large file, and not the file.'],
  [
    /On December 30, 2026, in Chrome and on Node\.js 24[^]+?We have not deployed it to Vercel yet, and/,
    'On December 31, 2026, in Chrome, with the Worker that `npm run build` makes, in `wrangler dev`: the page, the widget in this page\'s own chat, a server that was killed while the picture asked, and the attacks above. We have not deployed it to Cloudflare yet, and',
  ],
  ['or let the [Vercel Firewall](https://vercel.com/docs/vercel-firewall/vercel-waf/rate-limiting) limit', 'or let the [Cloudflare WAF](https://developers.cloudflare.com/waf/rate-limiting-rules/) limit'],
  ['| `observatory/pictures.ts` | Starts, finds, answers and cancels. The only place that talks to the engine |', '| `observatory/pictures.ts` | Starts, finds, answers and cancels. The only place that talks to the engine |\n| `observatory/picture-store.ts` | What people see of a picture, in a Durable Object. It decides which answer counts |\n| `observatory/start-counter.ts` | Counts the pictures, in a Durable Object |'],
  ["| `observatory/log.ts` | Reads the engine's log |\n", '| `observatory/log.ts` | The entries of the log |\n'],
  ['| `instrumentation.ts` | Goes on with open work after a restart on your own computer |', '| `worker.ts`, `wrangler.jsonc` | The Worker and its bindings |\n| `compiled-widgets.ts` | Builds the widget |'],
  ['the chat limits, and the browser-only path', 'and the browser-only path'],
  ...README_CHAT,
];

const AGENTS = [
  ...AGENTS_BASE,
  ['Vercel Workflow does the work.', 'Cloudflare Workflows does the work.'],
  ["They live in the server's process, so on Vercel they last no longer than one function may run.", "They live in the server's process, and a Worker is gone at any moment."],
  [
    /- `workflows\/take-picture\.ts` runs again from its start[^]+?(?=- A step can run twice)/,
    "- `workflows/take-picture.ts` runs again from its start after every wait, and the engine skips what is done. It knows a step by its name. So a name is never used twice, and never depends on the clock or on chance.\n- Outside `step.do`, only decide what comes next. Everything that reads, writes or computes is inside.\n",
  ],
  ['What a step gets and returns is stored, and costs money. Keep it small.', 'What a step returns is stored, costs money, and may have 1 MiB. Keep it small.'],
  [/- Write `return await` in a function with `using`.+\n/, "- `waitForEvent` throws when nobody answered in time. The answer itself is in the picture's Durable Object, and the event only wakes the work up.\n"],
  ['is the only place that talks to the engine.', 'is the only place that starts, wakes and ends the work.'],
  ['Never answer with a run id, a hook token or somebody else\'s id.', "Never answer with the name of a run or somebody else's id."],
  ['- Every start goes through `findLimit`. The engine lists 100 runs at once, so a limit above that can\'t be checked.', '- Every start takes its place in `StartCounter` first. It counts and writes in one step.'],
  ["- Everything a person hears about a picture comes from `readLog`, which reads the engine's log. Don't keep a second state.", "- Everything a person hears about a picture comes from `PictureStore`. The steps write it down. Don't keep a second state.\n- Never wait between looking and writing in a Durable Object. Another request can come in while it waits.\n- Changed what a Durable Object keeps? Then it still finds the old data after a deployment. A new class needs a new entry in `migrations` in `wrangler.jsonc`."],
  ['A package that it imports must be in `WIDGET_PACKAGES` in `next.config.ts`, or it is an empty page in a deployment.', 'The build makes its page, with `compiled-widgets.ts`. So a widget has to be in `mcp/widgets/`, its name ends in `.widget.tsx`, and `ui.template.file` is its path from this folder.'],
  ['`npm test` runs whole workflows in this process, and `wakeUp()` skips their waits.', '`npm test` runs whole workflows on the engine in the runtime of Workers, and `setSky()` skips their waits.'],
  ['- Workflow: `node_modules/workflow/docs/`, the docs of the installed version.', '- Workflows: https://developers.cloudflare.com/workflows/'],
];

const BUILD = [
  [
    'const PARTS = `',
    `const WORKER = \`export { WriteReport } from './workflows/write-report';\`;

const BINDING = \`"workflows": [
  { "name": "frontmcp-long-tasks", "binding": "TAKE_PICTURE", "class_name": "TakePicture" },
  { "name": "frontmcp-reports", "binding": "WRITE_REPORT", "class_name": "WriteReport" }
],\`;

const PARTS = \``,
  ],
  ["              { path: 'mcp/server.ts', code: REGISTER },\n", "              { path: 'mcp/server.ts', code: REGISTER },\n              { path: 'worker.ts', code: WORKER },\n              { path: 'wrangler.jsonc', code: BINDING },\n"],
];

const BUILD_STEPS = [
  ["<Mono>{\"'use workflow'\"}</Mono> marks the plan, and <Mono>{\"'use step'\"}</Mono> the work.", '<Mono>run</Mono> is the plan, and <Mono>step.do</Mono> does the work.'],
  [
    'In the workflow, <Mono>createHook</Mono> opens the question and <Mono>sleep</Mono> ends it after 10 minutes. <Mono>resumeHook</Mono> brings the answer. A second answer, or a late one, finds nothing to change.',
    'In the workflow, <Mono>step.waitForEvent</Mono> waits for 10 minutes at most. The answer goes to the Durable Object of the picture, and <Mono>sendEvent</Mono> wakes the work up. A second answer, or a late one, finds nothing to change.',
  ],
  ['Save both files, add the tools to the list, and they show up on this page.', 'Save both files, add the tools and the workflow, and they show up on this page.'],
];

const LOG = [
  ['On Vercel, no function runs until it is over.', 'No Worker runs until it is over.'],
  ["{ title: 'A new version does not disturb it', text: 'Deploy while the telescope works. The picture ends on the version it began with.' }", "{ title: 'Two answers, and one counts', text: 'Two people can answer at the same moment. The first answer counts, and the other person hears which one it was.' }"],
  ['as the engine wrote it down. */', 'as the steps wrote it down. */'],
  ['title="What the engine wrote down"', 'title="What the steps wrote down"'],
];

const WAITS = [
  ["  { who: 'Claude Code', says:", `  { who: 'A Worker, when the caller is gone', says: '30 seconds', seconds: 30, source: '${WORKER_LIMITS}' },\n  { who: 'Claude Code', says:`],
  [/ {2}\{ who: 'A function on Vercel, Hobby'.+\n {2}\{ who: 'A function on Vercel, Pro'.+\n/, ''],
  [/ {2}\{ who: 'A workflow on Vercel'.+/, `  { who: 'A pause in Cloudflare Workflows', says: 'up to 5 years', seconds: LONGEST, source: '${LIMITS}', isOurs: true },`],
  ['Read on December 30, 2026.', 'Read on December 30 and 31, 2026.'],
];

const PICTURES_TEST = [
  ["import { afterEach, describe, expect, it, vi } from 'vitest';\nimport { getWorld } from 'workflow/runtime';\n\nimport { cancelEverything, openApp, runOf, runUntil, skipWaits } from './helpers/people';", "import { afterEach, describe, expect, it } from 'vitest';\n\nimport { setSky } from './helpers/engine';\nimport { cancelEverything, openApp, runUntil } from './helpers/people';"],
  [
    "    const app = await openApp();\n    const id = await app.start();\n    await runUntil(app, id, ({ status }) => status === 'asking');\n    await skipWaits(await runOf(id));\n",
    "    await setSky({ isAnybodyThere: false });\n    const app = await openApp();\n    const id = await app.start();\n",
  ],
  ["    const app = await openApp({ telescope: 'shaky' });\n", "    await setSky({ clearUpTo: 4 });\n    const app = await openApp({ telescope: 'shaky' });\n"],
  ["  it('can be cancelled, and keeps what was there', async () => {\n", "  it('can be cancelled, and keeps what was there', async () => {\n    await setSky({ clearUpTo: 2 });\n"],
  ['    await skipWaits(await runOf(id)).catch(() => undefined);\n', '    // The next exposure would come after 3 seconds\n    await new Promise((resolve) => setTimeout(resolve, 3_500));\n'],
  [/it\('reads the whole log, also when the engine[^]+?\n\}\);\n\n/, ''],
  // The engine is quicker than this test, and holds still only while it asks
  ['runUntil(app, id, ({ exposures }) => exposures >= 1)', "runUntil(app, id, ({ status }) => status === 'asking')"],
];

const ATTACKS_TEST = [
  ["import { afterEach, describe, expect, it, vi } from 'vitest';\nimport { getHookByToken, resumeWebhook } from 'workflow/api';\nimport { getWorld } from 'workflow/runtime';\n", "import { env } from 'cloudflare:workers';\nimport { afterEach, describe, expect, it, vi } from 'vitest';\n"],
  ["import { cancelEverything, openApp, runOf, runUntil } from './helpers/people';", "import { setSky } from './helpers/engine';\nimport { cancelEverything, openApp, runUntil } from './helpers/people';"],
  ["  it('does not accept the ids of the engine, a part of an id, or anything else', async () => {\n", "  it('does not accept the name of a run, a part of an id, or anything else', async () => {\n    await setSky({ clearUpTo: 1 });\n"],
  ['    const { runId, token, hookId } = await getHookByToken(keyOf(id));\n    const guesses = [runId, token, hookId, token.slice(\'picture:\'.length), id.slice(0, 31),', '    const guesses = [keyOf(id), keyOf(id).slice(0, 32), id.slice(0, 31),'],
  ["it('never tells a run, a token or another id'", "it('never tells the name of a run or another id'"],
  ["for (const secret of [await runOf(id), await runOf(other), other, 'wrun_', 'hook_', 'picture:', 'clouds:'])", 'for (const secret of [keyOf(id), keyOf(other), other])'],
  [
    /    const \{ runs, events \} = await getWorld\(\);\n    const runId = await runOf\(id\);\n.+\n/,
    "    await runUntil(app, id, ({ status }) => status === 'asking');\n    const run = await env.TAKE_PICTURE.get(keyOf(id));\n    expect(JSON.stringify([run.id, await run.status(), await env.PICTURES.getByName(keyOf(id)).read()])).not.toContain(id);\n",
  ],
  [/\n {2}it\('is not open to the public address for webhooks'[^]+?\n {2}\}\);\n/, ''],
  ["  it('refuses an answer that is early, late or made up', async () => {\n    const app = await openApp();\n    const id = await app.start();\n    expect((await app.answer(id, 'stop')).says).toContain('asks nothing right now');\n", "  it('refuses an answer that is early, late or made up', async () => {\n    await setSky({ clearUpTo: 1 });\n    const app = await openApp();\n    const early = await app.start();\n    expect((await app.answer(early, 'stop')).says).toContain('asks nothing right now');\n    await setSky();\n    const id = await app.start();\n"],
  [
    /  const world = await getWorld\(\);\n  vi\.stubEnv\('NODE_ENV', 'production'\);\n.+\n/,
    "  const { PICTURES } = env;\n  vi.stubEnv('NODE_ENV', 'production');\n  Object.assign(env, { PICTURES: { getByName: () => ({ read: () => Promise.reject(new Error('secret-host.internal refused')) }) } });\n",
  ],
  ['  vi.restoreAllMocks();\n', '  Object.assign(env, { PICTURES });\n'],
];

export const EDITS = [
  [
    'wrangler.jsonc',
    [
      nameOf('long-tasks'),
      ...withObjects({ PICTURES: 'PictureStore', STARTS: 'StartCounter' }),
      ['  // The first deployment creates', '  // The work that takes minutes\n  "workflows": [{ "name": "frontmcp-long-tasks", "binding": "TAKE_PICTURE", "class_name": "TakePicture" }],\n  // The first deployment creates'],
    ],
  ],
  [
    'vitest.config.ts',
    [
      VITEST_RUNTIME,
      ["import { workflow } from '@workflow/vitest';\n", ''],
      [VITEST_WIDGETS[0][0], VITEST_WIDGETS[0][1]],
      ['  plugins: [workflow()],\n', '  plugins: [compiledWidgets()],\n'],
      ['  // All test files share one engine, and its limits\n', '  // Every test file starts an engine, so one after the other\n'],
    ],
  ],
  ['tsconfig.json', TYPESCRIPT_WIDGETS],
  [
    'next.config.ts',
    [
      ["import { withWorkflow } from 'workflow/next';\n", ''],
      [/\/\*\* The server builds the widget when it starts[^]+?(?=const nextConfig)/, ''],
      [/ {2}\/\/ FrontMCP loads its optional packages[^]+?(?= {2}headers: async)/, ''],
      ['export default withWorkflow(nextConfig);', 'export default nextConfig;'],
    ],
  ],
  ['lib/source.ts', [...SOURCE, ...SHOWN_LIST, ["read(join(process.cwd(), 'guide', path))", 'readProjectFile(`guide/${path}`)']]],
  [
    'mcp/server.ts',
    [
      ...serverKeptIn('observatory'),
      ['The same on your computer as on Vercel', 'The same on your computer as on Cloudflare'],
      ["import { WatchPictureTool } from './tools/watch-picture';\n", "import { WatchPictureTool } from './tools/watch-picture';\nimport './widget-files';\n"],
      ['    // Vercel and Next.js name the address of the visitor. The limit of take_picture counts by it\n    throttle: { enabled: true, ipFilter: { trustProxy: true } },', '    // The limit of take_picture counts by the address that Cloudflare names\n    throttle: { enabled: true },'],
      ['// The limit for each address counts per instance. Set `redis` to count it across all instances', '// The limit for each address counts for each running copy of the Worker'],
      ['The server and its widget are built on the first one, and kept while this instance runs.', 'The server is built on the first one, and kept while this copy of the Worker runs.'],
    ],
  ],
  ['mcp/tools/get-picture.ts', WIDGET_FILE],
  ['app/page.tsx', [['/** The settings are read on every visit, so a change counts as soon as the server starts with it. */', '/** The page asks the server for its tools on every visit. */']]],
  ['components/build/index.tsx', BUILD],
  ['components/build/build-steps.tsx', BUILD_STEPS],
  ['components/log/index.tsx', LOG],
  ['components/waits/index.tsx', WAITS],
  ['tests/assistant.spec.ts', [["import { connectInProcess } from '@/lib/server-tools';\n", "import { connectInProcess } from '@/lib/server-tools';\n\nimport './helpers/engine';\n"]]],
  ['tests/e2e/page.spec.ts', [["toContain(\"'use workflow'\")", "toContain('extends WorkflowEntrypoint')"]]],
  ['tests/pictures.spec.ts', PICTURES_TEST],
  ['tests/attacks.spec.ts', ATTACKS_TEST],
  ['tests/helpers/observatory-page.ts', [["await use({ 'x-forwarded-for': `10.", "// Cloudflare refuses a request that brings this header itself\n    await use(process.env.BASE_URL ? {} : { 'cf-connecting-ip': `10."]]],
  ['README.md', README],
  ['AGENTS.md', AGENTS],
];
