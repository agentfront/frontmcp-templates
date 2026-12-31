/** Texts and edits that several Cloudflare versions share. */

export const REPOSITORY = 'agentfront/frontmcp-templates';
export const EXAMPLE_ADDRESS = 'https://your-app.your-name.workers.dev';

export const deployButton = (template) =>
  `[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/${REPOSITORY}/tree/main/${template}/cloudflare)`;

/** The start of a README, up to the text under the button. */
export const readmeTop = (template) => [
  [/^(# .+)\n\n(.+)\n\n(!\[.+)\n\n.+Deploy with Vercel.+\n/, `$1\n\n$3\n\n${deployButton(template)}\n\n<!-- dash-content-start -->\n\n$2\n`],
  ['It runs in a Next.js app', 'It runs on Cloudflare Workers'],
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

/** For a \`source.ts\` with a list of files that all look the same. */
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
  ['const handler = await open();\n  return handler(request);', 'return (await open())(request);'],
];

export const PLAYWRIGHT_PORT = ['npm run start -- -p ${TEST_PORT}', 'npm run start -- --port ${TEST_PORT}'];

export const nameOf = (template) => ['"frontmcp-starter"', `"frontmcp-${template}"`];
