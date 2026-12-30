# Working on this project

An MCP server built with FrontMCP 2, on Cloudflare Workers. The server is in `mcp/`, and the page is in `app/` and `components/`. It is written as for Next.js 16, and vinext builds it for Workers.

## Rules

- One tool per file in `mcp/tools/`. Register it in `mcp/server.ts`, or no client sees it.
- Describe every input with `.describe()`. The model reads it, and so does the form on the page.
- Say in a tool's `description` when to use it. Set `readOnlyHint` or `destructiveHint` in `annotations`.
- For a mistake the model can fix, call `this.fail('...')` with what to do next. Don't throw a plain error.
- A widget's page is compiled when the server starts, so it holds no data. It reads each answer from the `tool:result` event, and writes it with `textContent`, never `innerHTML`.
- The widget and the page share the drawings in `art/`. They are functions that return SVG, with no outside input: never put a tool's answer in them.
- A Worker has no files at run time. The page shows code through `lib/project-files.ts`, which puts it in the build.
- Keep the `compatibility_flags` in `wrangler.jsonc`. Without `fetch_redirect_error`, the page answers with an error.
- Keep `@modelcontextprotocol/client` in `package.json`. FrontMCP loads it only when it needs it, but the build fails without it.
- The page shows the code of the tools listed in `lib/source.ts`, to everyone. Don't add a tool whose code is private.
- FrontMCP packages must all have the same version. Install a plugin or an adapter with the version of `@frontmcp/sdk`.
- A visitor's own AI key stays in the browser. Never send it to a route of this app, and never store or log it.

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
