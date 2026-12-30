# MCP Approvals

A TypeScript MCP server that lets an AI do small things by itself, and makes it wait for a person for big ones. The example is the refund desk of a small railway. It runs in a Next.js app, and is built with [FrontMCP](https://frontmcp.dev).

![A small railway drawn from above: a train full of coins from an AI chat stands at a red signal, where a person is asked for a yes or a no](./app/opengraph-image.png)

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?project-name=frontmcp-approvals&repository-name=frontmcp-approvals&repository-url=https%3A%2F%2Fgithub.com%2Fagentfront%2Ffrontmcp-templates%2Ftree%2Fmain%2Fapprovals%2Fvercel&stores=%5B%7B%22type%22%3A%22integration%22%2C%22protocol%22%3A%22storage%22%2C%22integrationSlug%22%3A%22upstash%22%2C%22productSlug%22%3A%22upstash-kv%22%7D%5D)

The button also adds an Upstash Redis store, which remembers what was paid. When the deployment is ready, open the page, and add the address it shows to ChatGPT, Claude, Claude Code, Grok Build (Cursor) or VS Code. The page has the steps for each.

## What is in it

- **Three tools.** `find_tickets` reads. `refund_ticket` pays up to €50 at once, and holds everything above. `get_refund` says what became of a request.
- **A desk** where a person sees what the AI asked for, and says yes or no. It updates by itself.
- **A page that shows it.** Every refund is a train. The large ones stop at a red signal until you press a button, and every step is a real call.
- **A list of every tool**, with a form, the answer and the code. You can try to trick the server there.
- **A chat** that asks for refunds, on the visitor's own key or on yours.
- **Tests** for the rules, the way in and the page.

## How a yes works

1. The AI calls `refund_ticket` for €240. The server saves exactly this request and answers: it waits for a person, and here is the link to the page.
2. The person opens the page and says yes.
3. The AI calls `refund_ticket` again with the same input. Now it is paid.

| Rule | Here |
| --- | --- |
| One yes, one request | A yes belongs to one ticket and one amount. A yes for €60 never pays €600, or another ticket |
| One yes, one payment | The first call that pays uses it up. The same call again says “already paid”, also when 20 come at the same moment |
| The limit is for the whole ticket | After €30, only €20 are left that need no person |
| A question ends | After 10 minutes without an answer it expires. So does a yes that nobody uses |
| A no stays a no | It can't be approved later. For an hour, the same call gets the same no, and this ticket gets nothing without a person |
| A person is not asked for ever | At most five questions about one ticket in an hour |
| Amounts are checked | Zero, less than zero, a part of a cent and more than the ticket cost are refused |

The same ticket and the same amount are always the same refund. That is why an AI app can safely repeat a call that got no answer. It also means that a ticket can't get €20 twice. Ask for the whole amount at once.

FrontMCP has an [Approval plugin](https://frontmcp.dev/reference/plugins/approval) too. It remembers a yes for a tool, not for one exact call, so this template has a small store of its own.

## Run it

You need Node.js 24 or later.

```bash
npm install
npm run dev
```

Open http://localhost:3000. The page shows the address of your MCP server, and keeps its refunds in memory.

```bash
npm test             # the rules, the way in, the chat limits
npx playwright install chromium
npm run build && npm run test:e2e   # the page, on a desktop and a phone size, and with a password
```

To run the rules on Redis too, set `TEST_REDIS_URL` and `TEST_REDIS_TOKEN` to an Upstash database for tests.

`npm run build && npm start` is a production server, so it wants a store. On your own computer, use `MEMORY_STORE=on npm start`.

## Who can say yes

The model sees the MCP address and the link to the page. So neither of them gives any right to approve. Only a cookie does, which scripts, other sites and the model can't read.

- **Without a password**, every visitor of the page gets a private desk. The browser holds a random secret, and the address of the MCP server has a hash of it: `/desk/<hash>/mcp`. Who knows the address can ask for refunds on that desk, and can't approve them. This is good for trying it, and for a public demo. A desk is emptied an hour after its last change.
- **With `APPROVER_PASSWORD`**, there is one desk, and the MCP server is at `/mcp`. The page asks for the password, keeps you signed in for 12 hours, and allows five tries in 15 minutes. The store knows who is signed in, so nobody gets in with a cookie they made up. A new password signs everyone out. This desk is never emptied.

| Setting | Needed | What it does |
| --- | --- | --- |
| `KV_REST_API_URL` and `KV_REST_API_TOKEN` | In production | The Upstash Redis store. Vercel sets both when you add one. `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` work too |
| `APPROVER_PASSWORD` | No | One desk, behind this password. At least 12 characters |
| `MEMORY_STORE` | No | `on` keeps refunds in memory in production. Only for a single process |
| `SHARED_CHAT` | No | `on` lets visitors chat on your credit |
| `CHAT_MODEL` | No | The AI Gateway model of the shared chat. It is `openai/gpt-6-luna` unless you set it |

Without a store, a deployment pays nothing, not even small refunds: it could not count what a ticket got already.

## Change the rules

The limit and all times are in `RULES`, at the top of `desk/rules.ts`. Set `aloneCents` to 0, and every refund waits for a person.

To hold another tool, let it extend `RefundTool` and ask the desk first. `guide/cancel-trip.ts` is an example:

```ts
const outcome = await this.desk.refund(ticket, Math.round(ticket.priceCents * 0.9));
if (!('request' in outcome)) this.fail('This ticket can not be paid back any more.');
if (outcome.kind === 'paid') await giveSeatsBack(ticket.id);
return describeRefund(outcome.request, this.caller.origin, outcome.kind === 'already-paid');
```

To tell a person by e-mail or in Slack, send the message where a new request is saved, in `desk/refunds.ts`. `guide/tell-someone.ts` has the code.

## Before real money

- **Add sign-in.** The server is open to anyone who has its address, and they get small refunds without a person. Change `auth` in `mcp/server.ts`, and read [how clients sign in](https://frontmcp.dev/learn/authenticating-clients).
- **Send the money yourself.** The tickets are made up, and “paid” is only a note in the store. Pay in your own system where the comment in `mcp/tools/refund-ticket.ts` says so, and give it the id of the request, so it can't pay twice either. The note is written first. If your payment fails after that, the server still says “paid”, so catch that error and tell a person.
- **One password is one approver.** The server does not know which person said yes. If you need names, use your own sign-in in `desk/access.ts`.
- **The desk is made for money.** A request is a ticket and an amount. To hold something else, such as deleting an account, save all of its input in the request, and compare all of it in `desk/rules.ts`.
- **Request limits** are FrontMCP's own: 600 requests a minute and 20 calls at once. On Vercel all visitors who aren't signed in share them, for each running instance.

## Make the page yours

The colors and sizes are at the top of `app/globals.css`, and the colors of the drawings are in `art/styles.ts` and `art/railway-styles.ts`. The drawings are SVG made by the small functions in `art/`.

With a password, the page starts with the desk, and the railway is gone. To remove it for good, delete `components/story/` and its two lines in `app/page.tsx`.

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
| `mcp/tools/` | The tools, one file each |
| `mcp/server.ts` | The MCP server |
| `mcp/tickets.ts` | The made-up tickets |
| `desk/rules.ts` | What the AI may do alone, and what a yes and a no mean |
| `desk/refunds.ts`, `desk/*-store.ts` | Saving a change in one step, in memory or in Redis |
| `desk/access.ts` | Who may say yes |
| `app/mcp/`, `app/desk/` | The routes that answer MCP requests |
| `app/api/desk/` | The desk of this browser, a decision, and an empty desk |
| `app/approvals/` | The page the AI's link opens |
| `app/api/chat/` | The shared chat |
| `app/page.tsx`, `components/` | The page |
| `guide/` | The tool and the message the page teaches |
| `art/` | The drawings |
| `lib/` | The page's connection to its desk and to the server, the chat limits, and the browser-only path for a visitor's key |
| `tests/` | Tests for the rules and the server, and in `tests/e2e/` for the page |

## License

MIT
