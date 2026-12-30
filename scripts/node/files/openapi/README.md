# OpenAPI to MCP for Node.js

Turn an OpenAPI file into an MCP server, and pick the operations the model may see. This version runs on a computer of your own or in a container, and is built with [FrontMCP](https://frontmcp.dev).

- **`openapi.json`** describes the API: its operations, their inputs and their answers.
- **`mcp/operations.ts`** lists the operations the model may use. An operation that is not there does not exist for the model.
- **`mcp/server.ts`** gives both to FrontMCP's OpenAPI adapter, which makes a tool of each operation, checks every input against the file, and calls your API.

It starts with a small sample API of a hotel, in `sample-api/`. Its code answers inside the server, so no request leaves it. With `API_URL` set, every call goes to your API over the network.

<!-- Run it, from scripts/node/readme-sections.md -->

<!-- Run it in Docker, from scripts/node/readme-sections.md -->

<!-- Settings, from scripts/node/readme-sections.md -->

<!-- Connect an AI app, from scripts/node/readme-sections.md -->

<!-- Bring your own API, from openapi/vercel/README.md -->

<!-- Give it the API's key, from openapi/vercel/README.md -->

<!-- Add a tool of your own, from openapi/vercel/README.md -->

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
