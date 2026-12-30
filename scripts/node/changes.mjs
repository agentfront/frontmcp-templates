/** What is different on Node.js, where the MCP server runs without the page. See scripts/platforms.mjs. */
import { FILES as CLOUDFLARE_FILES, MCP_CLIENT, sortByName } from '../cloudflare/changes.mjs';

export const TEMPLATES = ['starter', 'openapi', 'code-mode'];

/** What no file of a Node version may still say. */
export const LEFTOVERS = /vercel|next\.js|cloudflare|workers|botid|upstash|ai gateway|shared ?chat|the page (shows|teaches|lists|has)/i;

const FILES = 'scripts/node/files';

/** The server and its tests. The command line version starts from the same files. */
export const SERVER_FILES = `${FILES}/server`;

export const foldersOf = (template) => [
  // The sample API answers in the same process, as on Cloudflare
  ...(template === 'openapi' ? [`${CLOUDFLARE_FILES}/openapi`] : []),
  SERVER_FILES,
  `${FILES}/all`,
  `${FILES}/${template}`,
];

const TAKEN = ['LICENSE', 'AGENTS.md', 'mcp/', 'tests/server.spec.ts'];

const TAKEN_TOO = {
  starter: ['art/iso.ts', 'art/objects.ts', 'art/route.ts', 'art/styles.ts'],
  openapi: ['art/iso.ts', 'art/hotel.ts', 'art/harbor-styles.ts', 'art/styles.ts', 'openapi.json', 'app/api/hotel/data.ts', 'app/api/hotel/hotel.ts', 'tests/api.ts', 'tests/hotel.spec.ts'],
  'code-mode': ['tests/sandbox.spec.ts'],
};

export const choiceOf = (template) => ({
  only: [...TAKEN, ...TAKEN_TOO[template]],
  moved: template === 'openapi' ? { 'app/api/hotel/': 'sample-api/' } : {},
});

/** The options of the server are the original's. Here `src/main.ts` starts it with them. */
const writeServer = (_all, options) => `export const server = {\n${options.replaceAll(/^ +(?= {2}\S)/gm, '')}\n} satisfies FrontMcpConfigInput;\n`;

const SERVER = [
  ['App, FrontMcpInstance, type WebFetchHandler', 'App, type FrontMcpConfigInput'],
  ['The same on your computer as on Vercel: every request stands on its own', 'Every request stands on its own, so any copy of the server can answer it'],
  ['Rate limits count per instance', 'Rate limits count for each copy of the server'],
  ['across all instances', 'across all copies'],
];

const SERVER_OPTIONS = [/let handler[^]+createFetchHandler\(\{\n([^]+?)\n {2}\}\)\.catch[^]+$/, writeServer];

const IN_PROCESS = "import { connectInProcess, handleMcpRequest } from './in-process';";

const widgetTest = (toolName) => [
  /const \[tool\] = await describeTools\(\);\n[^]+?tool!\.widgetUri! \}\);/,
  `const { contents } = await readWidget(client, '${toolName}');`,
];

const STARTER_TEST = [
  [
    "import { connectInProcess, describeTools } from '@/lib/server-tools';\nimport { handleMcpRequest } from '@/mcp/server';",
    `import { readWidget } from './client';\n${IN_PROCESS}`,
  ],
  widgetTest('track_order'),
];

const AGENTS = [
  [/inside a Next\.js app\. The server is in `mcp\/`, and .+/, 'for Node.js. The server is in `mcp/`, and `src/main.ts` starts it.'],
  [/- Keep `serverExternalPackages.+\n/, ''],
  [/- A visitor's own AI key.+\n- The shared chat costs money.+\n/, "- Keep `\"type\": \"module\"` out of `package.json`. The build writes CommonJS, and the server doesn't start with it.\n"],
];

const ADD_A_TOOL = [
  ['It is now on the page and in every connected AI app.', 'Build and start the server again, and every connected AI app has it.'],
  ['The page teaches a second tool too, one that draws its answer. Both are in `guide/`, and a test runs them.\n\n', ''],
];

const nameInDockerfile = (template) => ['Dockerfile', [['frontmcp-starter', `frontmcp-${template}`]]];

const EDITS = {
  starter: [
    ['mcp/server.ts', [...SERVER, SERVER_OPTIONS]],
    ['mcp/widgets/order-tracker.ts', [['Claude, ChatGPT and this app show', 'Claude and ChatGPT show']]],
    ['tests/server.spec.ts', STARTER_TEST],
    ['README.md', ADD_A_TOOL],
    [
      'AGENTS.md',
      [
        ...AGENTS,
        ['The model reads it, and so does the form on the page.', 'The model reads it.'],
        ['The widget and the page share the drawings in `art/`. They are functions', 'The drawings in `art/` are functions'],
        [/- The page shows the code of the tools.+\n/, ''],
      ],
    ],
  ],
  openapi: [
    nameInDockerfile('openapi'),
    ['mcp/server.ts', [...SERVER, SERVER_OPTIONS]],
    ['mcp/widgets/free-rooms.ts', [['Claude, ChatGPT and this page show', 'Claude and ChatGPT show']]],
    [
      'mcp/api-url.ts',
      [
        ["'@/app/api/hotel/hotel'", "'../sample-api/hotel'"],
        ["A Worker can't be sure to reach its own address, so the sample API answers without the network.", 'The sample API is code of this project, so it answers without the network.'],
      ],
    ],
    ['sample-api/hotel.ts', [['Delete `app/api/hotel`', 'Delete `sample-api`']]],
    ['tests/api.ts', [['@/app/api/hotel/hotel', '@/sample-api/hotel']]],
    ['tests/hotel.spec.ts', [['@/app/api/hotel/hotel', '@/sample-api/hotel']]],
    ['tests/sample-api.spec.ts', [["import { connectInProcess } from '@/lib/server-tools';", "import { connectInProcess } from './in-process';"]]],
    [
      'tests/server.spec.ts',
      [
        ["import { listOperations } from '@/lib/api-operations';\nimport { connectInProcess, describeTools } from '@/lib/server-tools';", "import { operations } from '@/mcp/operations';"],
        ["import { serveSampleApi } from './api';", "import { serveSampleApi } from './api';\nimport { readWidget } from './client';\nimport { connectInProcess } from './in-process';"],
        ['const served = listOperations().filter(({ isServed }) => isServed);', 'const served = Object.values(operations).map(({ name }) => name);'],
        ['served.map(({ toolName }) => toolName).sort()', 'served.sort()'],
        ['    expect(served.length).toBeLessThan(listOperations().length);\n', ''],
        widgetTest('find_free_rooms'),
      ],
    ],
    [
      'README.md',
      [
        ["in `.env.local` and in your project's settings on Vercel.", 'in a `.env` file or in the environment of the server. The value may not end in a slash.'],
        [
          /4\. Delete the sample API in `app\/api\/hotel`, its widget in `mcp\/widgets`, and its tests\. .+/,
          '4. In `mcp/api-url.ts`, keep one line: `export const apiUrl = process.env.API_URL!;`\n5. Delete the sample API in `sample-api`, its widget in `mcp/widgets`, and its tests.',
        ],
        ['Set `API_KEY`, and add one line', 'Set `API_KEY` in the same place, and add one line'],
        ['| `FRONTMCP_ALLOWED_HOSTS`', '| `API_URL`, `API_KEY` | Where your API is, and its key. See [Bring your own API](#bring-your-own-api) |\n| `FRONTMCP_ALLOWED_HOSTS`'],
      ],
    ],
    ['AGENTS.md', [...AGENTS, ["in a tool's input or in the page.", "or in a tool's input."], ['Never put a key in `openapi.json`, or', 'Never put a key in `openapi.json` or']]],
  ],
  'code-mode': [
    nameInDockerfile('code-mode'),
    [
      'mcp/server.ts',
      [
        ...SERVER,
        [/\/\*\* The same tools without Code Mode[^]+createFetchHandler\(\{\n([^]+?)\n {4}\}\)\.catch[^]+$/, writeServer],
        ['apps: [app]', 'apps: [FarmApp]'],
        ['http: { entryPath }', "http: { entryPath: '/mcp' }"],
      ],
    ],
    ['mcp/script-limits.ts', [['. The default runtime does not work on Vercel', '']]],
    [
      'tests/server.spec.ts',
      [
        [/import \{ listTools \} from '@\/lib\/mcp-client';\n[^]+?from '@\/mcp\/server';\n/, ''],
        ["from '@/mcp/tools';\n", "from '@/mcp/tools';\n\nimport { connectInProcess, handleMcpRequest, listTools } from './in-process';\n"],
        [/it\('the page lists every tool[^]+?\n\}\);\n\n/, ''],
      ],
    ],
    [
      'tests/sandbox.spec.ts',
      [
        [/import \{ attacks \}[^]+?from '@\/lib\/tool-call';\n/, "import { connectInProcess } from './in-process';\n\ninterface ScriptRun {\n  status: string;\n  result?: unknown;\n  error?: { message: string };\n}\n"],
        ['attacks.map(({ script }) => run(script))', "['let n = 0;\\nwhile (true) { n = n + 1; }', 'const { env } = process;\\nreturn env;', \"return await fetch('https://example.com');\"].map(run)"],
      ],
    ],
    [
      'README.md',
      [
        ['The default runtime, `node-vm`, does not work on Vercel: its package is not part of the deployment, and every script fails.', 'It reads a script step by step and never hands it to Node.js. The default runtime, `node-vm`, does.'],
        ['On Vercel all visitors who', 'All callers who'],
        ['share them, for each running instance.', 'share them, for each running copy of the server.'],
      ],
    ],
    [
      'AGENTS.md',
      [
        ...AGENTS,
        ['The default runtime fails on Vercel.', 'The default runtime hands a script to Node.js.'],
        [/- `tools\/list` comes in pages[^]+?`tests\/questions\.spec\.ts` checks the calls\.\n- The drawings in.+\n/, '- `tools/list` comes in pages of 40. Read them all with `listTools` in `tests/in-process.ts`.\n'],
      ],
    ],
  ],
};

export const editsOf = (template) => EDITS[template];

/** Only what the server needs. FrontMCP's own packages all have one version. */
export function serverPackages({ dependencies, devDependencies }) {
  const isNeeded = (name) => name.startsWith('@frontmcp/') || ['reflect-metadata', 'zod'].includes(name);
  return {
    dependencies: Object.fromEntries(Object.entries(dependencies).filter(([name]) => isNeeded(name))),
    devDependencies: sortByName({
      '@ai-sdk/mcp': dependencies['@ai-sdk/mcp'],
      '@types/node': devDependencies['@types/node'],
      frontmcp: dependencies['@frontmcp/sdk'],
      typescript: devDependencies.typescript,
      vitest: devDependencies.vitest,
    }),
  };
}

export const TEST_SCRIPTS = {
  typecheck: 'tsc --noEmit',
  test: 'vitest run --project source',
  'test:e2e': 'vitest run --project built',
};

export function packageOf(_template, manifest) {
  const { name, version, license, engines } = manifest;
  const { dependencies, devDependencies } = serverPackages(manifest);
  return {
    name,
    version,
    private: true,
    license,
    engines,
    scripts: {
      dev: 'frontmcp dev',
      build: 'frontmcp build --target node',
      start: `node --env-file-if-exists=.env dist/node/${name}.bundle.js`,
      ...TEST_SCRIPTS,
    },
    dependencies,
    devDependencies: sortByName({ ...devDependencies, ...MCP_CLIENT, tsx: '^4.23.16' }),
  };
}
