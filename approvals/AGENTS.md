# Working on this project

An MCP server built with FrontMCP 2, inside a Next.js app. An AI refunds small amounts by itself, and waits for a person for large ones. The server is in `mcp/`, the rules and the approver are in `desk/`, and the page is in `app/` and `components/`.

## Rules

- Tools are in `mcp/tools/`, one file each. Add a new one to `tools` in `mcp/server.ts`, or no client finds it.
- A tool that pays extends `RefundTool` and asks `this.desk.refund()` first. Do the real work only when `kind` is `paid`: that comes back once.
- Every decision about a refund is in `desk/rules.ts`, in functions that take a ledger and give a new one. Keep them free of requests, clocks and stores.
- Never write to a store around `RefundDesk`. It saves with a compare in one step, so calls at the same moment can't both pay.
- A yes belongs to one ticket and one amount. If you add an input that changes what happens, save it in the request and compare it.
- The model sees the MCP address, the id of a request and the link to the approval page. None of them may ever be enough to approve. Only the cookie is, in `desk/access.ts`. Never accept a cookie that the store does not know when there is a password: that would let anyone guess it.
- Never add an MCP tool that approves, and never put the secret of a desk in an answer, a page, an address or a log.
- Every route that changes something checks `isFromThisSite` first.
- Without a store, a deployment pays nothing. Don't add a way around that.
- Never let the paid refunds of the main desk expire. The next refund is counted on top of them.
- Money is in whole cents inside, and in euros in the tools. Convert with `mcp/money.ts`.
- For a mistake the model can fix, call `this.fail('...')` with what to do next. Don't throw a plain error.
- Don't use `this.elicit()` to ask for a yes. Not every AI app can answer it, and the answer does not come from the approver's browser.
- Every step of the railway is a real call or a real decision. Don't draw something that did not happen.
- The drawings in `art/` are functions that return SVG, with no outside input: never put a tool's answer in them.
- Keep `serverExternalPackages: ['@frontmcp/sdk']` in `next.config.ts`. Without it, the build fails.
- FrontMCP packages must all have the same version. Install a plugin or an adapter with the version of `@frontmcp/sdk`.
- A visitor's own AI key stays in the browser. Never send it to a route of this app, and never store or log it.
- The shared chat costs money. Count every message with `takeMessage` before you call a model.

## Check your work

```bash
npm run typecheck
npm test
npm run build && npm run test:e2e
```

When you change a rule, add a test to `tests/refunds.spec.ts`. It runs on every store: set `TEST_REDIS_URL` and `TEST_REDIS_TOKEN` to an Upstash database for tests to include Redis. When you change who may approve, add an attempt to break it to `tests/access.spec.ts`.

## FrontMCP docs

- For agents: add the MCP server `https://mcp.frontmcp.dev`, or read `https://frontmcp.dev/llms.txt`.
- For people: https://frontmcp.dev/learn

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
