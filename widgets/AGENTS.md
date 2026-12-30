# Working on this project

An MCP server built with FrontMCP 2, inside a Next.js app. The tool `show_seats` answers with a page in the chat, a widget. People pick seats on it, and the server decides who gets them. The server and the widget are in `mcp/`, the data and the rules are in `theater/`, and the page is in `app/` and `components/`.

## Rules

- `theater/box-office.ts` is the only place that decides who gets a seat, at what price and for how long. Never take a price, a time or a code from an input.
- The widget only asks. Everything it checks by itself is for the person's comfort, and the server checks it again.
- `visibility: ['app']` keeps a tool from the model, and is not a lock. A tool for the page must be safe whoever calls it.
- Keep `input: { undeclaredKeys: 'fail' }` in `mcp/server.ts`. A page that sends its own price is refused then.
- A store looks and holds in one step. Never read first and write later.
- Without a store, a deployment holds nothing. Don't fall back to memory there: two machines would give one seat to two people.
- The hall comes from the route, through `hallOf`. Don't add it as an input.
- `summary` must be good without a picture, because an app without widgets shows only that. Never list all seats there.
- A tool with `ui` returns a plain object that fits its `outputSchema`. Don't return `content` yourself.
- Tools are in `mcp/tools/`, one file each. Add a new one to `tools` in `mcp/server.ts`, or no client finds it.
- Set `autoResize: true` for every widget, or the app does not hear how high it is.
- A widget runs in a locked frame, with no cookies, no storage and no other address. Build it with `resourceMode: 'inline'`, so it has everything in it.
- A package that a widget imports must be in `WIDGET_PACKAGES` in `next.config.ts`. Otherwise it works on your computer, and is an empty page in a deployment.
- Tell the model what the person did with `useUpdateModelContext`. Send facts, and no text that a stranger wrote.
- Never put a secret in an answer or in a widget file.
- The seats are one stop for the Tab key, and the arrow keys go from seat to seat. Keep the names that a screen reader says, and seats of at least 24 pixels at a width of 320.
- For a mistake the model or the page can fix, call `this.fail('...')` with what to do next. Don't throw a plain error.
- Every step of the theater scene is a real request or its real answer. Don't draw something that did not happen.
- The drawings in `art/` are functions that return SVG, with no outside input: never put a tool's answer in them.
- FrontMCP packages must all have the same version. Install a plugin or an adapter with the version of `@frontmcp/sdk`.
- A visitor's own AI key stays in the browser. Never send it to a route of this app, and never store or log it.
- The shared chat costs money. Count every message with `takeMessage` before you call a model.

## Check your work

```bash
npm run typecheck
npm test
npm run build && npm run test:e2e
```

When you change what a page may ask for, add an attempt to break it to `tests/page-lies.spec.ts`. Set `TEST_REDIS_URL` to an empty Redis, and the tests also run on Redis and on two servers.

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
