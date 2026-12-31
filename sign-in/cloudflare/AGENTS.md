# Working on this project

An MCP server built with FrontMCP 2, on Cloudflare Workers. Everybody asks the same question, and the server answers each person for themselves, because it knows who asks. The server is in `mcp/`, the people, the data and the rules are in `house/`, and the page is in `app/` and `components/`. It is written as for Next.js 16, and vinext builds it for Workers.

## Rules

- Who asks is never an argument of a tool. It comes from the key, through `this.resident`. Don't add an input for a name, an email, an apartment or an id of the person.
- `whoAsks` in `house/who-asks.ts` is the only place that decides who somebody is. Don't read `this.auth` anywhere else.
- Never take the person from `_meta`, a header, a cookie or a form of a request.
- An email address counts only when the provider has checked it. `this.auth.user.email` is there also when it has not, so keep the check of `email_verified`.
- A tool for some people only has `authorities`. That hides it from the others, and refuses them too. Don't check roles inside `execute`.
- Tools are in `mcp/tools/`, one file each. Add a new one to `tools` in `mcp/server.ts`, or no client finds it.
- The demo sign-in lets anybody be anybody. Never put real data behind it.
- With one of the three `SIGN_IN_` settings, the demo is over. Don't add a way back to it when another one is missing.
- Without `SITE_URL` or without `JWT_SECRET`, a deployment lets nobody in. Don't add a way around that.
- The address of the site comes from `house/site-address.ts`, never from a header of a request.
- `local.issuer` is the address of the site, without a path. Otherwise the return address of the provider does not work. FrontMCP then has the description of the sign-in under `/.well-known/oauth-authorization-server/mcp` only, so `app/.well-known/` also answers without `/mcp`, where AI apps look.
- The list in `mcp/ai-apps.ts` says where a key may be sent. Add the exact address of an app, never a whole host.
- Never put a key, a code or a secret in an answer, an address, a log or the page. The page shows what a key says, with `describePerson`.
- Every route that changes something checks `isFromThisSite` first.
- The sign-ins and the counted tries are in the Durable Object of `house/house-store.ts`. Don't keep them in memory: a Worker runs in many copies.
- Never wait between looking and writing in a Durable Object. Another request can come in while it waits.
- `isDeployed` reads `process.env.NODE_ENV` by its full name, because the build writes the value in there. Read in another way, it is empty in a Worker.
- For a mistake the model can fix, call `this.fail('...')` with what to do next. Don't throw a plain error.
- Every step of the house scene is a real request or its real answer. Don't draw something that did not happen.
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

When you change who gets in, add an attempt to break it to `tests/who-asks.spec.ts`, and for the provider to `tests/provider.spec.ts`. `tests/store.spec.ts` runs the Durable Object in the runtime of Workers, with a new copy of the server for every step.

## FrontMCP docs

- For agents: add the MCP server `https://mcp.frontmcp.dev`, or read `https://frontmcp.dev/llms.txt`.
- For people: https://frontmcp.dev/learn
