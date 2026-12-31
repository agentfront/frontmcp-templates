# Working on this project

An MCP server built with FrontMCP 2, on Cloudflare Workers. The tool `take_picture` starts work that takes minutes, and answers at once. Cloudflare Workflows does the work. The work is in `workflows/`, the server and its widget are in `mcp/`, what they share is in `observatory/`, and the page is in `app/` and `components/`. It is written as for Next.js 16, and vinext builds it for Workers.

## Rules

- A tool never waits for the work. It starts it, reads how far it is, or passes on an answer.
- Don't use FrontMCP's `taskSupport`, tasks or jobs here. They live in the server's process, and a Worker is gone at any moment.
- `workflows/take-picture.ts` runs again from its start after every wait, and the engine skips what is done. It knows a step by its name. So a name is never used twice, and never depends on the clock or on chance.
- Outside `step.do`, only decide what comes next. Everything that reads, writes or computes is inside.
- A step can run twice. The second time must give the same result, or do no harm. The seed of an exposure is why this one does.
- What a step returns is stored, costs money, and may have 1 MiB. Keep it small.
- `waitForEvent` throws when nobody answered in time. The answer itself is in the picture's Durable Object, and the event only wakes the work up.
- `observatory/pictures.ts` is the only place that starts, wakes and ends the work. The id of a picture goes through `keyOf` first, so the engine only sees a hash.
- Never answer with the name of a run or somebody else's id. Never add a tool that lists pictures.
- A wrong id, an old one and somebody else's get the same words.
- Every start takes its place in `StartCounter` first. It counts and writes in one step.
- Everything a person hears about a picture comes from `PictureStore`. The steps write it down. Don't keep a second state.
- Never wait between looking and writing in a Durable Object. Another request can come in while it waits.
- Changed what a Durable Object keeps? Then it still finds the old data after a deployment. A new class needs a new entry in `migrations` in `wrangler.jsonc`.
- Keep `input: { undeclaredKeys: 'fail' }` in `mcp/server.ts`.
- The route chooses the telescope, through `telescopeFor`. Don't add its speed as an input.
- `visibility: ['app']` keeps a tool from the model, and is not a lock. A tool for the page must be safe whoever calls it.
- A tool that answers with an image returns `content` and `structuredContent` through `withImage`. Never put the image into `structuredContent`: some models read it as text.
- The widget asks by itself. It must stop when the work is over, when nobody looks, and when the server fails again and again.
- The words in `role="status"` change only with the state. A screen reader must not hear every exposure.
- A widget runs in a locked frame, with no cookies, no storage and no other address. The build makes its page, with `compiled-widgets.ts`. So a widget has to be in `mcp/widgets/`, its name ends in `.widget.tsx`, and `ui.template.file` is its path from this folder.
- A chat may load a widget again with its old answer. So it asks the server for the newest state first.
- Tools are in `mcp/tools/`, one file each. Add a new one to `tools` in `mcp/server.ts`, or no client finds it.
- For a mistake the model or the page can fix, call `this.fail('...')` with what to do next. Don't throw a plain error.
- Everything on the page is a real request or its real answer. Say what is made up: the telescope, its clouds and its pauses.
- The page prints only waiting times that somebody documents, with a link.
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

`npm test` runs whole workflows on the engine in the runtime of Workers, and `setSky()` skips their waits. When you change what a caller may do, add an attempt to break it to `tests/attacks.spec.ts`.

## Docs

- Workflows: https://developers.cloudflare.com/workflows/
- FrontMCP, for agents: add the MCP server `https://mcp.frontmcp.dev`, or read `https://frontmcp.dev/llms.txt`.
- FrontMCP, for people: https://frontmcp.dev/learn
