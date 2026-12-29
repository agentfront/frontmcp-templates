# Working on this project

An MCP server built with FrontMCP 2, inside a Next.js app. A person asks once to be told when a ship comes in, and the server writes to their AI app when it happens. The server is in `mcp/`, the harbour and who may open it are in `harbour/`, and the page is in `app/` and `components/`.

## Rules

- Events are in `mcp/events/` and tools in `mcp/tools/`, one file each. Add a new one to `events` or `tools` in `mcp/server.ts`, or no client finds it.
- Say who an event is for with `audience` every time you publish. Leave it out only for news that everybody may read. `match()` comes after it, and only sorts out what a person asked for.
- A model reads what an event says. Send ids and a few facts. Never send text that a stranger wrote.
- Publish with an `eventId` of your own when you may send the same news twice.
- The address of the server, the id of a harbour and the link to the sign-in page are no secrets. None of them may ever be enough to open a harbour. Only the cookie is, in `harbour/access.ts`.
- `whoSignsIn` takes the harbour from the route, never from a field, an address or a header that a client can choose.
- Never put the secret of a harbour, a token or the secret of an inbox in an answer of a tool, an address or a log.
- Every route that changes something checks `isFromThisSite` first.
- Never add an MCP tool that lets a ship in. The page would no longer show who did it.
- The inbox checks the seal over the text as it came. Never parse the body first, and never show a letter that was refused.
- Without a store or without `JWT_SECRET`, a deployment promises nothing. Don't add a way around that.
- `unsafeAllowLocalCallbacks` is for one process on your own computer. Never switch it on for a deployment.
- The list in `mcp/ai-apps.ts` says where a sign-in may lead to. Add the exact address of an app, never a whole host.
- FrontMCP needs the TCP address of Redis (`REDIS_URL`). The page's own records use the REST address.
- For a mistake the model can fix, call `this.fail('...')` with what to do next. Don't throw a plain error.
- Every step of the harbour scene is a real request or its real answer. Don't draw something that did not happen.
- The drawings in `art/` are functions that return SVG, with no outside input: never put a tool's answer in them.
- Keep `serverExternalPackages: ['@frontmcp/sdk']` in `next.config.ts`. Without it, the build fails.
- `/oauth/` has no page-wide content security policy, because its form leads back to the AI app. The sign-in page brings its own.
- FrontMCP packages must all have the same version. Install a plugin or an adapter with the version of `@frontmcp/sdk`.
- A visitor's own AI key stays in the browser. Never send it to a route of this app, and never store or log it.
- The shared chat costs money. Count every message with `takeMessage` before you call a model.

## Check your work

```bash
npm run typecheck
npm test
npm run build && npm run test:e2e
```

When you change who is told, add a test to `tests/events.spec.ts`. When you change who may open a harbour, add an attempt to break it to `tests/access.spec.ts`. Set `TEST_REDIS_URL` to an empty Redis for tests, and both test commands use it too: the second one then starts two servers on it.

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
