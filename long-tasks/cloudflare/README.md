# MCP Long Tasks

![An observatory at night, drawn from above, and beside it a picture of a galaxy after 7 of 12 exposures](./public/opengraph-image.png)

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/agentfront/frontmcp-templates/tree/main/long-tasks/cloudflare)

<!-- dash-content-start -->

A TypeScript MCP server for work that takes longer than a chat waits. The tool answers at once, the work goes on, and the answer is there when you come back. The example is a small observatory: it takes a picture of a galaxy from 12 exposures, and the picture gets clearer with each one. It runs on Cloudflare Workers, and is built with [FrontMCP](https://frontmcp.dev) and [Cloudflare Workflows](https://developers.cloudflare.com/workflows/).

There is nothing to fill in, but [plan on Workers Paid](#on-cloudflare). The deployment brings its own engine and stores. When the deployment is ready, open the page, and add the address it shows to your AI app. The page has the steps for ChatGPT, Claude, Claude Code, Grok Build (Cursor) and VS Code.

> **What is made up, and what is not.** The telescope, its clouds and the pause between two exposures are made up. The rest is real: every exposure is computed, the noise falls as it does for a real camera, and the failed step really runs a second time. The steps write the log as they go.

## What is in it

- **One workflow**, `workflows/take-picture.ts`. It takes 12 exposures, waits between them, and asks a person when clouds come.
- **Four tools for the model.** `take_picture` starts the work. `get_picture` says how far it is and shows it. `answer_question` and `cancel_picture` do what they say.
- **One tool for the page.** `watch_picture` is what the page in the chat calls every 2 seconds. A model does not get it.
- **A page in the chat**, a widget. The picture gets clearer in it by itself, and it has the buttons for the question and for Cancel. It works with the keyboard and a screen reader, in light and dark, from 320 pixels to the whole screen.
- **A page that shows it.** Close the chat, reload, or open a second tab: the picture goes on. One button makes a step fail.
- **A chat** with the same tools. It runs on the visitor's own key.

<!-- dash-content-end -->

## How it works

1. The model calls `take_picture`. The tool hands the work to the engine, and answers with an id in less than a second.
2. The engine runs one step after the other. What a step returns is written down. After a mistake, a crash or on a new server, the work goes on behind the last step that was done.
3. After 7 exposures clouds come. The workflow asks a question and waits. `answer_question` wakes it. When nobody answers for 10 minutes, the picture is done with what is there.
4. The person asks for the picture. `get_picture` reads what the steps wrote down, and the page in the chat goes on asking by itself.

The whole plan is one function:

```ts
for (let number = 1; number <= EXPOSURES; number++) {
  if (number === RULES.cloudsAfter + 1 && (await askAboutClouds(key, step)) === 'stop') break;
  if (number > 1) await step.sleep(`wait for exposure ${number}`, order.secondsBetween * 1000);
  const stackSoFar = stack;
  stack = await step.do(`exposure ${number}`, AGAIN, ({ attempt }) => takeExposure(order, key, number, attempt, stackSoFar));
}
```

**Why not inside the tool, or in a FrontMCP job?** A tool that works while the chat waits is cut off: Claude waits [240 seconds](https://claude.com/docs/connectors/building) for a tool. When the caller is gone, a Worker has [30 seconds](https://developers.cloudflare.com/workers/platform/limits/) to finish. FrontMCP's own tasks and jobs run in the process of the server. That is right for a server that stays up. A Worker does not: nothing starts them again when it is gone. A workflow can pause for [up to 5 years](https://developers.cloudflare.com/workflows/reference/limits/), and a step has no limit of time.

**No source says that a model asks again by itself.** So the answer of `take_picture` tells the person to ask later. The page in the chat is what moves by itself.

## The id is the key

There is no sign-in. `take_picture` makes a random id of 128 bits, and that id is all one needs to see, answer or cancel the picture.

- No tool lists ids, and a wrong one gets the same answer as an old one.
- The engine only gets a hash of the id, so nobody finds a key in the Cloudflare dashboard. The name of a run never leaves the server.
- The id is part of the chat. Who can read the chat can use it.
- For people with accounts, use the [sign-in template](https://github.com/agentfront/frontmcp-templates/tree/main/sign-in) and keep the person's id with the run.

| What somebody tries | What happens |
| --- | --- |
| A guessed id, a part of one, or the name of a run | Refused, always with the same words |
| An answer that is early, late or made up | Refused. Nothing changes |
| "Wait" and "stop" at the same moment | The first one counts. The other person hears which one it was |
| More exposures, no pause, any other input | Refused. A tool takes only what it declares |
| 40 pictures at once | 10 start, 30 are refused |

`tests/attacks.spec.ts` tries all of this.

## Limits

| Limit | How it is counted |
| --- | --- |
| 10 pictures at work at the same time | One Durable Object counts for all copies of the Worker, in one step. Two starts at the same moment never get the same place |
| 60 pictures an hour, `PICTURES_AN_HOUR` | The same |
| 20 pictures an hour from one network address | In the memory of each running copy of the Worker |

The address comes from the `CF-Connecting-IP` header. Cloudflare writes it, and refuses a request that brings one.

## What it costs

One picture is 27 steps, if every wait is counted as one: 12 exposures, 11 pauses, 3 for the question and 1 for the end. The steps return 12 stacks, 0.6 MB together, which the engine keeps for a day. With [the prices of December 2026](https://developers.cloudflare.com/workflows/reference/pricing/):

- **Workers Free** has 3,000 steps a day. That is about 110 pictures. But plan on Workers Paid, because [the free plan allows 10 ms of computing](#on-cloudflare) for a request.
- **Workers Paid** is $5 a month, with 500,000 steps. That is about 18,500 pictures. 1,000 more are about $0.22. At the limit of 60 an hour, day and night, the steps of a month are about $6 more.
- **While the telescope waits**, no Worker runs, and you pay for no computing.
- **The page in the chat** asks every 2 seconds, about 60 times for a picture. Every question is a request to the Worker and one to a Durable Object. The page asks less often when the server fails, and not at all when nobody looks at it.

This is an estimate. We have not seen a bill for it.

## What is kept, and where

| What | Where | How long |
| --- | --- | --- |
| The picture and its log | A Durable Object for each picture, in `observatory/picture-store.ts` | A day after the start. Then the object deletes everything it has |
| What the steps returned | Cloudflare Workflows | A day after the end |
| When pictures started, by a hash of the id | One Durable Object, in `observatory/start-counter.ts` | An hour |
| The id | In the chat, and in the browser that started a picture on the page | Until the chat or the browser's data is deleted |

On your own computer, all of it is in `.wrangler/`.

Cloudflare does not say on which version of your code a waiting picture goes on after a deployment. The engine finds a step again by its name. So let open pictures end before you change the names or the order of the steps.

## Run it

You need Node.js 24 or later, and no Cloudflare account.

```bash
npm install
npm run dev
```

Open http://localhost:3000. `npm run build && npm start` runs the finished Worker on your own computer.

Try this: take a picture, wait for the clouds, stop the server with `kill -9`, and start it again. The picture still asks, and your answer brings the work back. Stop it between two exposures, and the picture stays as it is: the engine of `wrangler dev` does not wake up by itself after a restart. The engine of Cloudflare does.

```bash
npm test             # the work, the limits, the attacks, on the engine and the stores in the runtime of Workers
npx playwright install chromium
npm run build && npm run test:e2e   # the page and the widget on two sizes, and a server that is killed
```

ChatGPT and Claude can't reach your computer: deploy first, or use a tunnel.

## On Cloudflare

The page and the MCP server are one Worker. It has three bindings. `TAKE_PICTURE` is the workflow. `PICTURES` has a Durable Object for every picture, and `STARTS` has one that counts. In a deployment, `npx wrangler workflows instances list frontmcp-long-tasks` shows every run. The page is written as for Next.js, and [vinext](https://vinext.dev) builds it for Workers.

```bash
npm run build && npm run deploy
```

The first time, Wrangler asks you to sign in. The name of the Worker is in `wrangler.jsonc`.

Plan on [Workers Paid](https://developers.cloudflare.com/workers/platform/pricing/), which is $5 a month. A fresh copy of the Worker builds the MCP server on its first request, and that takes more than the 10 ms of processor time that the free plan allows.

| Setting | Needed | What it does |
| --- | --- | --- |
| `PICTURES_AN_HOUR` | No | The limit of all visitors together, from 0 to 100, in `vars` in `wrangler.jsonc`. It is 60 unless you set it |

## Put your own work in

- **Your steps.** Replace `takeExposure` in `workflows/take-picture.ts`. A step can call an API, a database or a model, and take minutes.
- **A step can run twice**, because it may fail right before its end. Write it so that the second time does no harm.
- **Your question.** `askAboutClouds` is the pattern: `step.waitForEvent` waits for a person, and its `timeout` ends the wait.
- **A long task from the start.** Copy `guide/workflows/write-report.ts` to `workflows/` and `guide/mcp/tools/reports.ts` to `mcp/tools/`, and add both tools in `mcp/server.ts`. The workflow also needs a line in `worker.ts` and a binding in `wrangler.jsonc`. The page shows both.

What a step returns is stored, and may have 1 MiB. Return the address of a large file, and not the file.

## What we tested

On December 31, 2026, in Chrome, with the Worker that `npm run build` makes, in `wrangler dev`: the page, the widget in this page's own chat, a server that was killed while the picture asked, and the attacks above. We have not deployed it to Cloudflare yet, and we have not tried this widget in ChatGPT, Claude or another AI app. A chat that shows no widgets gets the same answers in words, and the finished picture as an image.

## Before real use

- **Anybody can start pictures**, and the limits count for everybody together. One stranger can use up the hour for all others. Add [sign-in](https://frontmcp.dev/learn/authenticating-clients) and count for each person, or let the [Cloudflare WAF](https://developers.cloudflare.com/waf/rate-limiting-rules/) limit requests to `/mcp`.
- **Replace the made-up work.** There is no telescope behind this.
- **A model reads what your steps return.** Don't pass on text that a stranger wrote without saying so.

## Make the page yours

The colors and sizes are at the top of `app/globals.css`, and the colors of the drawings are in `art/styles.ts` and `art/observatory-styles.ts`. The drawings are SVG made by the small functions in `art/`.

To remove the night scene, delete `components/story/` and its two lines in `app/page.tsx`.

## The chat

A visitor can chat on their own key. The browser calls OpenAI, Anthropic, Google or OpenRouter directly, so the key never reaches your app. A browser test checks that.

## Where things are

| Path | What it holds |
| --- | --- |
| `workflows/take-picture.ts` | The work: its steps, its waits and its question |
| `mcp/server.ts` | The MCP server |
| `mcp/tools/`, `mcp/observatory-tool.ts` | The tools, one file each, and what they share |
| `mcp/widgets/` | The page in the chat and its styles |
| `observatory/pictures.ts` | Starts, finds, answers and cancels. The only place that talks to the engine |
| `observatory/picture-store.ts` | What people see of a picture, in a Durable Object. It decides which answer counts |
| `observatory/start-counter.ts` | Counts the pictures, in a Durable Object |
| `observatory/log.ts` | The entries of the log |
| `observatory/limits.ts` | How many pictures may start |
| `observatory/exposure.ts`, `sky.ts`, `develop.ts` | The computing: light, noise, stack and PNG |
| `worker.ts`, `wrangler.jsonc` | The Worker and its bindings |
| `compiled-widgets.ts` | Builds the widget |
| `lib/widget-host.ts`, `components/widget-frame.tsx` | How this page shows a widget, as an AI app does |
| `app/mcp/` | The route of the MCP server |
| `app/page.tsx`, `components/` | The page |
| `guide/` | The long task that the page teaches |
| `art/` | The drawings |
| `lib/` | The page's connection to the server, and the browser-only path for a visitor's key |
| `tests/` | Tests for the work and the attacks, and in `tests/e2e/` for the page and the widget |

## License

MIT
