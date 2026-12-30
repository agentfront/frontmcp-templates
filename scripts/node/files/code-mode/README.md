# Code Mode MCP Server for Node.js

A TypeScript MCP server with 41 tools that a model doesn't have to read one by one. It searches for the tools it needs, then sends one script that calls them in a sandbox on your server. This version runs on a computer of your own or in a container, and is built with [FrontMCP](https://frontmcp.dev).

- **41 tools** of a made-up farm: fields, soil, weather, water, machines, harvest, market and team. 40 of them read. One, `start_watering`, would do something.
- **Code Mode**, by the [CodeCall plugin](https://frontmcp.dev/reference/plugins/codecall). The model gets `codecall.search`, `codecall.describe` and `codecall.execute` instead of the 40.

It is worth it for questions that need many calls. For one small lookup, or a server with a handful of tools, the usual way is better. The [starter with a page](https://github.com/agentfront/frontmcp-templates/tree/main/code-mode) has the measured numbers.

<!-- Run it, from scripts/node/readme-sections.md -->

<!-- Run it in Docker, from scripts/node/readme-sections.md -->

<!-- Settings, from scripts/node/readme-sections.md -->

<!-- Connect an AI app, from scripts/node/readme-sections.md -->

<!-- Add a tool, from code-mode/vercel/README.md -->

<!-- What a script may do, from code-mode/vercel/README.md -->

<!-- Before you add private data, from code-mode/vercel/README.md -->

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
