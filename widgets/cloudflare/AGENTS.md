# Working on this project

An MCP server built with FrontMCP 2, on Cloudflare Workers. The tool `show_seats` answers with a page in the chat, a widget. People pick seats on it, and the server decides who gets them. The server and the widget are in `mcp/`, the data and the rules are in `theater/`, and the page is in `app/` and `components/`. It is written as for Next.js 16, and vinext builds it for Workers.

## Rules

- `theater/box-office.ts` is the only place that decides who gets a seat, at what price and for how long. Never take a price, a time or a code from an input.
- The widget only asks. Everything it checks by itself is for the person's comfort, and the server checks it again.
- `visibility: ['app']` keeps a tool from the model, and is not a lock. A tool for the page must be safe whoever calls it.
- Keep `input: { undeclaredKeys: 'fail' }` in `mcp/server.ts`. A page that sends its own price is refused then.
- A store looks and holds in one step. Never read first and write later.
- The held seats are in the Durable Object of `theater/seat-store.ts`. Don't keep them in memory: a Worker runs in many copies, and two would give one seat to two people.
- Never wait between looking and writing in a Durable Object. Another request can come in while it waits.
- Changed what a Durable Object keeps? Then it still finds the old data after a deployment. A new class needs a new entry in `migrations` in `wrangler.jsonc`.
- The hall comes from the route, through `hallOf`. Don't add it as an input.
- `summary` must be good without a picture, because an app without widgets shows only that. Never list all seats there.
- A tool with `ui` returns a plain object that fits its `outputSchema`. Don't return `content` yourself.
- Tools are in `mcp/tools/`, one file each. Add a new one to `tools` in `mcp/server.ts`, or no client finds it.
- A widget runs in a locked frame, with no cookies, no storage and no other address. Its page has everything in it, React too: leave `resourceMode` unset.
- The build makes its page, with `compiled-widgets.ts`. So a widget has to be in `mcp/widgets/`, its name ends in `.widget.tsx`, and `ui.template.file` is its path from this folder.
- Tell the model what the person did with `useUpdateModelContext`. Send facts, and no text that a stranger wrote.
- Never put a secret in an answer or in a widget file.
- The seats are one stop for the Tab key, and the arrow keys go from seat to seat. Keep the names that a screen reader says, and seats of at least 24 pixels at a width of 320.
- For a mistake the model or the page can fix, call `this.fail('...')` with what to do next. Don't throw a plain error.
- Every step of the theater scene is a real request or its real answer. Don't draw something that did not happen.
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

When you change what a page may ask for, add an attempt to break it to `tests/page-lies.spec.ts`. `npm test` runs the Durable Object in the runtime of Workers.

## FrontMCP docs

- For agents: add the MCP server `https://mcp.frontmcp.dev`, or read `https://frontmcp.dev/llms.txt`.
- For people: https://frontmcp.dev/learn
