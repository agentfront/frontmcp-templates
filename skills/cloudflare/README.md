# MCP Skills

![A bakery cut open, drawn from above, and beside it a golden croissant baked with the recipe and a dark one baked without it](./public/opengraph-image.png)

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/agentfront/frontmcp-templates/tree/main/skills/cloudflare)

<!-- dash-content-start -->

A TypeScript MCP server that knows how your team does things. Tools are what an AI app can do. A skill is how you do it: a folder with a Markdown file. You write it once, and every AI app that calls your server can work that way. The example is a small bakery with four kitchen tools and two recipes. It runs on Cloudflare Workers, and is built with [FrontMCP](https://frontmcp.dev).

There is nothing to fill in: no secret, no store. But [plan on Workers Paid](#on-cloudflare). When the deployment is ready, open the page, and add the address it shows to your AI app. The page has the steps for ChatGPT, Claude, Claude Code, Grok Build (Cursor) and VS Code.

> **What is made up, and what is not.** The kitchen is made up, and so are its two house facts: the flour is thirsty, and the oven is 25 degrees hotter than its dial. A model can't know them. But nothing is rigged: `bakery/kitchen.ts` works out the bread from the steps alone, and never knows if a recipe was read. The chats on the page are real.

## What is in it

- **Two skills**, `skills/bake-croissants` and `skills/bake-rye-bread`. Each is a folder with a `SKILL.md`, and the croissants have one more page about the oven.
- **Four kitchen tools**: `mix_dough`, `fold_dough`, `rest_dough` and `bake`. They say what a baker would see, and never what is right.
- **One tool for the recipes**, `open_recipe`, for the many apps and models that only know tools.
- **A page in the chat.** `bake` shows the bread, drawn from its numbers. It is a function that returns HTML, without React.
- **A page that shows it.** Bake yourself, first without the recipe and then with it. See what real models baked, how much an app reads and when, and five tricks that don't work. Every press is a real request.
- **`npm run measure`**, which asks a model the same question again and again, without your skills and with them.
- **A chat** with the same tools. It runs on the visitor's own key.

<!-- dash-content-end -->

## How it works

An app reads a skill in three steps, and only as far as it needs:

1. **When it connects**, one line about each skill: its name and its description.
2. **When it bakes**, the recipe: `SKILL.md`.
3. **When it wants more**, a page that the recipe links to, such as `references/oven.md`.

One folder is served in three ways:

| Way | For whom | What we know, on December 30, 2026 |
| --- | --- | --- |
| The tool `open_recipe` | Every app and model that calls tools | We tried it: Haiku 5.5 in Claude Code opened the recipe in 4 of 4 chats |
| The address `skill://bake-croissants/SKILL.md` | Apps that let the model read resources | We tried it in Claude Code: Sonnet 5.6 read it in 3 of 3 chats, before there was a tool. Haiku 5.5 never looked there |
| `skills/list`, the [Skills extension of MCP](https://modelcontextprotocol.io/extensions/skills/overview) | Apps that know skills themselves | Not tried by us. [Claude Code says](https://code.claude.com/docs/en/mcp#use-skills-from-mcp-servers) it does since 2.1.331, not with `claude -p`, and on Team and Enterprise plans off by default until January 21, 2027. [Microsoft says](https://techcommunity.microsoft.com/blog/azuredevcommunityblog/skills-over-mcp-are-now-available-in-vs-code/4574580) that VS Code does since 1.147, with the setting `chat.agentHost.mcpSkills.enabled`. ChatGPT: we don't know yet |

The folder also works without a server. It is the open [Agent Skills](https://agentskills.io) format.

**The dough travels in the answers.** Each tool answers with a short text that holds every step so far, and the next call hands it back. The server checks every step in it. So there is nothing to remember, no store and no secret. Anybody can write a dough by hand: it is only bread. For something that matters, keep the state on the server.

## When to write a skill

- **A line in the description of a tool is enough** for one fact that every call needs: "Prices are in cents".
- **Write a skill** for an order of steps, for a choice that depends on the case, or for facts that take a page. A long description costs every chat, and a skill only costs the chats that open it.
- **Say in the description** what the skill is for and when to read it. The model decides by that line.
- **Measure it.** A skill that nobody opens, or that changes nothing, is not worth its lines.

## Keep it safe

A skill steers a model. Treat it like code:

- **Review every change** to `skills/`, as you review a pull request.
- **Never build a skill from what a user typed**, or from a page somebody else can edit. No tool here takes the text of a recipe.
- **No secrets.** Everybody who can call the server can read every file in `skills/`. Only pages that end in `.md` go out through `open_recipe`, but `skill://` serves the whole folder.
- **A digest shows a change, and not trust.** `skills/list` has a SHA-256 of every file, so an app sees when a recipe changed and can ask the person again. Whoever runs the server writes both.

| What somebody tries | What happens |
| --- | --- |
| `../../package.json`, also encoded, as an address and through the tool | Refused. The tool looks a page up in a list that is read once, when the server starts |
| A recipe that isn't there | Refused, with the names of those that are |
| A made-up dough, HTML, a million characters | Refused, and nothing is drawn |
| A field that the tool does not have, such as `text` | Refused, not ignored |
| A recipe that was changed on its way | Its digest is another one |

`tests/attacks.spec.ts` tries all of this.

## Measure your own

```bash
# .env.local has the key of one provider: ANTHROPIC_API_KEY, OPENAI_API_KEY, GOOGLE_GENERATIVE_AI_API_KEY or OPENROUTER_API_KEY
npm run measure                       # the question of the page, 5 chats without the skills and 5 with them
npm run measure -- --ask "Bake a rye bread for me, please." --chats 3
npm run measure -- --save             # puts your chats on the page instead of ours
```

It runs the code of the chat on this page, and prints every step and how many different ways the model took. Without the skills, the model gets neither `open_recipe` nor the server's instructions. The chats cost money on your key: at most 40 for each command.

The page shows `bakery/measured.json`. It holds 33 chats in Claude Code, from December 30, 2026. In 30 of them we asked for a batch of croissants:

| Model | Without the recipe | With the recipe |
| --- | --- | --- |
| Claude Haiku 5.5 | 10 of 10 dark, all lost butter, 8 different ways, 0.4 cents a chat | 10 of 10 golden, 2 different ways, 0.9 cents a chat |
| Claude Sonnet 5.6 | 5 of 5 dark, 4 lost butter, 5 different ways, 8.6 cents a chat | 5 of 5 golden, all the same way, 13.3 cents a chat |

A chat with the recipe costs more, because the model reads more and folds one step at a time.

## Run it

You need Node.js 24 or later.

```bash
npm install
npm run dev
```

Open http://localhost:3000. For a production server on your own computer, use `npm run build && npm start`.

```bash
npm test             # the kitchen, the recipes, the answers of the server, the attacks
npx playwright install chromium
npm run build && npm run test:e2e   # the page and the bread in the chat, on a desktop and a phone size
```

ChatGPT and Claude can't reach your computer: deploy first, or use a tunnel.

## On Cloudflare

The page and the MCP server are one Worker, with no database and no other binding. The page is written as for Next.js, and [vinext](https://vinext.dev) builds it for Workers. A Worker has no files to read, so the build puts the folder `skills/` in.

```bash
npm run build && npm run deploy
```

The first time, Wrangler asks you to sign in. The name of the Worker is in `wrangler.jsonc`.

Plan on [Workers Paid](https://developers.cloudflare.com/workers/platform/pricing/), which is $5 a month. A fresh copy of the Worker builds the MCP server on its first request, and that takes more than the 10 ms of processor time that the free plan allows.

## Put your own skills in

1. **Change one.** In `skills/bake-croissants/SKILL.md`, change step 5 to `180, for 20 minutes`. Start the server again, or push it. The next chat bakes darker croissants.
2. **Add one.** Copy `guide/skills/bake-white-bread` to `skills/`. The name of the folder is the name of the skill. Nothing else has to change: `mcp/recipes.ts` finds it.
3. **Replace the kitchen.** Your tools go into `mcp/tools/` and into `tools` in `mcp/server.ts`. Keep `open_recipe`, and change its words to yours.

The build reads the recipes, so build again after a change. While you develop, start `npm run dev` again.

## What we tested

On December 31, 2026, with the Worker that `npm run build` makes, in `wrangler dev` and in Chrome: the page, the bread in this page's own chat, and the attacks above. The chats in the tables above ran with the Next.js version of this server, which has the same tools and recipes. We have not tried this version in ChatGPT, Claude or VS Code.

The bread travels as a small HTML page of about 43 KB in the `_meta` of each answer of `bake`. The model does not read it. An app that shows MCP Apps widgets but leaves out `_meta` shows the numbers instead of the drawing. If you need such an app, use a React file as in the [widgets template](https://github.com/agentfront/frontmcp-templates/tree/main/widgets): the app loads that page once.

## Before real use

- **The server is open to anyone**, and so are its skills. Add [sign-in](https://frontmcp.dev/learn/authenticating-clients) when they are not for everybody.
- **A skill is advice, and not a rule.** A model can skip a step. What must never happen belongs in the tool.
- **Test with the models your people use.** A small model may need the tool, and shorter steps.

## Make the page yours

The colors and sizes are at the top of `app/globals.css`, and the colors of the drawings are in `art/styles.ts` and `art/bakery-styles.ts`. The drawings are SVG made by the small functions in `art/`.

To remove the bakery scene, delete `components/story/` and its two lines in `app/page.tsx`.

## The chat

A visitor can chat on their own key. The browser calls OpenAI, Anthropic, Google or OpenRouter directly, so the key never reaches your app. A browser test checks that. The assistant gets the server's instructions and tools as in any AI app, and no hint about the recipes.

## Where things are

| Path | What it holds |
| --- | --- |
| `skills/` | The recipes, one folder each |
| `mcp/server.ts` | The MCP server |
| `mcp/recipes.ts` | Finds the recipes and reads their pages |
| `mcp/tools/`, `mcp/bakery-tool.ts` | The tools, one file each, and what they share |
| `mcp/bread-page.ts` | The bread as a page in the chat |
| `bakery/kitchen.ts` | What the steps do to the bread |
| `bakery/dough.ts` | The dough as a text, and the check of it |
| `bakery/measured.json` | What real models baked |
| `measure/` | `npm run measure` |
| `lib/tricks.ts` | The five tricks |
| `lib/skills.ts` | `skills/list`, `skill://` and digests, as an app would use them |
| `lib/widget-host.ts`, `components/widget-frame.tsx` | How this page shows the bread, as an AI app does |
| `app/mcp/` | The route of the MCP server |
| `app/page.tsx`, `components/` | The page |
| `guide/` | The recipe that the page teaches |
| `art/` | The drawings |
| `lib/` | The page's connection to the server, and the browser-only path for a visitor's key |
| `tests/` | Tests for the kitchen, the server and the attacks, and in `tests/e2e/` for the page |

## License

MIT
