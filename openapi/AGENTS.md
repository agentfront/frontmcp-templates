# Working on this project

An MCP server built with FrontMCP 2 from an OpenAPI file, inside a Next.js app. The server is in `mcp/`, and the page is in `app/` and `components/`.

## Rules

- `mcp/operations.ts` decides what the model may use. Add an operation only when asked to, and never the whole API at once.
- Before you add an operation that writes, deletes or shows personal data, say so and check that the server has sign-in. It is open to anyone by default.
- Change what a tool is called or says in `mcp/operations.ts`, not in `openapi.json`: the next version of the API's file would undo it.
- Say in a tool's `description` when to use it.
- Give the API's key to the adapter with `staticAuth`, from `process.env`. Never put a key in `openapi.json`, in a tool's input or in the page.
- The adapter refuses to load a spec from an address inside a private network. Don't turn that off. Import the file instead, as `mcp/server.ts` does.
- A tool of your own goes in `mcp/tools/`, one per file. For a mistake the model can fix, call `this.fail('...')` with what to do next.
- A widget's page is compiled when the server starts, so it holds no data. It reads the API's answer from `structuredContent.data` of the `tool:result` event, and writes it with `textContent`, never `innerHTML`.
- The drawings in `art/` are functions that return SVG, with no outside input: never put a tool's answer in them.
- FrontMCP packages must all have the same version.
- Keep `serverExternalPackages: ['@frontmcp/sdk']` in `next.config.ts`. Without it, the build fails.
- A visitor's own AI key stays in the browser. Never send it to a route of this app, and never store or log it.
- The shared chat costs money. Count every message with `takeMessage` before you call a model.

## Check your work

```bash
npm run typecheck
npm test
npm run build && npm run test:e2e
```

Add a test to `tests/server.spec.ts` for every new tool: one answer, and one mistake.

## FrontMCP docs

- For agents: add the MCP server `https://mcp.frontmcp.dev`, or read `https://frontmcp.dev/llms.txt`.
- For people: https://frontmcp.dev/learn/wrapping-an-openapi-service
