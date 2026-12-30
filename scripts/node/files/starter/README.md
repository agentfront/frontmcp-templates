# FrontMCP Starter for Node.js

A TypeScript MCP server with tools, an in-chat widget and tests, for a computer of your own or a container. It is built with [FrontMCP](https://frontmcp.dev).

- **Two tools.** `track_order` shows one order, and `find_orders` lists them. The orders are sample data in `mcp/orders.ts`.
- **A widget.** Claude and ChatGPT draw the answer of `track_order` as the way from the shop to the front door, instead of text.
- **A resource and a prompt**, so you can see how both are written.

<!-- Run it, from scripts/node/readme-sections.md -->

<!-- Run it in Docker, from scripts/node/readme-sections.md -->

<!-- Settings, from scripts/node/readme-sections.md -->

<!-- Connect an AI app, from scripts/node/readme-sections.md -->

<!-- Add a tool, from starter/vercel/README.md -->

<!-- Before you add private data, from starter/vercel/README.md -->

## Where things are

| Path | What it holds |
| --- | --- |
| `mcp/` | The MCP server: tools, the widget, the resource, the prompt and the sample data |
| `src/main.ts` | Starts the server |
| `art/` | The drawings of the widget |
| `tests/` | Tests for the code, and in `tests/e2e/` for the built server |

## License

MIT
