# Working on this project

An MCP server built with FrontMCP 2, for Node.js. The server is in `mcp/`, and `src/main.ts` starts it.

## Rules

- One tool per file in `mcp/tools/`. Register it in `mcp/server.ts`, or no client sees it.
- Describe every input with `.describe()`. The model reads it.
- Say in a tool's `description` when to use it. Set `readOnlyHint` or `destructiveHint` in `annotations`.
- For a mistake the model can fix, call `this.fail('...')` with what to do next. Don't throw a plain error.
- A widget's page is compiled when the server starts, so it holds no data. It reads each answer from the `tool:result` event, and writes it with `textContent`, never `innerHTML`.
- The drawings in `art/` are functions that return SVG, with no outside input: never put a tool's answer in them.
- FrontMCP packages must all have the same version. Install a plugin or an adapter with the version of `@frontmcp/sdk`.
- Keep `"type": "module"` out of `package.json`. The build writes CommonJS, and the server doesn't start with it.

## Check your work

```bash
npm run typecheck
npm test
npm run build && npm run test:e2e
```

Add a test to `tests/server.spec.ts` for every new tool: one answer, and one mistake.

## FrontMCP docs

- For agents: add the MCP server `https://mcp.frontmcp.dev`, or read `https://frontmcp.dev/llms.txt`.
- For people: https://frontmcp.dev/learn
