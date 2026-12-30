# FrontMCP Starter

A TypeScript MCP server with tools, an in-chat widget and tests, plus a page where you can call every tool. It runs in a Next.js app, and is built with [FrontMCP](https://frontmcp.dev).

![A small town drawn from above: a question goes to an MCP server, and the answer moves a parcel from the shop to the front door](./app/opengraph-image.png)

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?project-name=frontmcp-starter&repository-name=frontmcp-starter&repository-url=https%3A%2F%2Fgithub.com%2Fagentfront%2Ffrontmcp-templates%2Ftree%2Fmain%2Fstarter%2Fvercel)

There is nothing to fill in. When the deployment is ready, open the page, call a tool, and add `https://your-app.vercel.app/mcp` to ChatGPT, Claude, Claude Code, Grok Build (Cursor) or VS Code. The page has the steps for each.

## What is in it

- **Two tools.** `track_order` shows one order, and `find_orders` lists them. The orders are sample data in `mcp/orders.ts`.
- **A widget.** Claude and ChatGPT draw the answer of `track_order` as the way from the shop to the front door, instead of text.
- **A resource and a prompt**, so you can see how both are written.
- **A page** that starts with a small story: a question, the server's real answer, and a parcel that moves to where the answer says.
- **A form for every tool**, with the answer as the widget, as JSON, and the code behind it.
- **The first steps in code**: run it, two tools to add, a plugin and an adapter.
- **A chat** that uses your tools, on the visitor's own key or on yours.
- **Tests** for the server and the page.

## Run it

You need Node.js 24 or later.

```bash
npm install
npm run dev
```

Open http://localhost:3000. The MCP server is at http://localhost:3000/mcp.

```bash
npm test             # the server, the chat limits and the forms
npx playwright install chromium
npm run build && npm run test:e2e   # the page, on a desktop and a phone size
```

## Add a tool

Create `mcp/tools/cancel-order.ts`:

```ts
import { Tool, ToolContext, z } from '@frontmcp/sdk';

import { orders } from '@/mcp/orders';

@Tool({
  name: 'cancel_order',
  description: 'Cancel an order. Use it only when the customer asks for it.',
  inputSchema: { id: z.string().describe('Order number, four digits') },
  annotations: { destructiveHint: true },
})
export class CancelOrderTool extends ToolContext {
  async execute({ id }: { id: string }) {
    const order = orders.find((candidate) => candidate.id === id);
    if (!order) this.fail(`There is no order ${id}. Call find_orders to see the orders there are.`);
    // Cancel it in your own system here
    return `Order ${id} is cancelled. ${order.customer} gets the money back.`;
  }
}
```

Import `CancelOrderTool` in `mcp/server.ts`, and add it to `tools`. It is now on the page and in every connected AI app.

The page teaches a second tool too, one that draws its answer. Both are in `guide/`, and a test runs them.

## Add a plugin or an adapter

A plugin gives your tools something new, like a cache or a memory. An adapter makes tools out of something you already have, like an API. Each is its own package, and needs the same version as `@frontmcp/sdk`:

```bash
npm install --save-exact @frontmcp/plugin-cache@"$(npm pkg get dependencies.@frontmcp/sdk | tr -d '"')"
```

```ts
import { CachePlugin } from '@frontmcp/plugin-cache';

@App({
  id: 'orders',
  name: 'Orders',
  tools: [TrackOrderTool, FindOrdersTool],
  plugins: [CachePlugin.init({ type: 'memory', keyByIdentity: false })],
})
```

Then `cache: { ttl: 60 }` in a `@Tool` keeps its answers for a minute. The server is open to anyone, so add sign-in before you give an adapter a key that matters. The page shows the adapter for OpenAPI the same way, and links to [every plugin](https://frontmcp.dev/reference/plugins) and the [OpenAPI adapter](https://frontmcp.dev/reference/adapters/openapi).

## Make the page yours

The colors and sizes are at the top of `app/globals.css`, and the colors of the drawings are in `art/styles.ts`. The drawings are SVG made by the small functions in `art/`.

To start without the story, delete `components/story/` and its two lines in `app/page.tsx`. The rest of the page and the widget keep working.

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

## Before you add private data

The server is open to anyone who has its address. That is fine for sample orders. Before a tool reads something private, add sign-in: change `auth` in `mcp/server.ts`, and read [how clients sign in](https://frontmcp.dev/learn/authenticating-clients).

## Where things are

| Path | What it holds |
| --- | --- |
| `mcp/` | The MCP server: tools, the widget, the resource, the prompt and the sample data |
| `app/mcp/` | The route that answers MCP requests |
| `app/api/chat/` | The shared chat |
| `app/page.tsx`, `components/` | The page |
| `guide/` | The two tools the page teaches |
| `art/` | The drawings of the page and the widget |
| `lib/` | The chat limits, the browser-only path for a visitor's key, and the forms |
| `tests/` | Tests for the server, and in `tests/e2e/` for the page |

## License

MIT
