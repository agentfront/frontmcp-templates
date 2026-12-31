# MCP Approvals

![A small railway drawn from above: a train full of coins from an AI chat stands at a red signal, where a person is asked for a yes or a no](./public/opengraph-image.png)

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/agentfront/frontmcp-templates/tree/main/approvals/cloudflare)

<!-- dash-content-start -->

A TypeScript MCP server that lets an AI do small things by itself, and makes it wait for a person for big ones. The example is the refund desk of a small railway. It runs on Cloudflare Workers, and is built with [FrontMCP](https://frontmcp.dev).

There is nothing to fill in, but [plan on Workers Paid](#on-cloudflare). The deployment brings its own store, a Durable Object, which remembers what was paid. When the deployment is ready, open the page, and add the address it shows to ChatGPT, Claude, Claude Code, Grok Build (Cursor) or VS Code. The page has the steps for each.

## What is in it

- **Three tools.** `find_tickets` reads. `refund_ticket` pays up to €50 at once, and holds everything above. `get_refund` says what became of a request.
- **A desk** where a person sees what the AI asked for, and says yes or no. It updates by itself.
- **A page that shows it.** Every refund is a train. The large ones stop at a red signal until you press a button, and every step is a real call.
- **A list of every tool**, with a form, the answer and the code. You can try to trick the server there.
- **A chat** that asks for refunds, on the visitor's own key.
- **Tests** for the rules, the way in and the page.

<!-- dash-content-end -->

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

Open http://localhost:3000. The page shows the address of your MCP server. The refunds are in a Durable Object there too, in `.wrangler/`.

```bash
npm test             # the rules, the way in, and the store in the runtime of Workers
npx playwright install chromium
npm run build && npm run test:e2e   # the page, on a desktop and a phone size, and with a password
```

`npm run build && npm start` runs the finished Worker on your own computer.

## On Cloudflare

The page and the MCP server are one Worker. It has one binding, `REFUNDS`, for the Durable Object that remembers the refunds. Every desk has an object of its own. The page is written as for Next.js, and [vinext](https://vinext.dev) builds it for Workers.

```bash
npm run build && npm run deploy
```

The first time, Wrangler asks you to sign in. The name of the Worker is in `wrangler.jsonc`.

For one desk behind a password, store the password as a secret of the Worker:

```bash
npx wrangler secret put APPROVER_PASSWORD
```

For your own computer, write `APPROVER_PASSWORD=…` in `.dev.vars`, which git ignores.

Plan on [Workers Paid](https://developers.cloudflare.com/workers/platform/pricing/), which is $5 a month. A fresh copy of the Worker builds the MCP server on its first request, and that takes more than the 10 ms of processor time that the free plan allows.

## Who can say yes

The model sees the MCP address and the link to the page. So neither of them gives any right to approve. Only a cookie does, which scripts, other sites and the model can't read.

- **Without a password**, every visitor of the page gets a private desk. The browser holds a random secret, and the address of the MCP server has a hash of it: `/desk/<hash>/mcp`. Who knows the address can ask for refunds on that desk, and can't approve them. This is good for trying it, and for a public demo. A desk is emptied an hour after its last change.
- **With `APPROVER_PASSWORD`**, there is one desk, and the MCP server is at `/mcp`. The page asks for the password, keeps you signed in for 12 hours, and allows five tries in 15 minutes. The store knows who is signed in, so nobody gets in with a cookie they made up. A new password signs everyone out. This desk is never emptied.

| Setting | Needed | What it does |
| --- | --- | --- |
| `APPROVER_PASSWORD` | No | One desk, behind this password. At least 12 characters. A secret of the Worker |

Cloudflare runs one copy of each object, wherever the requests come from. It compares and saves in one step, so 20 calls at the same moment pay once.

## Change the rules

The limit and all times are in `RULES`, at the top of `desk/rules.ts`. Set `aloneCents` to 0, and every refund waits for a person.

To hold another tool, let it extend `RefundTool` and ask the desk first. `guide/cancel-trip.ts` is an example:

```ts
const outcome = await this.desk.refund(ticket, Math.round(ticket.priceCents * 0.9));
if (!('request' in outcome)) this.fail('This ticket can not be paid back any more.');
if (outcome.kind === 'paid') await giveSeatsBack(ticket.id);
return describeRefund(outcome.request, this.caller.origin, outcome.kind === 'already-paid');
```

To tell a person by e-mail or in Slack, send the message where a new request is saved, in `desk/refunds.ts`. `guide/tell-someone.ts` has the code. It needs the address of your site in `vars` in `wrangler.jsonc`: `"SITE_URL": "https://your-app.your-name.workers.dev"`.

## Before real money

- **Add sign-in.** The server is open to anyone who has its address, and they get small refunds without a person. Change `auth` in `mcp/server.ts`, and read [how clients sign in](https://frontmcp.dev/learn/authenticating-clients).
- **Send the money yourself.** The tickets are made up, and “paid” is only a note in the store. Pay in your own system where the comment in `mcp/tools/refund-ticket.ts` says so, and give it the id of the request, so it can't pay twice either. The note is written first. If your payment fails after that, the server still says “paid”, so catch that error and tell a person.
- **One password is one approver.** The server does not know which person said yes. If you need names, use your own sign-in in `desk/access.ts`.
- **The desk is made for money.** A request is a ticket and an amount. To hold something else, such as deleting an account, save all of its input in the request, and compare all of it in `desk/rules.ts`.
- **Request limits** are FrontMCP's own: 600 requests a minute and 20 calls at once. All visitors who aren't signed in share them, for each running copy of the Worker.

## Make the page yours

The colors and sizes are at the top of `app/globals.css`, and the colors of the drawings are in `art/styles.ts` and `art/railway-styles.ts`. The drawings are SVG made by the small functions in `art/`.

With a password, the page starts with the desk, and the railway is gone. To remove it for good, delete `components/story/` and its two lines in `app/page.tsx`.

## The chat

A visitor can chat on their own key. The browser calls OpenAI, Anthropic, Google or OpenRouter directly, so the key never reaches your app. A browser test checks that.

## Where things are

| Path | What it holds |
| --- | --- |
| `mcp/tools/` | The tools, one file each |
| `mcp/server.ts` | The MCP server |
| `mcp/tickets.ts` | The made-up tickets |
| `desk/rules.ts` | What the AI may do alone, and what a yes and a no mean |
| `desk/refunds.ts`, `desk/refund-store.ts` | Saving a change in one step, in a Durable Object. `desk/memory-store.ts` is for tests |
| `worker.ts`, `wrangler.jsonc` | The Worker and its binding |
| `desk/access.ts` | Who may say yes |
| `app/mcp/`, `app/desk/` | The routes that answer MCP requests |
| `app/api/desk/` | The desk of this browser, a decision, and an empty desk |
| `app/approvals/` | The page the AI's link opens |
| `app/page.tsx`, `components/` | The page |
| `guide/` | The tool and the message the page teaches |
| `art/` | The drawings |
| `lib/` | The page's connection to its desk and to the server, and the browser-only path for a visitor's key |
| `tests/` | Tests for the rules and the server, and in `tests/e2e/` for the page |

## License

MIT
