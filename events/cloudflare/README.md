# MCP Events

![A small harbor drawn from above: a gull takes a sealed letter from a lighthouse on an MCP server to the phone of a person who sleeps in a hammock](./public/opengraph-image.png)

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/agentfront/frontmcp-templates/tree/main/events/cloudflare)

<!-- dash-content-start -->

A TypeScript MCP server that speaks first. You ask once, and close the chat. When it happens, the server tells your AI app with a signed message. The example is a small harbor where ships come in. It runs on Cloudflare Workers, and is built with [FrontMCP](https://frontmcp.dev).

The button asks for one secret, `JWT_SECRET`. The deployment brings its own stores, two kinds of Durable Objects, which remember who asked. When it is ready, open the page, and [tell the Worker its address](#on-cloudflare). Then add the address of the server to ChatGPT. The page has the steps, also for Claude, Claude Code, Grok Build (Cursor) and VS Code.

## Which AI apps listen

Events are new in MCP. This is what we know in December 2026:

| App | Tools | Events |
| --- | --- | --- |
| ChatGPT | Yes | [Yes](https://developers.openai.com/plugins/build/mcp-events), on the web and in the desktop app. Your workspace decides who may use them |
| Claude, Claude Code, Grok Build (Cursor), VS Code | Yes | Not yet. They have to ask |
| An app of yours | Yes | Yes. `guide/slack-inbox.ts` has an inbox |

The page is an AI app too. It signs in as ChatGPT would, and has an inbox of its own. So you can try everything without another app.

## What is in it

- **One event**, `ship.arrived`. A person can ask about one ship, or about all of them.
- **Two tools.** `list_ships` and `get_ship` say what is outside and what is in.
- **A sign-in page** that says which app asks, and where it goes back to.
- **A page that shows it.** You let a ship in, and see the letter go to a chat that sleeps. A pirate sends one with a made-up seal. Every step is a real request.
- **An inbox** with every letter as it came, and buttons to spoil one.
- **A chat** that follows a ship for you, and speaks by itself when the ship is in. It runs on the visitor's own key.
- **Tests** for the seal, for who is told, for the way in and for the page.

<!-- dash-content-end -->

## How it works

1. A person says: tell me when the Aurora comes in. The AI app sends `events/subscribe`, with the name of the ship, an address of its own and a secret.
2. The server sends a test message to that address. Only an app that answers it right can get letters there.
3. The ship comes in. Your backend, or the button on the page, publishes `ship.arrived` for this person.
4. The server finds who asked, signs a letter for each, and sends it.
5. The app checks the seal, and tells the person.

A subscription ends by itself after an hour at most. An app that still wants to know asks again before that.

## Who is told

| Rule | Here |
| --- | --- |
| Only the right person | Every event is published for one person, with `audience`. Another visitor who asked about the same ship hears nothing |
| Only what they asked for | `match()` in the event compares the ship with the one they named |
| Only after a sign-in | Without one, the server takes no subscription |
| Only the same browser | An AI app gets the harbor of the browser that pressed the button on the sign-in page |
| Not for ever | A person can have ten subscriptions. Each ends after an hour, unless the app asks again |

The address of the server, the id of a harbor and the link to the sign-in page are no secrets. None of them opens a harbor. Only a cookie does, which scripts, other sites and the model can't read.

- **Without a password**, every visitor of the page gets a private harbor. This is good for trying it, and for a public demo. A harbor is emptied an hour after its last change.
- **With `HARBOR_PASSWORD`**, there is one harbor. The page and the sign-in page ask for the password, keep the page signed in for 12 hours, and allow five tries in 15 minutes. A new password signs the page out. An AI app that is connected stays connected until you change `JWT_SECRET`.

## How a letter is checked

A letter is a normal web request, signed as [Standard Webhooks](https://www.standardwebhooks.com) says. The app that asked chose the secret, so only it and the server know it.

| Header | What it is for |
| --- | --- |
| `webhook-id` | The number of the letter. It stays the same when the letter is sent again, so the app shows it once |
| `webhook-timestamp` | When it was sent. More than five minutes off is refused |
| `webhook-signature` | The seal, over the id, the time and the whole body |

`createEventWebhookReceiver` from `@frontmcp/sdk` checks all three and answers the test message. A wrong seal, a changed word and an old letter get `401`, and nobody sees them. The buttons on the page try each one.

## When nobody takes a letter

If the app is down, answers with an error or needs more than 10 seconds, the server tries again, up to five times in 15 minutes. Then it gives up. An app can always ask a tool what it missed.

**A Worker does nothing between two requests.** The first try happens before `publish` answers. A letter that nobody took then waits until something else is published, at least 30 seconds later.

If your app publishes often, that is enough. If not, wake the Worker up every minute:

1. Let `worker.ts` say this:

```ts
import worker from 'vinext/server/fetch-handler';

import { sendAgain } from './guide/send-again';

export { HarborStore } from './harbor/harbor-store';
export { ServerStore } from './harbor/server-store';
export default { ...worker, scheduled: sendAgain };
```

2. Add this line to `wrangler.jsonc`, and deploy again:

```json
"triggers": { "crons": ["* * * * *"] },
```

That is 1,440 more requests a day. We tried it on a computer, with `wrangler dev`: an inbox that was broken got its letter 30 seconds later.

## Run it

You need Node.js 24 or later.

```bash
npm install
npm run dev
```

Open http://localhost:3000. The page shows the address of your MCP server. The harbors and the subscriptions are in Durable Objects there too, in `.wrangler/`. The secret is made up while you develop.

```bash
npm test             # the seal, who is told, the way in, and the stores in the runtime of Workers
npx playwright install chromium
npm run build && npm run test:e2e   # the page, on a desktop and a phone size, with a password and without settings
```

`npm run build && npm start` runs the finished Worker on your own computer. It wants both settings, like a deployment:

```bash
npm start -- --port 8787 --var SITE_URL:http://localhost:8787 --var JWT_SECRET:$(openssl rand -hex 32)
```

ChatGPT can't reach your computer: deploy first, or use a tunnel, and set `SITE_URL` to its address. Letters go to public addresses and to the page's own inbox, never to other programs on your computer: `mcp/own-inbox-only.ts` sees to that.

## On Cloudflare

The page and the MCP server are one Worker. It has two bindings for Durable Objects. `HARBORS` has an object for every harbor. `SERVER` has one object for the sign-ins and the subscriptions. The page is written as for Next.js, and [vinext](https://vinext.dev) builds it for Workers.

```bash
npm run build && npm run deploy
```

The first time, Wrangler asks you to sign in. The name of the Worker is in `wrangler.jsonc`.

A deployment needs two settings, and lets nobody in without them. The page says which one is missing.

1. **Its address.** Deploy once, and open the page. Then write its address into `wrangler.jsonc`, and deploy again: `"vars": { "SITE_URL": "https://your-app.your-name.workers.dev" }`. A request can't say it, because whoever sends a request can write any address into it.
2. **A secret.** The deploy button asks for it. Otherwise run `npx wrangler secret put JWT_SECRET`, and paste what `openssl rand -hex 32` answers.

Plan on [Workers Paid](https://developers.cloudflare.com/workers/platform/pricing/), which is $5 a month. A fresh copy of the Worker builds the MCP server on its first request, and that takes more than the 10 ms of processor time that the free plan allows.

| Setting | Needed | What it does |
| --- | --- | --- |
| `SITE_URL` | In a deployment | The address of this site, in `vars` in `wrangler.jsonc` |
| `JWT_SECRET` | In a deployment | A secret of the Worker. Signs the tokens. The other secrets are made from it. At least 32 characters |
| `HARBOR_PASSWORD` | No | One harbor, behind this password. At least 12 characters |
| `PUBLISH_SECRET` | No | Your own backend signs its events with it. At least 32 characters |

Without its address or without `JWT_SECRET`, a deployment promises nothing: nobody can sign in or ask. Store secrets with `npx wrangler secret put`. For your own computer, `.dev.vars` can hold them. Copy `.dev.vars.example` for it. Git ignores the copy.

## Tell your own news

1. **Declare the event** in `mcp/events/`, and add it to `events` in `mcp/server.ts`. `guide/order-shipped.ts` is an example.
2. **Publish it.** Set `PUBLISH_SECRET`, and send one signed request from any backend. `harbor/publish.ts` has all of it, in 22 lines. Inside a tool, use `this.events.publish()`.

```ts
await publish('https://your-app.your-name.workers.dev', process.env.PUBLISH_SECRET!, {
  name: 'order.shipped',
  data: { orderId: 'A-17', carrier: 'Pigeon', arrivesOn: '2027-01-02' },
  audience: { sub: customerId },
});
```

The answer says how many letters it made: `{ "eventId": "evt_…", "matched": 1 }`. `matched` counts who asked, not who got it.

To write to a person without an AI app, such as in Slack, use the inbox in `guide/slack-inbox.ts`.

## Before real use

- **Use your own sign-in.** `sub` is the harbor of a browser here. In your app, it must be the id of your user. Change `whoSignsIn` in `mcp/who-signs-in.ts`, and read [how clients sign in](https://frontmcp.dev/learn/authenticating-clients).
- **Check the list of apps.** `mcp/ai-apps.ts` says where a sign-in may lead to. The addresses of ChatGPT, Claude, VS Code and Grok Build (Cursor) are from their documentation. Remove what you don't need.
- **A model reads every letter.** Send ids and facts. Text that a stranger wrote could tell the model what to do.
- **A letter can come twice, or late.** Let the app compare `webhook-id`, and look the newest state up with a tool when it matters.
- **Every publish reads all subscriptions of that event**, and then picks the right ones. This is fine for a few thousand. Measure it before you have many more.
- **Request limits** are FrontMCP's own: 600 requests a minute and 20 calls at once. They count for each running copy of the Worker.

## Make the page yours

The colors and sizes are at the top of `app/globals.css`, and the colors of the drawings are in `art/styles.ts` and `art/harbor-styles.ts`. The drawings are SVG made by the small functions in `art/`.

With a password, the page starts with the letters, and the harbor scene is gone. To remove it for good, delete `components/story/` and its two lines in `app/page.tsx`.

## The chat

A visitor can chat on their own key. The browser calls OpenAI, Anthropic, Google or OpenRouter directly, so the key never reaches your app. A browser test checks that.

When a letter comes, the chat starts an answer by itself. That is one more message to the model, on the same key.

## Where things are

| Path | What it holds |
| --- | --- |
| `mcp/events/`, `mcp/tools/` | The event and the tools, one file each |
| `mcp/server.ts` | The MCP server |
| `mcp/ai-apps.ts` | Which apps may sign in |
| `mcp/who-signs-in.ts`, `mcp/sign-in-page.ts` | Whose harbor an app gets, and the page that asks |
| `mcp/own-inbox-only.ts` | Keeps letters out of other programs on your own computer |
| `mcp/ships.ts` | The made-up ships |
| `harbor/access.ts` | Who may open a harbor |
| `harbor/publish.ts` | The signed request that says something happened |
| `harbor/harbor.ts`, `harbor/harbor-store.ts` | The ships that are in and the letters, in a Durable Object. `harbor/memory-store.ts` is for tests |
| `harbor/server-store.ts` | The Durable Object in which FrontMCP keeps the sign-ins and the subscriptions |
| `worker.ts`, `wrangler.jsonc` | The Worker, its bindings and its address |
| `app/mcp/`, `app/oauth/`, `app/.well-known/`, `app/events/` | The routes that lead to the MCP server |
| `app/api/app/` | The page as an AI app: its sign-in and its inbox |
| `app/api/harbor/` | The harbor of this browser |
| `app/page.tsx`, `components/` | The page |
| `guide/` | The event, the backend, the inbox and the wake-up call the page teaches |
| `art/` | The drawings |
| `lib/` | The page's connection to its harbor and to the server, and the browser-only path for a visitor's key |
| `tests/` | Tests for the rules and the server, and in `tests/e2e/` for the page |

## License

MIT
