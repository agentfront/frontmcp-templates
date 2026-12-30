# MCP Long Tasks

A TypeScript MCP server for work that takes longer than a chat waits. The tool answers at once, the work goes on, and the answer is there when you come back. The example is a small observatory: it takes a picture of a galaxy from 12 exposures, and the picture gets clearer with each one. It runs in a Next.js app, and is built with [FrontMCP](https://frontmcp.dev) and [Vercel Workflow](https://vercel.com/docs/workflows).

![An observatory at night, drawn from above, and beside it a picture of a galaxy after 7 of 12 exposures](./app/opengraph-image.png)

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?project-name=frontmcp-long-tasks&repository-name=frontmcp-long-tasks&repository-url=https%3A%2F%2Fgithub.com%2Fagentfront%2Ffrontmcp-templates%2Ftree%2Fmain%2Flong-tasks%2Fvercel)

There is nothing to fill in: no secret, no store. When the deployment is ready, open the page, and add the address it shows to your AI app. The page has the steps for ChatGPT, Claude, Claude Code, Grok Build (Cursor) and VS Code.

> **What is made up, and what is not.** The telescope, its clouds and the pause between two exposures are made up. The rest is real: every exposure is computed, the noise falls as it does for a real camera, and the log, the failed step and its second attempt come from the engine.

## What is in it

- **One workflow**, `workflows/take-picture.ts`. It takes 12 exposures, waits between them, and asks a person when clouds come.
- **Four tools for the model.** `take_picture` starts the work. `get_picture` says how far it is and shows it. `answer_question` and `cancel_picture` do what they say.
- **One tool for the page.** `watch_picture` is what the page in the chat calls every 2 seconds. A model does not get it.
- **A page in the chat**, a widget. The picture gets clearer in it by itself, and it has the buttons for the question and for Cancel. It works with the keyboard and a screen reader, in light and dark, from 320 pixels to the whole screen.
- **A page that shows it.** Close the chat, reload, or open a second tab: the picture goes on. One button makes a step fail.
- **A chat** with the same tools. It runs on the visitor's own key or on yours.

## How it works

1. The model calls `take_picture`. The tool hands the work to the engine, and answers with an id in less than a second.
2. The engine runs one step after the other. What a step returns is written down. After a mistake, a crash or on a new server, the work goes on behind the last step that was done.
3. After 7 exposures clouds come. The workflow opens a question and sleeps. `answer_question` wakes it. When nobody answers for 10 minutes, the picture is done with what is there.
4. The person asks for the picture. `get_picture` reads the engine's log, and the page in the chat goes on asking by itself.

The whole plan is one function:

```ts
for (let number = 1; number <= EXPOSURES; number++) {
  if (number === RULES.cloudsAfter + 1 && (await askAboutClouds(order.questionToken)) === 'stop') break;
  if (number > 1) await sleep(order.secondsBetween * 1000);
  stack = await takeExposure(order, number, stack);
}
```

**Why not inside the tool, or in a FrontMCP job?** A tool that works while the chat waits is cut off: Claude waits [240 seconds](https://claude.com/docs/connectors/building) for a tool, and a function on Vercel may run [300 seconds on Hobby and 800 on Pro](https://vercel.com/docs/functions/configuring-functions/duration), or 1,800 in a beta. FrontMCP's own tasks and jobs run in the process of the server. That is right for a server that stays up. On Vercel they last no longer than one function may run, and nothing starts them again after a crash. A workflow has [no limit for a run](https://vercel.com/docs/workflows/pricing#workflow-run-limits), and each step gets the time of a function.

**No source says that a model asks again by itself.** So the answer of `take_picture` tells the person to ask later. The page in the chat is what moves by itself.

## The id is the key

There is no sign-in. `take_picture` makes a random id of 128 bits, and that id is all one needs to see, answer or cancel the picture.

- No tool lists ids, and a wrong one gets the same answer as an old one.
- The engine only gets a hash of the id, so nobody finds a key in the Vercel dashboard. The engine's own names for a run never leave the server.
- The id is part of the chat. Who can read the chat can use it.
- For people with accounts, use the [sign-in template](https://github.com/agentfront/frontmcp-templates/tree/main/sign-in) and keep the person's id with the run.

| What somebody tries | What happens |
| --- | --- |
| A guessed id, a part of one, or the engine's own names | Refused, always with the same words |
| An answer that is early, late or made up | Refused. Nothing changes |
| "Wait" and "stop" at the same moment | The first one counts. The other person hears which one it was |
| More exposures, no pause, any other input | Refused. A tool takes only what it declares |
| 40 pictures at once | 10 start, 30 are refused |

`tests/attacks.spec.ts` tries all of this.

## Limits

| Limit | How it is counted |
| --- | --- |
| 10 pictures at work at the same time | The engine lists the runs of all instances. Two starts at the same moment on two instances can both get in |
| 60 pictures an hour, `PICTURES_AN_HOUR` | The same |
| 20 pictures an hour from one network address | In the memory of each instance |

The address comes from the `X-Forwarded-For` header, which Vercel sets itself. If you run this somewhere else without a proxy that sets the header, a caller can write any address in it, and only the first two limits hold.

## What it costs

We measured one picture on our own computer: 54 events and 2.3 MB, mostly the 12 pictures that the steps return. Vercel also counts the start of each step, so expect about 66 events. With [the prices of December 2026](https://vercel.com/docs/workflows/pricing):

- **Hobby** includes 50,000 events and 1 GB a month. That is about 400 pictures.
- **Pro** comes to about $2.75 for 1,000 pictures, plus the functions and queues they use. At the limit of 60 an hour, day and night, a month is about $120.
- **While the telescope waits**, no function runs, and you pay for none.
- **The page in the chat** asks every 2 seconds, about 60 times for a picture. Reading is not in the price of a workflow. But every question is a [function call](https://vercel.com/docs/functions/usage-and-pricing), and counts towards the 50,000 requests a minute of the Hobby plan. The page asks less often when the server fails, and not at all when nobody looks at it.

This is an estimate. We have not seen a bill for it.

## What is kept, and where

| What | Where | How long |
| --- | --- | --- |
| The picture and its log | Vercel Workflow. On your own computer, a file in `.next`, which a new build deletes | [After the end](https://vercel.com/docs/workflows/retention): 1 day on Hobby, 7 on Pro. The id works for a day after the start |
| The id | In the chat, and in the browser that started a picture on the page | Until the chat or the browser's data is deleted |
| Counts of the shared chat | Upstash Redis, only if you switch it on | 30 days |

A new deployment does not disturb work that is under way. Vercel [finishes a run on the version it began with](https://workflow-sdk.dev/docs/foundations/versioning).

## Run it

You need Node.js 24 or later, and no Vercel account.

```bash
npm install
npm run dev
```

Open http://localhost:3000. For a production server on your own computer, use `npm run build && npm start`.

Try this: take a picture, stop the server with `kill -9`, and start it again. The picture goes on where it was. On your own computer, `instrumentation.ts` does that. On Vercel, the engine does.

```bash
npx workflow web     # every run, step and wait, in your browser
npm test             # the work, the limits, the attacks
npx playwright install chromium
npm run build && npm run test:e2e   # the page and the widget on two sizes, and a server that is killed
```

ChatGPT and Claude can't reach your computer: deploy first, or use a tunnel.

| Setting | Needed | What it does |
| --- | --- | --- |
| `PICTURES_AN_HOUR` | No | The limit of all visitors together, from 0 to 100. It is 60 unless you set it |
| `SHARED_CHAT` | No | `on` lets visitors chat on your credit. It needs an Upstash Redis store |
| `CHAT_MODEL` | No | The AI Gateway model of the shared chat. It is `openai/gpt-6-luna` unless you set it |

## Put your own work in

- **Your steps.** Replace `takeExposure` in `workflows/take-picture.ts`. A step can call an API, a database or a model, and take minutes.
- **A step can run twice**, because it may fail right before its end. Write it so that the second time does no harm.
- **Your question.** `askAboutClouds` is the pattern: `createHook` waits for a person, and `sleep` ends the wait.
- **A long task from the start.** Copy `guide/workflows/write-report.ts` to `workflows/` and `guide/mcp/tools/reports.ts` to `mcp/tools/`, and add both tools in `mcp/server.ts`.

What a step returns is stored, and so is what it gets. Pass an address of a large file, and not the file.

## What we tested

On December 30, 2026, in Chrome and on Node.js 24, without a Vercel account: the page, the widget in this page's own chat, a server that was killed in the middle, and the attacks above. We have not deployed it to Vercel yet, and we have not tried this widget in ChatGPT, Claude or another AI app. A chat that shows no widgets gets the same answers in words, and the finished picture as an image.

## Before real use

- **Anybody can start pictures**, and the limits count for everybody together. One stranger can use up the hour for all others. Add [sign-in](https://frontmcp.dev/learn/authenticating-clients) and count for each person, or let the [Vercel Firewall](https://vercel.com/docs/vercel-firewall/vercel-waf/rate-limiting) limit requests to `/mcp`.
- **Replace the made-up work.** There is no telescope behind this.
- **A model reads what your steps return.** Don't pass on text that a stranger wrote without saying so.

## Make the page yours

The colors and sizes are at the top of `app/globals.css`, and the colors of the drawings are in `art/styles.ts` and `art/observatory-styles.ts`. The drawings are SVG made by the small functions in `art/`.

To remove the night scene, delete `components/story/` and its two lines in `app/page.tsx`.

## The chat

A visitor can always chat on their own key. The browser calls OpenAI, Anthropic, Google or OpenRouter directly, so the key never reaches your app. A browser test checks that.

To let visitors chat without a key, on your AI Gateway credit:

1. Set a [monthly budget](https://vercel.com/docs/ai-gateway/observability-and-spend/budgets) for the project in AI Gateway. It is the most the chat can cost you.
2. Add an Upstash Redis store to the project. The chat counts messages there.
3. Set `SHARED_CHAT` to `on`, and deploy again.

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
| `workflows/take-picture.ts` | The work: its steps, its waits and its question |
| `mcp/server.ts` | The MCP server |
| `mcp/tools/`, `mcp/observatory-tool.ts` | The tools, one file each, and what they share |
| `mcp/widgets/` | The page in the chat and its styles |
| `observatory/pictures.ts` | Starts, finds, answers and cancels. The only place that talks to the engine |
| `observatory/log.ts` | Reads the engine's log |
| `observatory/limits.ts` | How many pictures may start |
| `observatory/exposure.ts`, `sky.ts`, `develop.ts` | The computing: light, noise, stack and PNG |
| `instrumentation.ts` | Goes on with open work after a restart on your own computer |
| `lib/widget-host.ts`, `components/widget-frame.tsx` | How this page shows a widget, as an AI app does |
| `app/mcp/` | The route of the MCP server |
| `app/api/chat/` | The shared chat |
| `app/page.tsx`, `components/` | The page |
| `guide/` | The long task that the page teaches |
| `art/` | The drawings |
| `lib/` | The page's connection to the server, the chat limits, and the browser-only path for a visitor's key |
| `tests/` | Tests for the work and the attacks, and in `tests/e2e/` for the page and the widget |

## License

MIT
