# OpenAPI to MCP

![A crane carries crates named after API operations from a hotel, your API, to an MCP server](./app/opengraph-image.png)

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/agentfront/frontmcp-templates/tree/main/cloudflare/openapi)

<!-- dash-content-start -->

Turn an OpenAPI file into an MCP server, and pick the operations the model may see. It runs on Cloudflare Workers with a page where you can call every tool, and is built with [FrontMCP](https://frontmcp.dev).

There is nothing to fill in, but [plan on Workers Paid](#on-cloudflare). It starts with a small sample API of a hotel, so you can try it before you bring your own. When the deployment is ready, add `https://your-app.your-name.workers.dev/mcp` to ChatGPT, Claude, Claude Code, Grok Build (Cursor) or VS Code. The page has the steps for each.

## How it works

- **`openapi.json`** describes the API: its operations, their inputs and their answers.
- **`mcp/operations.ts`** lists the operations the model may use. An operation that is not there does not exist for the model.
- **`mcp/server.ts`** gives both to FrontMCP's OpenAPI adapter, which makes a tool of each operation, checks every input against the file, and calls your API.

The ticks on the page show what a different list would do. They change the page only: nobody can change what your server serves by visiting it.

<!-- dash-content-end -->

## Run it

You need Node.js 24 or later.

```bash
npm install
npm run dev
```

Open http://localhost:3000. The MCP server is at http://localhost:3000/mcp.

```bash
npm test             # the server, the sample API and the forms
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

## Bring your own API

1. Replace `openapi.json` with your API's file. OpenAPI 3.0 and 3.1 both work.
2. Set `API_URL` to the address of the API, in `wrangler.jsonc`: `"vars": { "API_URL": "https://api.example.com/v1" }`. The value may not end in a slash.
3. Name the operations you want in `mcp/operations.ts`, by their `operationId`:

```ts
import type { ToolTransform } from '@frontmcp/adapter-openapi';

import { freeRoomsWidget } from './widgets/free-rooms';

/** The operations the model may use. The rest are not tools. */
export const operations: Record<string, ToolTransform> = {
  findFreeRooms: { name: 'find_free_rooms', ui: freeRoomsWidget },
  getRoom: { name: 'get_room' },
  getBooking: { name: 'get_booking' },
};
```

4. In `mcp/api-url.ts`, keep one line: `export const apiUrl = process.env.API_URL!;`
5. Delete the sample API in `app/api/hotel`, its widget in `mcp/widgets`, and its tests. The story at the start of the page is about the hotel too: delete `components/story` and its two lines in `app/page.tsx`.

A good `description` says what the operation is for and when to use it. If the one in your OpenAPI file doesn't, write a better one next to `name`.

## Give it the API's key

An operation that needs a key is refused until the server has one, and nothing is sent to your API. Store the key with `npx wrangler secret put API_KEY`. For your computer, write `API_KEY=your-api-key` in `.dev.vars`, which git ignores. Then add one line to the adapter in `mcp/server.ts`:

```ts
staticAuth: { apiKey: process.env.API_KEY },
```

For a bearer token, write `jwt` instead of `apiKey`. The model never sees either.

**The server is open to anyone who has its address.** With a key, that means anyone can use the operations on your list. Add sign-in first: change `auth` in `mcp/server.ts`, and read [how clients sign in](https://frontmcp.dev/learn/authenticating-clients). To call the API as each user instead of with one key, see [credentials for each caller](https://frontmcp.dev/learn/wrapping-an-openapi-service).

## Add a tool of your own

Create `mcp/tools/places-nearby.ts`:

```ts
import { Tool, ToolContext, z } from '@frontmcp/sdk';

const PLACES = {
  food: ['Fish bar on the pier, 3 minutes', 'Bakery on Mill Street, 5 minutes'],
  walks: ['Lighthouse path, 40 minutes', 'Old harbor wall, 15 minutes'],
};

@Tool({
  name: 'places_nearby',
  description: 'Places to eat or walk near the hotel. Use it when a guest asks what to do.',
  inputSchema: { kind: z.enum(['food', 'walks']).describe('What the guest is after') },
  annotations: { readOnlyHint: true },
})
export class PlacesNearbyTool extends ToolContext {
  async execute({ kind }: { kind: keyof typeof PLACES }) {
    return { places: PLACES[kind] };
  }
}
```

Import it in `mcp/server.ts`, and add `tools: [PlacesNearbyTool]` to `@App`, next to `adapters`.

## The chat

A visitor can chat on their own key. The browser calls OpenAI, Anthropic, Google or OpenRouter directly, so the key never reaches your app. A browser test checks that.

## The sample API

`app/api/hotel` is part of this Worker. A Worker can't be sure to reach its own address, so `mcp/api-url.ts` hands the requests for the sample to its code, and none leaves the Worker. That is only for the sample: with `API_URL` set, every call goes to your API over the network.

The rooms and bookings are made up, nothing is stored, and what could change or reveal something needs a key that nobody has until you set `API_KEY`. You can open the sample yourself at `/api/hotel/rooms/attic`.

## Where things are

| Path | What it holds |
| --- | --- |
| `openapi.json` | The description of the API |
| `mcp/` | The MCP server: the list of operations, the address of the API and the widget |
| `app/mcp/` | The route that answers MCP requests |
| `app/api/hotel/` | The sample API |
| `app/page.tsx`, `components/` | The page |
| `guide/` | The tool the page teaches |
| `art/` | The drawings of the page and the widget |
| `lib/` | The browser-only path for a visitor's key, and the forms |
| `tests/` | Tests for the server, and in `tests/e2e/` for the page |

## License

MIT
