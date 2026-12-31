# Working on this project

An MCP server built with FrontMCP 2, on Cloudflare Workers. An AI refunds small amounts by itself, and waits for a person for large ones. The server is in `mcp/`, the rules and the approver are in `desk/`, and the page is in `app/` and `components/`. It is written as for Next.js 16, and vinext builds it for Workers.

## Rules

- Tools are in `mcp/tools/`, one file each. Add a new one to `tools` in `mcp/server.ts`, or no client finds it.
- A tool that pays extends `RefundTool` and asks `this.desk.refund()` first. Do the real work only when `kind` is `paid`: that comes back once.
- Every decision about a refund is in `desk/rules.ts`, in functions that take a ledger and give a new one. Keep them free of requests, clocks and stores.
- Never write to a store around `RefundDesk`. It saves with a compare in one step, so calls at the same moment can't both pay.
- A yes belongs to one ticket and one amount. If you add an input that changes what happens, save it in the request and compare it.
- The model sees the MCP address, the id of a request and the link to the approval page. None of them may ever be enough to approve. Only the cookie is, in `desk/access.ts`. Never accept a cookie that the store does not know when there is a password: that would let anyone guess it.
- Never add an MCP tool that approves, and never put the secret of a desk in an answer, a page, an address or a log.
- Every route that changes something checks `isFromThisSite` first.
- The refunds are in the Durable Object of `desk/refund-store.ts`. Don't keep them in memory: a Worker runs in many copies, and forgets.
- Never wait between looking and writing in a Durable Object. Another request can come in while it waits.
- Changed what a Durable Object keeps? Then it still finds the old data after a deployment.
- Never let the paid refunds of the main desk expire. The next refund is counted on top of them.
- Money is in whole cents inside, and in euros in the tools. Convert with `mcp/money.ts`.
- For a mistake the model can fix, call `this.fail('...')` with what to do next. Don't throw a plain error.
- Don't use `this.elicit()` to ask for a yes. Not every AI app can answer it, and the answer does not come from the approver's browser.
- Every step of the railway is a real call or a real decision. Don't draw something that did not happen.
- The drawings in `art/` are functions that return SVG, with no outside input: never put a tool's answer in them.
- FrontMCP packages must all have the same version. Install a plugin or an adapter with the version of `@frontmcp/sdk`.
- A visitor's own AI key stays in the browser. Never send it to a route of this app, and never store or log it.
- A Worker has no files at run time. The page shows code through `lib/project-files.ts`, which puts it in the build.
- Keep the `compatibility_flags` in `wrangler.jsonc`. Without `fetch_redirect_error`, the page answers with an error.
- Keep `@modelcontextprotocol/client` in `package.json`. FrontMCP loads it only when it needs it, but the build fails without it.

## Check your work

```bash
npm run typecheck
npm test
npm run build && npm run test:e2e
```

When you change a rule, add a test to `tests/refunds.spec.ts`. It runs in memory, and on the Durable Object in the runtime of Workers. When you change who may approve, add an attempt to break it to `tests/access.spec.ts`.

## FrontMCP docs

- For agents: add the MCP server `https://mcp.frontmcp.dev`, or read `https://frontmcp.dev/llms.txt`.
- For people: https://frontmcp.dev/learn
