# Code Mode MCP Server for Node.js

A TypeScript MCP server with 41 tools that a model doesn't have to read one by one. It searches for the tools it needs, then sends one script that calls them in a sandbox on your server. This version runs on a computer of your own or in a container, and is built with [FrontMCP](https://frontmcp.dev).

- **41 tools** of a made-up farm: fields, soil, weather, water, machines, harvest, market and team. 40 of them read. One, `start_watering`, would do something.
- **Code Mode**, by the [CodeCall plugin](https://frontmcp.dev/reference/plugins/codecall). The model gets `codecall.search`, `codecall.describe` and `codecall.execute` instead of the 40.

It is worth it for questions that need many calls. For one small lookup, or a server with a handful of tools, the usual way is better. The [starter with a page](https://github.com/agentfront/frontmcp-templates/tree/main/code-mode) has the measured numbers.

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
| `FRONTMCP_ALLOWED_HOSTS` | The host names the server answers to, with commas between them. It refuses every other |

## Connect an AI app

For Claude Code on the same computer:

```bash
claude mcp add --transport http my-mcp-server http://localhost:3000/mcp
```

Other apps on your computer take the same address, `http://localhost:3000/mcp`.

ChatGPT and Claude on the web need an address on the internet that starts with `https://`. Put a proxy with a certificate in front of the server, and set `FRONTMCP_ALLOWED_HOSTS` to its name, for example `mcp.example.com`. For Docker write `mcp.example.com,127.0.0.1:3000`, because the health check uses the second one. Then add `https://mcp.example.com/mcp` to the app.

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

- **Keep `runtime: 'interpreter'`.** It reads a script step by step and never hands it to Node.js. The default runtime, `node-vm`, does.
- **A tool that does something** stays out of reach of scripts, and in the tool list. The model calls it by name, and your chat app can ask you first. See `mcp/tools/start-watering.ts`.
- **No secret is needed.** Pausing a run and keeping values between scripts are off, because they belong to a signed-in caller. To use them, add sign-in, a store that all instances share, and `MCP_CODECALL_SECRET`.
- **A tool called from a script shows no widget.** Only the script's answer goes back to the chat. Give a tool with a widget `codecall: { visibleInListTools: true }`.
- **Request limits** are FrontMCP's own: 600 requests a minute and 20 calls at once. All callers who aren't signed in share them, for each running copy of the server.

## Before you add private data

The server is open to anyone who has its address. That is fine for a made-up farm. Before a tool reads something private, add sign-in: change `auth` in `mcp/server.ts`, and read [how clients sign in](https://frontmcp.dev/learn/authenticating-clients). A script calls tools as the person who sent it, so each tool's own checks still apply.

## Where things are

| Path | What it holds |
| --- | --- |
| `mcp/tools/` | The tools, one file for each part of the farm |
| `mcp/script-limits.ts` | What a script may do |
| `mcp/server.ts` | The server with Code Mode |
| `mcp/farm.ts` | The made-up data |
| `src/main.ts` | Starts the server |
| `tests/` | Tests for the code and the sandbox, and in `tests/e2e/` for the built server |

## License

MIT
