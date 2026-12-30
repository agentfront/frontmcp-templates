# Code Mode MCP Server

A TypeScript MCP server with 41 tools that a model doesn't have to read one by one. It searches for the tools it needs, then sends one script that calls them in a sandbox on your server. It runs in a Next.js app, and is built with [FrontMCP](https://frontmcp.dev).

![A farm drawn from above: a drone brings one script from an AI chat to the server, and lines run from the server to twelve fields](./app/opengraph-image.png)

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?project-name=frontmcp-code-mode&repository-name=frontmcp-code-mode&repository-url=https%3A%2F%2Fgithub.com%2Fagentfront%2Ffrontmcp-templates%2Ftree%2Fmain%2Fcode-mode%2Fvercel)

There is nothing to fill in. When the deployment is ready, open the page, ask the farm a question, and add `https://your-app.vercel.app/mcp` to ChatGPT, Claude, Claude Code, Grok Build (Cursor) or VS Code. The page has the steps for each.

## What is in it

- **41 tools** of a made-up farm: fields, soil, weather, water, machines, harvest, market and team. 40 of them read. One, `start_watering`, would do something.
- **Code Mode**, by the [CodeCall plugin](https://frontmcp.dev/reference/plugins/codecall). The model gets `codecall.search`, `codecall.describe`, `codecall.execute` and three more tools instead of the 40.
- **A page that shows the difference.** It answers a question one call at a time, then with one script, and counts both.
- **A workbench** where you change a script, run it, and try to break out of the sandbox.
- **A chat** whose assistant writes its own scripts, on the visitor's own key or on yours.
- **Tests** for the server, the sandbox and the page.

## Is it better?

For questions that need many calls, yes. These are the numbers of the three questions on the page, on FrontMCP 2.0.0-rc.3:

| Question | One by one | With one script |
| --- | --- | --- |
| Which fields need water tonight? | 19 calls, 12,400 tokens | 3 calls, 4,400 tokens |
| What is this harvest worth? | 18 calls, 11,600 tokens | 3 calls, 4,100 tokens |
| Is there enough water for tonight? | 24 calls, 12,600 tokens | 3 calls, 5,200 tokens |

- **Many calls become three.** Searching and describing are two of them, and the script is the third. It makes the other calls on the server.
- **Long answers stay on the server.** A soil probe sends 96 readings a day. The script averages them, and the model never sees them.
- **More tools cost nothing up front.** The list a model reads first stays at seven tools, whatever you add behind it.
- **For one small lookup, the usual way is better.** It takes one call instead of three. Skip Code Mode when your server has a handful of tools with short answers.

How it is counted:

- **Calls** are the tool calls that the client sends.
- **Tokens** are what the model reads: the name, description and input schema of every listed tool, and the text of every answer. Each is counted once, at about 4 characters a token. A chat app sends earlier answers again on every turn, which makes the usual way cost more than this.
- **A real tokenizer** finds a bigger difference. OpenAI's `o200k_base` counts 16,900 and 4,500 tokens for the first question, because lists of numbers take more tokens than text.
- **No model runs here.** The calls are the ones a careful model needs, written down in `lib/questions.ts`, so nothing here says how well a model writes scripts. A model can also send several calls at once, so 19 calls don't have to be 19 turns.

## Run it

You need Node.js 24 or later.

```bash
npm install
npm run dev
```

Open http://localhost:3000. The MCP server is at http://localhost:3000/mcp. The same tools without Code Mode are at http://localhost:3000/plain/mcp, so you can compare the two in your own AI app.

```bash
npm test             # the tools, the sandbox, the chat limits
npx playwright install chromium
npm run build && npm run test:e2e   # the page, on a desktop and a phone size
```

## Add a tool

Create `mcp/tools/count-hives.ts`:

```ts
import { Tool, ToolContext, z } from '@frontmcp/sdk';

@Tool({
  name: 'count_hives',
  description: 'Count the beehives of the farm, and the honey in them in kilograms.',
  inputSchema: {},
  outputSchema: { hives: z.number(), honeyKilograms: z.number() },
  annotations: { readOnlyHint: true },
})
export class CountHivesTool extends ToolContext {
  async execute() {
    // Ask your own system here
    return { hives: 7, honeyKilograms: 96 };
  }
}
```

Import `CountHivesTool` in `mcp/tools/index.ts`, and add it to `tools`. A model now finds it by searching for “honey”.

Two things matter more here than on other servers. The model picks a tool by its **description**, so say what it answers. And it writes code against the **output schema**, so always give one.

## What a script may do

`mcp/script-limits.ts` has all of it:

| Limit | Here | What happens at the limit |
| --- | --- | --- |
| Tools | Only those with `readOnlyHint: true` | `Access denied` |
| Time | 2 seconds | The script is stopped |
| Calls | 60 | The script is stopped |
| Steps | 200,000 | The script is stopped |
| Memory | 1 MB | The script is stopped |

A script also has no network, files, environment variables, `eval`, imports, `while` loops or regular expressions, and each one gets a new sandbox. `tests/sandbox.spec.ts` tries 16 ways to break these rules.

- **Keep `runtime: 'interpreter'`.** The default runtime, `node-vm`, does not work on Vercel: its package is not part of the deployment, and every script fails.
- **A tool that does something** stays out of reach of scripts, and in the tool list. The model calls it by name, and your chat app can ask you first. See `mcp/tools/start-watering.ts`.
- **No secret is needed.** Pausing a run and keeping values between scripts are off, because they belong to a signed-in caller. To use them, add sign-in, a store that all instances share, and `MCP_CODECALL_SECRET`.
- **A tool called from a script shows no widget.** Only the script's answer goes back to the chat. Give a tool with a widget `codecall: { visibleInListTools: true }`.
- **Request limits** are FrontMCP's own: 600 requests a minute and 20 calls at once. On Vercel all visitors who aren't signed in share them, for each running instance.

## Make the page yours

The colors and sizes are at the top of `app/globals.css`, and the colors of the drawings are in `art/styles.ts` and `art/farm-styles.ts`. The drawings are SVG made by the small functions in `art/`.

To start without the farm story, delete `components/story/` and its two lines in `app/page.tsx`. Keep `app/plain` and `PlainFarmApp` in `mcp/server.ts`: the page also reads its list of tools there.

## The chat

A visitor can always chat on their own key. The browser calls OpenAI, Anthropic, Google or OpenRouter directly, so the key never reaches your app. A browser test checks that.

To let visitors chat without a key, on your AI Gateway credit:

1. Add an Upstash Redis store to the project in Vercel, under Storage. The chat counts messages there.
2. Set a [monthly budget](https://vercel.com/docs/ai-gateway/observability-and-spend/budgets) for the project in AI Gateway. It is the most the chat can cost you.
3. Set `SHARED_CHAT` to `on`, and deploy again.

| Limit | Each visitor | All visitors |
| --- | --- | --- |
| A minute | 4 messages | 30 messages |
| An hour | 20 | 120 |
| A day | 40 | 300 |
| 30 days | 200 | Your budget |

Change them in `lib/chat-limits.ts`. A visitor is counted by a hash of their network address, which the store drops after 30 days. On Vercel, BotID also turns away automated requests.

| Setting | Needed | What it does |
| --- | --- | --- |
| `SHARED_CHAT` | No | `on` lets visitors chat on your credit |
| `CHAT_MODEL` | No | The AI Gateway model of the shared chat. It is `openai/gpt-6-luna` unless you set it |

A question can take several steps here: a search, a description, a script, and sometimes a correction. The assistant stops after eight.

## Before you add private data

The server is open to anyone who has its address. That is fine for a made-up farm. Before a tool reads something private, add sign-in: change `auth` in `mcp/server.ts`, and read [how clients sign in](https://frontmcp.dev/learn/authenticating-clients). A script calls tools as the person who sent it, so each tool's own checks still apply.

## Where things are

| Path | What it holds |
| --- | --- |
| `mcp/tools/` | The tools, one file for each part of the farm |
| `mcp/script-limits.ts` | What a script may do |
| `mcp/server.ts` | The server with Code Mode, and the same tools without it |
| `mcp/farm.ts` | The made-up data |
| `app/mcp/`, `app/plain/mcp/` | The routes that answer MCP requests |
| `app/api/chat/` | The shared chat |
| `app/page.tsx`, `components/` | The page |
| `guide/` | The tool the page teaches |
| `art/` | The drawings |
| `lib/` | The questions, how their cost is counted, the chat limits, and the browser-only path for a visitor's key |
| `tests/` | Tests for the server and the sandbox, and in `tests/e2e/` for the page |

## License

MIT
