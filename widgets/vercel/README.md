# MCP Widgets

A TypeScript MCP server whose answer is a page in the chat. The example is a small theater: you ask which seats are free, the chat shows a seat map, and you pick your seats on it. The server decides who gets them, and the model knows what you picked. It runs in a Next.js app, and is built with [FrontMCP](https://frontmcp.dev).

![A small theater cut open, drawn from above, and beside it the seat map from the chat with two seats picked](./app/opengraph-image.png)

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?project-name=frontmcp-widgets&repository-name=frontmcp-widgets&repository-url=https%3A%2F%2Fgithub.com%2Fagentfront%2Ffrontmcp-templates%2Ftree%2Fmain%2Fwidgets%2Fvercel&stores=%5B%7B%22type%22%3A%22integration%22%2C%22protocol%22%3A%22storage%22%2C%22integrationSlug%22%3A%22upstash%22%2C%22productSlug%22%3A%22upstash-kv%22%7D%5D)

The button adds an Upstash Redis store, which remembers the held seats. When the deployment is ready, open the page, and add the address it shows to your AI app. The page has the steps for ChatGPT, Claude, Claude Code, Grok Build (Cursor) and VS Code.

> **It starts as a demo.** The shows are made up, and there is no sign-in: anybody who knows the address may hold seats for a few minutes. Read [Before real use](#before-real-use) before you sell anything.

## What is in it

- **Two tools for the model.** `find_shows` answers in words. `show_seats` answers with a page.
- **Two tools for the page.** `hold_seats` and `release_seats` are what its buttons call. A model does not get them.
- **A seat map in React**, one file and its styles. It works with a mouse, a finger, the keyboard and a screen reader, in light and dark, from 320 pixels to the whole screen.
- **A page that shows it.** The theater, the seat map and "What the model knows" change together. Every step is a real request.
- **Seven ways to cheat**, as buttons: a price of your own, a sold seat, 500 seats, HTML, a stranger's hold, two people on one seat, and a call without a page. Each sends a real request, and shows the real answer.
- **A chat** that shows the widget, and takes what you picked along with your next question. It runs on the visitor's own key or on yours.

## How it works

1. The model calls `show_seats`. The server looks up which seats are free.
2. The answer has two sides. The model reads `summary`, a few sentences. The app shows the widget, and gives it the same answer.
3. The person picks seats. The widget tells the model with `useUpdateModelContext`. The app gives this to the model with the next message, and nothing shows up in the chat.
4. The person presses Hold. The widget calls `hold_seats` with `useCallTool`, and the server decides.

**A widget is one block more in a tool:**

```ts
ui: { template: { file: join(process.cwd(), 'mcp/widgets/seat-map.widget.tsx') } },
```

The server builds the page once, when it starts. It has everything in it, React too, about 280 KB. Each answer only carries the data.

**One line keeps a tool from the model:**

```ts
_meta: { ui: { visibility: ['app'] } },
```

An app that shows widgets gets the tool in its list, with this mark, and must not give it to its model. An app without widgets doesn't get it at all. This is a rule for apps, and not a lock: anybody can write a client that says it shows widgets. So `hold_seats` has to be safe whoever calls it.

**The page only asks.** `theater/box-office.ts` decides:

| What a page sends | What happens |
| --- | --- |
| A price, or any other field that the tool does not have | Refused. The price comes from the server |
| A seat that is sold or held | Nothing is held, and the answer has the newest map |
| A seat or a show that does not exist, HTML, a number | Refused |
| No seat, or more than 6 | Refused |
| The code of somebody else's hold, guessed | Refused. A code has 8 random characters |
| Two requests for one seat at the same moment | The store looks and holds in one step. One gets it |

**An app without widgets** gets the same tool, and an answer that is good without a picture:

> The Tempest, Friday, 7:30 pm: 29 of 80 seats are free, 4 front (€42), 13 middle (€34), 12 back (€24). Best for 2 together: D6 and D7 at the aisle; E2 and E3; E8 and E9.

It can't hold seats, and the answer says so.

## What is kept, and where

| What | Where | How long |
| --- | --- | --- |
| Held seats | Upstash Redis. On your own computer, in memory | 5 minutes |
| Shows and sold seats | `theater/shows.ts` | Until you change the file |
| Counts of the shared chat | The same store, by a hash of the network address | 30 days |
| What you picked but did not hold | Only in the widget. The app and its model hear about it | Until the chat is closed |

Every visitor of the page gets a hall of their own, so nobody takes a seat from them. All AI apps that call `/mcp` share one hall.

Without a store, a deployment shows the seats and holds none, and the page says what to do.

## Run it

You need Node.js 24 or later.

```bash
npm install
npm run dev
```

Open http://localhost:3000. The page shows the address of your MCP server, and keeps everything in memory.

```bash
npm test             # the rules, the attacks, the answers of the server
npx playwright install chromium
npm run build && npm run test:e2e   # the page and the widget, on a desktop and a phone size, and without a store
```

To test Redis, and two servers on one store, set `TEST_REDIS_URL` for both to an empty Redis, such as `redis://localhost:6379`.

`npm run build && npm start` is a production server, so it wants a store. On your own computer, use `MEMORY_STORE=on npm start`. ChatGPT and Claude can't reach your computer: deploy first, or use a tunnel.

| Setting | Needed | What it does |
| --- | --- | --- |
| `KV_REST_API_URL` and `KV_REST_API_TOKEN` | In production | The Upstash Redis store. Vercel sets both when you add one. `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` work too |
| `MEMORY_STORE` | No | `on` keeps the held seats in memory in production. Only for a single process |
| `SHARED_CHAT` | No | `on` lets visitors chat on your credit |
| `CHAT_MODEL` | No | The AI Gateway model of the shared chat. It is `openai/gpt-6-luna` unless you set it |

## Change the widget

- **The look.** The colors are at the top of `mcp/widgets/seat-map.styles.ts`. While `npm run dev` runs, save and reload.
- **The rules.** How many seats and how long is in `RULES`, in `theater/box-office.ts`. The widget reads the number of seats from the answer.
- **A widget of your own.** Copy `guide/show-poster.ts` to `mcp/tools/` and `guide/poster.widget.tsx` to `mcp/widgets/`, and add the class to `tools` in `mcp/server.ts`.

Three things to know:

- A widget runs in a locked frame. It can't read cookies, the page around it or your settings. All it has is the answer of the tool and what it asks the app.
- Never put a secret in an answer or in a widget file. Both go to the person's browser, and the answer goes to the model too.
- A widget that needs another package is built on the server when it starts. Add the package to `WIDGET_PACKAGES` in `next.config.ts`, or the deployment is missing it and the page stays empty.

## What we tested

The page of this template is an app for widgets. It uses the official package `@modelcontextprotocol/ext-apps`, which checks the messages of the widget. We tested the widget there, in Chrome, and in ChatGPT on the web on December 30, 2026: the map opened, and the model knew the picked seats. That server had no store, so we did not hold seats in ChatGPT. We have not tested it in Claude or another AI app yet. They may show it a little differently, and an app that does not take news from a widget leaves its model without what you picked.

## Before real use

- **Add sign-in.** Without it, one person can hold seat after seat, 6 at a time, until the hall is full for 5 minutes. With it, you can count the holds of each person. [How clients sign in](https://frontmcp.dev/learn/authenticating-clients)
- **Replace the sample data.** `theater/shows.ts` is made up. Ask your own database there. When you sell a seat, do it in the same place that holds it.
- **Nothing is sold here.** A hold is not a ticket, and there is no payment.
- **A model reads what a widget says.** Send it facts, and no text that a stranger wrote.

## Make the page yours

The colors and sizes are at the top of `app/globals.css`, and the colors of the drawings are in `art/styles.ts` and `art/theater-styles.ts`. The drawings are SVG made by the small functions in `art/`.

To remove the theater scene, delete `components/story/` and its two lines in `app/page.tsx`. `components/compare/` uses `freeSeats` from there, so move that function first.

## The chat

A visitor can always chat on their own key. The browser calls OpenAI, Anthropic, Google or OpenRouter directly, so the key never reaches your app. A browser test checks that.

To let visitors chat without a key, on your AI Gateway credit:

1. Set a [monthly budget](https://vercel.com/docs/ai-gateway/observability-and-spend/budgets) for the project in AI Gateway. It is the most the chat can cost you.
2. Set `SHARED_CHAT` to `on`, and deploy again. The chat counts messages in the same store.

| Limit | Each visitor | All visitors |
| --- | --- | --- |
| A minute | 4 messages | 30 messages |
| An hour | 20 | 120 |
| A day | 40 | 300 |
| 30 days | 200 | Your budget |

Change them in `lib/chat-limits.ts`. A visitor is counted by a hash of their network address, which the store drops after 30 days. On Vercel, BotID also turns away automated requests.

## Where things are

| Path | What it holds |
| --- | --- |
| `mcp/server.ts` | The MCP server |
| `mcp/tools/`, `mcp/theater-tool.ts` | The tools, one file each, and what they share |
| `mcp/widgets/` | The seat map and its styles |
| `theater/box-office.ts` | The one place that decides who gets a seat |
| `theater/shows.ts`, `theater/seats.ts` | The sample data and the hall |
| `theater/seat-map.ts` | What the tools answer, for the model and the widget |
| `theater/open-store.ts`, `redis-store.ts`, `memory-store.ts` | Where held seats are kept |
| `lib/widget-host.ts`, `components/widget-frame.tsx` | How this page shows a widget, as an AI app does |
| `lib/tricks.ts` | The seven ways to cheat |
| `app/mcp/` | The route of the MCP server |
| `app/api/chat/` | The shared chat |
| `app/page.tsx`, `components/` | The page |
| `guide/` | The widget that the page teaches |
| `art/` | The drawings |
| `lib/` | The page's connection to the server, the chat limits, and the browser-only path for a visitor's key |
| `tests/` | Tests for the rules and the attacks, and in `tests/e2e/` for the page and the widget |

## License

MIT
