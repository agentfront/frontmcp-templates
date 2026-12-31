# Working on this project

An MCP server built with FrontMCP 2, on Cloudflare Workers. A person asks once to be told when a ship comes in, and the server writes to their AI app when it happens. The server is in `mcp/`, the harbor and who may open it are in `harbor/`, and the page is in `app/` and `components/`. It is written as for Next.js 16, and vinext builds it for Workers.

## Rules

- Events are in `mcp/events/` and tools in `mcp/tools/`, one file each. Add a new one to `events` or `tools` in `mcp/server.ts`, or no client finds it.
- Say who an event is for with `audience` every time you publish. Leave it out only for news that everybody may read. `match()` comes after it, and only sorts out what a person asked for.
- A model reads what an event says. Send ids and a few facts. Never send text that a stranger wrote.
- Publish with an `eventId` of your own when you may send the same news twice.
- The address of the server, the id of a harbor and the link to the sign-in page are no secrets. None of them may ever be enough to open a harbor. Only the cookie is, in `harbor/access.ts`.
- `whoSignsIn` takes the harbor from the route, never from a field, an address or a header that a client can choose.
- Never put the secret of a harbor, a token or the secret of an inbox in an answer of a tool, an address or a log.
- Every route that changes something checks `isFromThisSite` first.
- Never add an MCP tool that lets a ship in. The page would no longer show who did it.
- The inbox checks the seal over the text as it came. Never parse the body first, and never show a letter that was refused.
- Without `SITE_URL` or without `JWT_SECRET`, a deployment promises nothing. Don't add a way around that.
- `unsafeAllowLocalCallbacks` is for your own computer. Never switch it on for a deployment.
- The list in `mcp/ai-apps.ts` says where a sign-in may lead to. Add the exact address of an app, never a whole host.
- Harbors, sign-ins and subscriptions are in the Durable Objects of `harbor/harbor-store.ts` and `harbor/server-store.ts`. Don't keep them in memory: a Worker runs in many copies.
- Never wait between looking and writing in a Durable Object. Another request can come in while it waits.
- `setup.ts` reads `process.env.NODE_ENV` by its full name, because the build writes the value in there. Read in another way, it is empty in a Worker.
- Keep `global_fetch_strictly_public` in `wrangler.jsonc`. Without it, a deployed Worker can't write to its own inbox.
- For a mistake the model can fix, call `this.fail('...')` with what to do next. Don't throw a plain error.
- Every step of the harbor scene is a real request or its real answer. Don't draw something that did not happen.
- The drawings in `art/` are functions that return SVG, with no outside input: never put a tool's answer in them.
- `/oauth/` has no page-wide content security policy, because its form leads back to the AI app. The sign-in page brings its own.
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

When you change who is told, add a test to `tests/events.spec.ts`. When you change who may open a harbor, add an attempt to break it to `tests/access.spec.ts`. `tests/store.spec.ts` runs the Durable Objects in the runtime of Workers.

## FrontMCP docs

- For agents: add the MCP server `https://mcp.frontmcp.dev`, or read `https://frontmcp.dev/llms.txt`.
- For people: https://frontmcp.dev/learn
