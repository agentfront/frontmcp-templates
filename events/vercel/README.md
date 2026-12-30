# MCP Events

A TypeScript MCP server that speaks first. You ask once, and close the chat. When it happens, the server tells your AI app with a signed message. The example is a small harbor where ships come in. It runs in a Next.js app, and is built with [FrontMCP](https://frontmcp.dev).

![A small harbor drawn from above: a gull takes a sealed letter from a lighthouse on an MCP server to the phone of a person who sleeps in a hammock](./app/opengraph-image.png)

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?project-name=frontmcp-events&repository-name=frontmcp-events&repository-url=https%3A%2F%2Fgithub.com%2Fagentfront%2Ffrontmcp-templates%2Ftree%2Fmain%2Fevents%2Fvercel&env=JWT_SECRET&envDescription=At%20least%2032%20random%20characters%2C%20for%20example%20from%3A%20openssl%20rand%20-hex%2032&stores=%5B%7B%22type%22%3A%22integration%22%2C%22protocol%22%3A%22storage%22%2C%22integrationSlug%22%3A%22upstash%22%2C%22productSlug%22%3A%22upstash-kv%22%7D%5D)

The button asks for one secret, `JWT_SECRET`, and adds an Upstash Redis store, which remembers who asked. When the deployment is ready, open the page, and add the address it shows to ChatGPT. The page has the steps, also for Claude, Claude Code, Grok Build (Cursor) and VS Code.

## Which AI apps listen

Events are new in MCP. This is what we know in December 2026:

| App | Tools | Events |
| --- | --- | --- |
| ChatGPT | Yes | [Yes](https://developers.openai.com/plugins/build/mcp-events), on the web and in the desktop app. Your workspace decides who may use them |
| Vercel Connect | | [Early](https://vercel.com/docs/connect/mcp-events), for agents you build. We did not test it with this server |
| Claude, Claude Code, Grok Build (Cursor), VS Code | Yes | Not yet. They have to ask |
| An app of yours | Yes | Yes. `guide/slack-inbox.ts` has an inbox |

The page is an AI app too. It signs in as ChatGPT would, and has an inbox of its own. So you can try everything without another app.

## What is in it

- **One event**, `ship.arrived`. A person can ask about one ship, or about all of them.
- **Two tools.** `list_ships` and `get_ship` say what is outside and what is in.
- **A sign-in page** that says which app asks, and where it goes back to.
- **A page that shows it.** You let a ship in, and see the letter go to a chat that sleeps. A pirate sends one with a made-up seal. Every step is a real request.
- **An inbox** with every letter as it came, and buttons to spoil one.
- **A chat** that follows a ship for you, and speaks by itself when the ship is in. It runs on the visitor's own key or on yours.
- **Tests** for the seal, for who is told, for the way in and for the page.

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

**When the next try happens depends on where the server runs:**

- **One process that stays on**, such as `npm start` on your computer: by itself, after some seconds.
- **On Vercel**, nothing runs between two requests. The first try happens before `publish` answers. A letter that nobody took then waits until something else is published. We measured 30 seconds until the same instance sent it again, and 70 until another one did.

If your app publishes often, that is enough. If not, wake the server up:

1. Copy `guide/send-again.ts` to `app/api/send-again/route.ts`.
2. Set `CRON_SECRET` in the project. Vercel sends it with every cron request.
3. Add this to `vercel.json`:

```json
{ "crons": [{ "path": "/api/send-again", "schedule": "* * * * *" }] }
```

This needs a Vercel plan that allows a cron job every minute. The Hobby plan allows one a day, which is too late, and refuses to deploy this one. Any other service that can send a request every minute works too.

## Run it

You need Node.js 24 or later.

```bash
npm install
npm run dev
```

Open http://localhost:3000. The page shows the address of your MCP server, and keeps everything in memory.

```bash
npm test             # the seal, who is told, the way in, the chat limits
npx playwright install chromium
npm run build && npm run test:e2e   # the page, on a desktop and a phone size, with a password and without a store
```

To test two servers on one store too, set `TEST_REDIS_URL` to an empty Redis for tests, such as `redis://localhost:6379`.

`npm run build && npm start` is a production server, so it wants a store. On your own computer, use `MEMORY_STORE=on npm start`. ChatGPT can't reach your computer: deploy first, or use a tunnel. Letters go to public addresses and to the page's own inbox, never to other programs on your computer: `mcp/own-inbox-only.ts` sees to that.

| Setting | Needed | What it does |
| --- | --- | --- |
| `JWT_SECRET` | In production | Signs the tokens. The other secrets are made from it. At least 32 characters |
| `KV_REST_API_URL`, `KV_REST_API_TOKEN` and `REDIS_URL` | In production | The Upstash Redis store. Vercel sets all of them when you add one. `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` and `KV_URL` work too |
| `SITE_URL` | Outside Vercel | The address of this site. On Vercel it comes from the project. Without it, ChatGPT can't sign in |
| `HARBOR_PASSWORD` | No | One harbor, behind this password. At least 12 characters |
| `PUBLISH_SECRET` | No | Your own backend signs its events with it. At least 32 characters |
| `MEMORY_STORE` | No | `on` keeps everything in memory in production. Only for a single process |
| `SHARED_CHAT` | No | `on` lets visitors chat on your credit |
| `CHAT_MODEL` | No | The AI Gateway model of the shared chat. It is `openai/gpt-6-luna` unless you set it |

Without a store or without `JWT_SECRET`, a deployment promises nothing: nobody can sign in or ask. The page says what to do.

## Tell your own news

1. **Declare the event** in `mcp/events/`, and add it to `events` in `mcp/server.ts`. `guide/order-shipped.ts` is an example.
2. **Publish it.** Set `PUBLISH_SECRET`, and send one signed request from any backend. `harbor/publish.ts` has all of it, in 22 lines. Inside a tool, use `this.events.publish()`.

```ts
await publish('https://your-app.vercel.app', process.env.PUBLISH_SECRET!, {
  name: 'order.shipped',
  data: { orderId: 'A-17', carrier: 'Pigeon', arrivesOn: '2027-01-02' },
  audience: { sub: customerId },
});
```

The answer says how many letters it made: `{ "eventId": "evt_…", "matched": 1 }`. `matched` counts who asked, not who got it.

To write to a person without an AI app, such as in Slack, use the inbox in `guide/slack-inbox.ts`.

## Before real use

- **Use your own sign-in.** `sub` is the harbor of a browser here. In your app, it must be the id of your user. Change `whoSignsIn` in `mcp/who-signs-in.ts`, and read [how clients sign in](https://frontmcp.dev/learn/authenticating-clients).
- **Check the list of apps.** `mcp/ai-apps.ts` says where a sign-in may lead to. The addresses of ChatGPT, Claude, VS Code, Grok Build (Cursor) and Vercel Connect are from their documentation. We have not tried Vercel Connect with this template. Remove what you don't need.
- **A model reads every letter.** Send ids and facts. Text that a stranger wrote could tell the model what to do.
- **A letter can come twice, or late.** Let the app compare `webhook-id`, and look the newest state up with a tool when it matters.
- **Every publish reads all subscriptions of that event**, and then picks the right ones. This is fine for a few thousand. Measure it before you have many more.
- **Request limits** are FrontMCP's own: 600 requests a minute and 20 calls at once. They count for each running instance.

## Make the page yours

The colors and sizes are at the top of `app/globals.css`, and the colors of the drawings are in `art/styles.ts` and `art/harbor-styles.ts`. The drawings are SVG made by the small functions in `art/`.

With a password, the page starts with the letters, and the harbor scene is gone. To remove it for good, delete `components/story/` and its two lines in `app/page.tsx`.

## The chat

A visitor can always chat on their own key. The browser calls OpenAI, Anthropic, Google or OpenRouter directly, so the key never reaches your app. A browser test checks that.

When a letter comes, the chat starts an answer by itself. That is one more message to the model, and it counts as one.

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
| `mcp/events/`, `mcp/tools/` | The event and the tools, one file each |
| `mcp/server.ts` | The MCP server |
| `mcp/ai-apps.ts` | Which apps may sign in |
| `mcp/who-signs-in.ts`, `mcp/sign-in-page.ts` | Whose harbor an app gets, and the page that asks |
| `mcp/own-inbox-only.ts` | Keeps letters out of other programs on your own computer |
| `mcp/ships.ts` | The made-up ships |
| `harbor/access.ts` | Who may open a harbor |
| `harbor/publish.ts` | The signed request that says something happened |
| `harbor/harbor.ts`, `harbor/*-store.ts` | The ships that are in and the letters, in memory or in Redis |
| `app/mcp/`, `app/oauth/`, `app/.well-known/`, `app/events/` | The routes that lead to the MCP server |
| `app/api/app/` | The page as an AI app: its sign-in and its inbox |
| `app/api/harbor/` | The harbor of this browser |
| `app/api/chat/` | The shared chat |
| `app/page.tsx`, `components/` | The page |
| `guide/` | The event, the backend, the inbox and the wake-up call the page teaches |
| `art/` | The drawings |
| `lib/` | The page's connection to its harbor and to the server, the chat limits, and the browser-only path for a visitor's key |
| `tests/` | Tests for the rules and the server, and in `tests/e2e/` for the page |

## License

MIT
