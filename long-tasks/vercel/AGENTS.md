# Working on this project

An MCP server built with FrontMCP 2, inside a Next.js app. The tool `take_picture` starts work that takes minutes, and answers at once. Vercel Workflow does the work. The work is in `workflows/`, the server and its widget are in `mcp/`, what they share is in `observatory/`, and the page is in `app/` and `components/`.

## Rules

- A tool never waits for the work. It starts it, reads how far it is, or passes on an answer.
- Don't use FrontMCP's `taskSupport`, tasks or jobs here. They live in the server's process, so on Vercel they last no longer than one function may run.
- `workflows/take-picture.ts` runs again from its start after every wait. In a function with `'use workflow'`, don't read the clock, the network or files, and don't use `node:` modules. Do that in a function with `'use step'`.
- A step can run twice. The second time must give the same result, or do no harm. The seed of an exposure is why this one does.
- What a step gets and returns is stored, and costs money. Keep it small.
- Write `return await` in a function with `using`. Without `await`, the question closes before anybody can answer.
- `observatory/pictures.ts` is the only place that talks to the engine. The id of a picture goes through `keyOf` first, so the engine only sees a hash.
- Never answer with a run id, a hook token or somebody else's id. Never add a tool that lists pictures.
- A wrong id, an old one and somebody else's get the same words.
- Every start goes through `findLimit`. The engine lists 100 runs at once, so a limit above that can't be checked.
- Everything a person hears about a picture comes from `readLog`, which reads the engine's log. Don't keep a second state.
- Keep `input: { undeclaredKeys: 'fail' }` in `mcp/server.ts`.
- The route chooses the telescope, through `telescopeFor`. Don't add its speed as an input.
- `visibility: ['app']` keeps a tool from the model, and is not a lock. A tool for the page must be safe whoever calls it.
- A tool that answers with an image returns `content` and `structuredContent` through `withImage`. Never put the image into `structuredContent`: some models read it as text.
- The widget asks by itself. It must stop when the work is over, when nobody looks, and when the server fails again and again.
- The words in `role="status"` change only with the state. A screen reader must not hear every exposure.
- A widget runs in a locked frame, with no cookies, no storage and no other address. A package that it imports must be in `WIDGET_PACKAGES` in `next.config.ts`, or it is an empty page in a deployment.
- A chat may load a widget again with its old answer. So it asks the server for the newest state first.
- Tools are in `mcp/tools/`, one file each. Add a new one to `tools` in `mcp/server.ts`, or no client finds it.
- For a mistake the model or the page can fix, call `this.fail('...')` with what to do next. Don't throw a plain error.
- Everything on the page is a real request or its real answer. Say what is made up: the telescope, its clouds and its pauses.
- The page prints only waiting times that somebody documents, with a link.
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

`npm test` runs whole workflows in this process, and `wakeUp()` skips their waits. When you change what a caller may do, add an attempt to break it to `tests/attacks.spec.ts`.

## Docs

- Workflow: `node_modules/workflow/docs/`, the docs of the installed version.
- FrontMCP, for agents: add the MCP server `https://mcp.frontmcp.dev`, or read `https://frontmcp.dev/llms.txt`.
- FrontMCP, for people: https://frontmcp.dev/learn

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
