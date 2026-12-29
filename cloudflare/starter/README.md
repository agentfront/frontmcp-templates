# FrontMCP Starter

![A small town drawn from above: a question goes to an MCP server, and the answer moves a parcel from the shop to the front door](./app/opengraph-image.png)

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/agentfront/frontmcp-templates/tree/main/cloudflare/starter)

<!-- dash-content-start -->

A TypeScript MCP server with tools, an in-chat widget and tests, plus a page where you can call every tool. It runs on Cloudflare Workers, and is built with [FrontMCP](https://frontmcp.dev).

There is nothing to fill in, but [plan on Workers Paid](#on-cloudflare). When the deployment is ready, open the page, call a tool, and add `https://your-app.your-name.workers.dev/mcp` to ChatGPT, Claude, Claude Code, Grok Build (Cursor) or VS Code. The page has the steps for each.

## What is in it

- **Two tools.** `track_order` shows one order, and `find_orders` lists them. The orders are sample data in `mcp/orders.ts`.
- **A widget.** Claude and ChatGPT draw the answer of `track_order` as the way from the shop to the front door, instead of text.
- **A resource and a prompt**, so you can see how both are written.
- **A page** that starts with a small story: a question, the server's real answer, and a parcel that moves to where the answer says.
- **A form for every tool**, with the answer as the widget, as JSON, and the code behind it.
- **The first steps in code**: run it, two tools to add, a plugin and an adapter.
- **A chat** that uses your tools, on the visitor's own key.
- **Tests** for the server and the page.

<!-- dash-content-end -->

## Run it

You need Node.js 24 or later.

```bash
npm install
npm run dev
```

Open http://localhost:3000. The MCP server is at http://localhost:3000/mcp.

```bash
npm test             # the server and the forms
npx playwright install chromium
npm run build && npm run test:e2e   # the page, on a desktop and a phone size
```

## On Cloudflare

The page and the MCP server are one Worker, with no database and no other binding. The page is written as for Next.js, and [vinext](https://vinext.dev) builds it for Workers.

```bash
npm run build && npm run deploy
```

The first time, Wrangler asks you to sign in. The name of the Worker is in `wrangler.jsonc`.

Plan on [Workers Paid](https://developers.cloudflare.com/workers/platform/pricing/), which is $5 a month. A fresh copy of the Worker builds the MCP server on its first request. That took 190 to 270 ms of processor time on a laptop, and the free plan allows 10 ms for a request. After that, a tool call took 5 to 8 ms, and the page 11 to 13 ms.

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

A visitor can chat on their own key. The browser calls OpenAI, Anthropic, Google or OpenRouter directly, so the key never reaches your app. A browser test checks that.

## Before you add private data

The server is open to anyone who has its address. That is fine for sample orders. Before a tool reads something private, add sign-in: change `auth` in `mcp/server.ts`, and read [how clients sign in](https://frontmcp.dev/learn/authenticating-clients).

## Where things are

| Path | What it holds |
| --- | --- |
| `mcp/` | The MCP server: tools, the widget, the resource, the prompt and the sample data |
| `app/mcp/` | The route that answers MCP requests |
| `app/page.tsx`, `components/` | The page |
| `guide/` | The two tools the page teaches |
| `art/` | The drawings of the page and the widget |
| `lib/` | The browser-only path for a visitor's key, and the forms |
| `tests/` | Tests for the server, and in `tests/e2e/` for the page |

## License

MIT
