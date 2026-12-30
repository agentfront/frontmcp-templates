# OpenAPI to MCP

Turn an OpenAPI file into an MCP server, and pick the operations the model may see. It runs in a Next.js app with a page where you can call every tool, and is built with [FrontMCP](https://frontmcp.dev).

![A crane carries crates named after API operations from a hotel, your API, to an MCP server](./app/opengraph-image.png)

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?project-name=frontmcp-openapi&repository-name=frontmcp-openapi&repository-url=https%3A%2F%2Fgithub.com%2Fagentfront%2Ffrontmcp-templates%2Ftree%2Fmain%2Fopenapi%2Fvercel)

There is nothing to fill in. It starts with a small sample API of a hotel, so you can try it before you bring your own. When the deployment is ready, add `https://your-app.vercel.app/mcp` to ChatGPT, Claude, Claude Code, Grok Build (Cursor) or VS Code. The page has the steps for each.

## How it works

- **`openapi.json`** describes the API: its operations, their inputs and their answers.
- **`mcp/operations.ts`** lists the operations the model may use. An operation that is not there does not exist for the model.
- **`mcp/server.ts`** gives both to FrontMCP's OpenAPI adapter, which makes a tool of each operation, checks every input against the file, and calls your API.

The ticks on the page show what a different list would do. They change the page only: nobody can change what your server serves by visiting it.

## Run it

You need Node.js 24 or later.

```bash
npm install
npm run dev
```

Open http://localhost:3000. The MCP server is at http://localhost:3000/mcp.

```bash
npm test             # the server, the sample API, the chat limits and the forms
npx playwright install chromium
npm run build && npm run test:e2e   # the page, on a desktop and a phone size
```

## Bring your own API

1. Replace `openapi.json` with your API's file. OpenAPI 3.0 and 3.1 both work.
2. Set `API_URL` to the address of the API, in `.env.local` and in your project's settings on Vercel.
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

4. Delete the sample API in `app/api/hotel`, its widget in `mcp/widgets`, and its tests. The story at the start of the page is about the hotel too: delete `components/story` and its two lines in `app/page.tsx`.

A good `description` says what the operation is for and when to use it. If the one in your OpenAPI file doesn't, write a better one next to `name`.

## Give it the API's key

An operation that needs a key is refused until the server has one, and nothing is sent to your API. Set `API_KEY`, and add one line to the adapter in `mcp/server.ts`:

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

## The sample API

`app/api/hotel` is part of this app, and the server calls it at the project's production address. So a preview deployment asks the sample of your production deployment. Its rooms and bookings are made up, nothing is stored, and what could change or reveal something needs a key that nobody has until you set `API_KEY`.

If the tools answer with a 401 or 404 on Vercel, open `https://your-app.vercel.app/api/hotel/rooms/attic`. When that asks you to sign in, Deployment Protection covers your production address too, and AI apps can't reach the server either.

## Where things are

| Path | What it holds |
| --- | --- |
| `openapi.json` | The description of the API |
| `mcp/` | The MCP server: the list of operations, the address of the API and the widget |
| `app/mcp/` | The route that answers MCP requests |
| `app/api/hotel/` | The sample API |
| `app/api/chat/` | The shared chat |
| `app/page.tsx`, `components/` | The page |
| `guide/` | The tool the page teaches |
| `art/` | The drawings of the page and the widget |
| `lib/` | The chat limits, the browser-only path for a visitor's key, and the forms |
| `tests/` | Tests for the server, and in `tests/e2e/` for the page |

## License

MIT
