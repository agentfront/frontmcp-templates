import { AGENTS_BASE, nameOf, PLAYWRIGHT_PORT, README_CHAT, readmeTop, serverKeptIn, SHOWN_LIST, SOURCE } from '../shared.mjs';

export const ABOUT = {
  description: 'A TypeScript MCP server with skills: Markdown files that show every AI app how your team does things.',
  cloudflare: { label: 'MCP Skills', products: ['Workers'], categories: ['ai'] },
};

export const WITHOUT = ['mcp/edited-at.ts'];

/** The shared edits that do not fit this starter. */
export const INSTEAD = ['mcp/server.ts', 'README.md', 'AGENTS.md'];

const ON_CLOUDFLARE = `## On Cloudflare

The page and the MCP server are one Worker, with no database and no other binding. The page is written as for Next.js, and [vinext](https://vinext.dev) builds it for Workers. A Worker has no files to read, so the build puts the folder \`skills/\` in.

\`\`\`bash
npm run build && npm run deploy
\`\`\`

The first time, Wrangler asks you to sign in. The name of the Worker is in \`wrangler.jsonc\`.

Plan on [Workers Paid](https://developers.cloudflare.com/workers/platform/pricing/), which is $5 a month. A fresh copy of the Worker builds the MCP server on its first request, and that takes more than the 10 ms of processor time that the free plan allows.

`;

const README = [
  ...readmeTop('skills'),
  ['There is nothing to fill in: no secret, no store.', 'There is nothing to fill in: no secret, no store. But [plan on Workers Paid](#on-cloudflare).'],
  ["on the visitor's own key or on yours", "on the visitor's own key"],
  ['## How it works\n', '<!-- dash-content-end -->\n\n## How it works\n'],
  [/\| Setting \| Needed \|[^]+?`CHAT_MODEL`.+\n\n/, `${ON_CLOUDFLARE}`],
  ['The recipes are read when the server starts, also while you develop.', 'The build reads the recipes, so build again after a change. While you develop, start `npm run dev` again.'],
  [
    'on Node.js 24 and in Chrome: the page, the bread in this page\'s own chat, and the attacks above. The server also ran from only the files that Next.js would deploy, and with Claude Code as in the table above. We have not deployed it to Vercel yet, and we have not tried it in ChatGPT, Claude or VS Code.',
    'with the Worker that `npm run build` makes, in `wrangler dev` and in Chrome: the page, the bread in this page\'s own chat, and the attacks above. The chats in the tables above ran with the Next.js version of this server, which has the same tools and recipes. We have not tried this version in ChatGPT, Claude or VS Code.',
  ],
  ['On December 30, 2026, with the Worker', 'On December 31, 2026, with the Worker'],
  ['the chat limits, and the browser-only path', 'and the browser-only path'],
  ...README_CHAT,
];

export const EDITS = [
  ['wrangler.jsonc', [nameOf('skills')]],
  ['lib/source.ts', [...SOURCE, ...SHOWN_LIST, ["read(join(process.cwd(), 'guide', path))", 'readProjectFile(`guide/${path}`)']]],
  ['mcp/server.ts', [['The same on your computer as on Vercel', 'The same on your computer as on Cloudflare'], ...serverKeptIn('bakeryServer')]],
  ['next.config.ts', [[/ {2}\/\/ The server reads the recipes.+\n.+outputFileTracingIncludes.+\n/, '']]],
  ['playwright.config.ts', [PLAYWRIGHT_PORT]],
  ['tests/e2e/chat.spec.ts', [[/\ntest\('keeps the shared chat closed[^]+$/, '']]],
  [
    'tests/guide.spec.ts',
    [
      ["import { skillDir } from '@frontmcp/sdk';", "import { readSkillFilesWith, skillDir } from '@frontmcp/sdk';"],
      ["  const skill = await skillDir('guide", "  // The guide is not in the Worker, so this reads it from the disk\n  readSkillFilesWith();\n  const skill = await skillDir('guide"],
    ],
  ],
  ['README.md', README],
  ['AGENTS.md', AGENTS_BASE],
];
