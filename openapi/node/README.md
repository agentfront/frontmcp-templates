# OpenAPI to MCP for Node.js

Turn an OpenAPI file into an MCP server, and pick the operations the model may see. This version runs on a computer of your own or in a container, and is built with [FrontMCP](https://frontmcp.dev).

- **`openapi.json`** describes the API: its operations, their inputs and their answers.
- **`mcp/operations.ts`** lists the operations the model may use. An operation that is not there does not exist for the model.
- **`mcp/server.ts`** gives both to FrontMCP's OpenAPI adapter, which makes a tool of each operation, checks every input against the file, and calls your API.

It starts with a small sample API of a hotel, in `sample-api/`. Its code answers inside the server, so no request leaves it. With `API_URL` set, every call goes to your API over the network.

## Run it

You need Node.js 24 or later.

```bash
npm install
npm run dev
```

The MCP server is at http://localhost:3000/mcp. It starts again when you change a file.

To run it as in production:

```bash
npm run build
npm start
```

```bash
npm test             # the code of the server
npm run test:e2e     # the built server, called over HTTP
```

## Run it in Docker

```bash
docker build -t my-mcp-server .
docker run --rm -p 127.0.0.1:3000:3000 my-mcp-server
```

The image has Node.js 24, the built server and the packages it needs. It runs as the user `node`, not as root, and Docker asks `/healthz` every 30 seconds if the server is well.

Outside a container, the server answers only your own computer. In the image `FRONTMCP_BIND_ADDRESS` is `all`, so it answers everyone who can reach the container. The `127.0.0.1:` in the command keeps that to your computer.

## Settings

Nothing here is needed to run it. `npm run dev` and `npm start` also read a `.env` file, and Docker reads it with `--env-file .env`.

| Setting | What it does |
| --- | --- |
| `PORT` | The port. It is 3000 unless you set it |
| `FRONTMCP_BIND_ADDRESS` | `all` lets other computers reach the server. Without it, only this one can |
| `API_URL`, `API_KEY` | Where your API is, and its key. See [Bring your own API](#bring-your-own-api) |
| `FRONTMCP_ALLOWED_HOSTS` | The host names the server answers to, with commas between them. It refuses every other |

## Connect an AI app

For Claude Code on the same computer:

```bash
claude mcp add --transport http my-mcp-server http://localhost:3000/mcp
```

Other apps on your computer take the same address, `http://localhost:3000/mcp`.

ChatGPT and Claude on the web need an address on the internet that starts with `https://`. Put a proxy with a certificate in front of the server, and set `FRONTMCP_ALLOWED_HOSTS` to its name, for example `mcp.example.com`. For Docker write `mcp.example.com,127.0.0.1:3000`, because the health check uses the second one. Then add `https://mcp.example.com/mcp` to the app.

## Bring your own API

1. Replace `openapi.json` with your API's file. OpenAPI 3.0 and 3.1 both work.
2. Set `API_URL` to the address of the API, in a `.env` file or in the environment of the server. The value may not end in a slash.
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
5. Delete the sample API in `sample-api`, its widget in `mcp/widgets`, and its tests.

A good `description` says what the operation is for and when to use it. If the one in your OpenAPI file doesn't, write a better one next to `name`.

## Give it the API's key

An operation that needs a key is refused until the server has one, and nothing is sent to your API. Set `API_KEY` in the same place, and add one line to the adapter in `mcp/server.ts`:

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

## Where things are

| Path | What it holds |
| --- | --- |
| `openapi.json` | The description of the API |
| `mcp/` | The MCP server: the list of operations, the address of the API and the widget |
| `sample-api/` | The sample API |
| `src/main.ts` | Starts the server |
| `art/` | The drawings of the widget |
| `tests/` | Tests for the code, and in `tests/e2e/` for the built server |

## License

MIT
