# Working on this project

An MCP server built with FrontMCP 2, inside a Next.js app. It has tools of a kitchen, and skills that say how this bakery uses them. The skills are in `skills/`, the server is in `mcp/`, what the kitchen does is in `bakery/`, and the page is in `app/` and `components/`.

## Rules

- `bakery/kitchen.ts` works out the bread from the steps alone. It must never know if a recipe was read, and it imports nothing.
- A tool says what a baker would see, and never what is right or wrong. What is right is in the recipes.
- A folder in `skills/` is one skill, and its name is the name of the skill. Its `SKILL.md` starts with `name` and `description`. The description says what it is for, and when to read it.
- A skill steers a model. Never make one from what a user typed, and never put a secret in it: everybody who can call the server can read it.
- `open_recipe` looks a page up in `pages`. Never turn an input into a path.
- Changed a recipe, the text of a tool or the kitchen? Then `bakery/measured.json` is out of date. Run `npm run measure -- --save`, or tell the person who can.
- Print only what somebody proved. In `components/reads`, each app says who proved it: we tried it, or its makers say so, with a link.
- The dough comes from outside. `unwrap` checks every step, and refuses what it does not know.
- Keep `input: { undeclaredKeys: 'fail' }` in `mcp/server.ts`. A field that a tool does not have is refused then.
- The instructions in `lib/assistant.ts` never name the bakery or its recipes. The model has to hear of them from the server.
- Tools are in `mcp/tools/`, one file each. Add a new one to `tools` in `mcp/server.ts`, or no client finds it.
- For a mistake the model can fix, call `this.fail('...')` with what to do next. Don't throw a plain error.
- The drawings in `art/` are functions that return SVG. They take numbers from the kitchen, and never a text from outside.
- Every step of the bakery scene is a real request or its real answer. Don't draw something that did not happen.
- FrontMCP packages must all have the same version. Install a plugin or an adapter with the version of `@frontmcp/sdk`.
- A visitor's own AI key stays in the browser. Never send it to a route of this app, and never store or log it.
- The shared chat costs money. Count every message with `takeMessage` before you call a model.

## Check your work

```bash
npm run typecheck
npm test
npm run build && npm run test:e2e
```

When you change what a tool takes, add an attempt to break it to `tests/attacks.spec.ts`.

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
