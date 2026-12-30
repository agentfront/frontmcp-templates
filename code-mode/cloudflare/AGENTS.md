# Working on this project

An MCP server built with FrontMCP 2 and its CodeCall plugin, on Cloudflare Workers. The server is in `mcp/`, and the page is in `app/` and `components/`. It is written as for Next.js 16, and vinext builds it for Workers.

## Rules

- Tools are in `mcp/tools/`, one file for each part of the farm. Add a new one to `tools` in `mcp/tools/index.ts`, or no client finds it.
- Always give a tool an `outputSchema`. A model writes scripts against it, and `codecall.describe` shows it.
- Say in a tool's `description` what it answers, in the words a person would use. The model finds it by searching them.
- Set `readOnlyHint: true` only on a tool that changes nothing. Scripts may call every tool that has it, and anyone can send a script.
- A tool that does something gets `codecall: { visibleInListTools: true }`, and stays out of reach of scripts.
- For a mistake the model can fix, call `this.fail('...')` with what to do next. Don't throw a plain error.
- Never loosen a limit in `mcp/script-limits.ts` to make a script work. Make the script smaller, or do the heavy work in a tool.
- Keep `runtime: 'interpreter'`. The default runtime fails on Workers.
- `tools/list` comes in pages of 40. Read them all with `listTools` in `lib/mcp-client.ts`.
- AI providers take no dots in a tool's name. Give the AI SDK its tools with `toolsForModel`.
- Every number on the page is counted on real calls. Don't write one down in the page. The README has the same numbers, and `tests/questions.spec.ts` checks the calls.
- The drawings in `art/` are functions that return SVG, with no outside input: never put a tool's answer in them.
- A Worker has no files at run time. The page shows code through `lib/project-files.ts`, which puts it in the build.
- Keep the `compatibility_flags` in `wrangler.jsonc`. Without `fetch_redirect_error`, the page answers with an error.
- Keep `@modelcontextprotocol/client` in `package.json`. FrontMCP loads it only when it needs it, but the build fails without it.
- FrontMCP packages must all have the same version. Install a plugin or an adapter with the version of `@frontmcp/sdk`.
- A visitor's own AI key stays in the browser. Never send it to a route of this app, and never store or log it.

## Check your work

```bash
npm run typecheck
npm test
npm run build && npm run test:e2e
```

`tests/server.spec.ts` calls every tool. If yours needs an input it doesn't know, add an example there. When you change a limit, add a script that reaches it to `tests/sandbox.spec.ts`.

## FrontMCP docs

- For agents: add the MCP server `https://mcp.frontmcp.dev`, or read `https://frontmcp.dev/llms.txt`.
- For people: https://frontmcp.dev/learn, and https://frontmcp.dev/reference/plugins/codecall for this plugin
