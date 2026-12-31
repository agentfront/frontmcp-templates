# MCP Sign-in

![An apartment house cut open, drawn from above: Mia and Theo ask what is in their mailbox, and the light is on in their own rooms only](./public/opengraph-image.png)

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/agentfront/frontmcp-templates/tree/main/sign-in/cloudflare)

<!-- dash-content-start -->

A TypeScript MCP server that knows who asks. Three people ask the same question, and each gets their own answer. The example is an apartment house: everybody asks what is in their mailbox, and nobody can ask about somebody else's. It runs on Cloudflare Workers, and is built with [FrontMCP](https://frontmcp.dev).

The button asks for one secret, `JWT_SECRET`. The deployment brings its own store, a Durable Object, which remembers the sign-ins. When it is ready, open the page, and [tell the Worker its address](#on-cloudflare). Then add the address of the server to ChatGPT. The page has the steps, also for Claude, Claude Code, Grok Build (Cursor) and VS Code.

> **It starts as a demo.** The sign-in page asks "Who are you?", and anybody may choose Mia, Theo or Olive. There is no password. This is fine for sample data, and for nothing else. [Use your own sign-in](#use-your-own-sign-in) before you put real data in.

## What is in it

- **Three tools.** `get_my_mail` and `get_laundry_day` are for everybody who lives here. `find_full_mailboxes` is for the caretaker, and nobody else sees that it exists.
- **Two ways to sign in.** Three made-up people to try it, or your own provider.
- **A sign-in page** that says which app asks, and where the key goes.
- **A page that shows it.** People come to the door of the house, and the light goes on in their own room. Every step is a real request.
- **Six ways to break in**, as buttons: no key, a changed key, a key for another server, an old key, the neighbor's mail, the caretaker's tool. Each sends a real request, and shows the real refusal.
- **A chat** that speaks as the person you choose. It runs on the visitor's own key.
- **Tests** that try to become somebody else, in every way we could think of.

<!-- dash-content-end -->

## How it works

1. An AI app calls the server without a key. The answer is `401`, with the address of the sign-in.
2. The app opens the sign-in page in the browser. The person says who they are.
3. The app gets a key, and sends it with every request. A key is a signed text (a JWT). It says who the person is, which server it is for and until when. It lasts an hour, and the app gets a new one by itself.
4. The server checks the key, and `whoAsks` in `house/who-asks.ts` looks the person up in the list of the house.
5. The tool reads `this.resident`, and answers for that person.

**Who asks is never an argument.** `get_my_mail` has no input, so a model can't fill in another name, not by mistake and not because a text told it to:

```ts
export class GetMyMailTool extends HouseTool {
  async execute() {
    const { apartment } = this.resident;
    return { apartment, letters: lettersFor(apartment) };
  }
}
```

**One line hides a tool.** People who are not caretakers don't get it in the list. If they call it by name, the server says there is no such tool:

```ts
authorities: { roles: { any: ['caretaker'] } },
```

Who is caretaker is not in the key. The server looks it up for every request, so a change of the list counts as soon as it is deployed, also for keys that are out already.

## Use your own sign-in

It works with a provider that speaks OpenID Connect and publishes its settings under `/.well-known/`. We tested it with a made-up provider, from the first click to the answer of a tool. We have not tested a real one yet.

1. **Make an app at your provider.** Enter this return address. The page shows the exact one for your deployment, in step 6 of its code section:

   ```
   https://your-app.your-name.workers.dev/oauth/provider/sign-in/callback
   ```

2. **Set three settings** with `npx wrangler secret put`, one after the other:

   | Setting | What it is |
   | --- | --- |
   | `SIGN_IN_PROVIDER` | The address of the provider, such as `https://login.example.com` |
   | `SIGN_IN_CLIENT_ID` | The id of the app you made |
   | `SIGN_IN_CLIENT_SECRET` | Its secret |

3. **Write your people down** in `house/residents.ts`, by email address. For a real app, read them from your database there.

What changes then:

- The made-up people are gone, from the page, the sign-in and the API. Their keys open nothing.
- With only one or two of the three settings, nobody gets in, and the page says which one is missing. The demo does not come back by accident.
- Somebody who signs in but is not on the list gets a friendly answer, and no data.
- An address that your provider has not checked (`email_verified` is `false` or missing) opens nothing. Otherwise anybody could write a neighbor's address into their own account.
- After the provider, people see a page that asks them to approve the AI app. This page is FrontMCP's own, so it does not look like the rest.

The return address must be the same every time. So a preview of your Worker, which has another address, lets nobody in.

## Who gets in

| Try | What happens |
| --- | --- |
| No key, a changed key, an old key, a key for another server | `401` |
| A name or an apartment as an argument, in `_meta`, in a header or in a cookie | It is refused or has no effect. Only the key counts |
| An AI app that wants the key sent somewhere else | Refused, unless the address is in `mcp/ai-apps.ts` |
| Finishing a sign-in that another browser started | Refused |
| The sign-in page inside another site | Browsers don't show it. It is not cached either |
| A lie about the address of the site in a header | It has no effect. The address comes from the settings |
| Trying again and again | After 30 tries in 15 minutes, a visitor has to wait |

The page itself is an AI app too. Its keys are encrypted in cookies that scripts can't read and that no other site can send. The page shows what a key says, and never the key.

## Run it

You need Node.js 24 or later.

```bash
npm install
npm run dev
```

Open http://localhost:3000. The page shows the address of your MCP server. The sign-ins are in a Durable Object there too, in `.wrangler/`. The address and the secret are made up while you develop.

```bash
npm test             # who gets in, the attacks, a full sign-in at a made-up provider, and the store in the runtime of Workers
npx playwright install chromium
npm run build && npm run test:e2e   # the page, on a desktop and a phone size, with a provider and without settings
```

`npm run build && npm start` runs the finished Worker on your own computer. It wants both settings, like a deployment:

```bash
npm start -- --port 8787 --var SITE_URL:http://localhost:8787 --var JWT_SECRET:$(openssl rand -hex 32)
```

ChatGPT can't reach your computer: deploy first, or use a tunnel, and set `SITE_URL` to its address.

## On Cloudflare

The page and the MCP server are one Worker. It has one binding, `HOUSE`, for the Durable Object that remembers the sign-ins and counts the tries. The page is written as for Next.js, and [vinext](https://vinext.dev) builds it for Workers.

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
| `JWT_SECRET` | In a deployment | A secret of the Worker. Signs the keys, and seals the ones in cookies. At least 32 characters. With a new one, the keys that are out open nothing |
| `SIGN_IN_PROVIDER`, `SIGN_IN_CLIENT_ID`, `SIGN_IN_CLIENT_SECRET` | No | Your own sign-in. All three or none |

For your own computer, `.dev.vars` can hold them. Copy `.dev.vars.example` for it. Git ignores the copy.

## Add a tool

1. Copy `guide/get-my-parcels.ts` to `mcp/tools/`, and add its class to `tools` in `mcp/server.ts`.
2. Read `this.resident` for the person. Never add an input that names them.
3. Is it for some people only? Add `authorities`, as `mcp/tools/find-full-mailboxes.ts` does.

## Before real use

- **Replace the demo sign-in**, as above.
- **Replace the sample data.** `house/mailboxes.ts` and `house/laundry.ts` are made up. Ask your own database there, always with the person from `this.resident`.
- **Check the list of apps.** `mcp/ai-apps.ts` says where a key may be sent. The addresses are from the documentation of the apps. Remove what you don't need.
- **A key can't be called back.** It lasts up to an hour. Take somebody off the list, and it opens nothing from the next deployment on.
- **A model reads every answer.** Text that a stranger wrote, such as a real letter, could tell the model what to do.
- **Request limits** of the MCP server are FrontMCP's own, and count for each running copy of the Worker. The limits of the sign-in are in `house/limits.ts`, and count for all of them together.

## Make the page yours

The colors and sizes are at the top of `app/globals.css`, and the colors of the drawings are in `art/styles.ts` and `art/house-styles.ts`. The drawings are SVG made by the small functions in `art/`. The sign-in page is `mcp/sign-in-page.ts`.

To remove the house scene, delete `components/story/` and its two lines in `app/page.tsx`.

## The chat

A visitor can chat on their own key. The browser calls OpenAI, Anthropic, Google or OpenRouter directly, so the key never reaches your app. A browser test checks that.

## Where things are

| Path | What it holds |
| --- | --- |
| `mcp/server.ts` | The MCP server |
| `mcp/tools/`, `mcp/house-tool.ts` | The tools, one file each, and `this.resident` |
| `mcp/sign-in.ts`, `mcp/sign-in-page.ts` | Both ways to sign in, and the demo page |
| `mcp/ai-apps.ts` | Which apps may get a key |
| `house/who-asks.ts` | The one place that decides who asks |
| `house/residents.ts` | Your people |
| `house/demo-people.ts` | The three made-up people |
| `house/mailboxes.ts`, `house/laundry.ts` | The sample data |
| `house/setup.ts`, `house/site-address.ts` | What a deployment needs, and its address |
| `house/page-keys.ts`, `house/page-sign-in.ts` | The page's own keys |
| `house/attacks.ts` | The six ways to break in |
| `house/limits.ts` | How often somebody may try |
| `house/house-store.ts`, `house/open-store.ts` | The Durable Object, and who uses it |
| `worker.ts`, `wrangler.jsonc` | The Worker, its binding and its address |
| `app/mcp/`, `app/oauth/`, `app/.well-known/` | The routes that lead to the MCP server |
| `app/api/page/` | The page as an AI app |
| `app/page.tsx`, `components/` | The page |
| `guide/` | The tool the page teaches |
| `art/` | The drawings |
| `lib/` | The page's connection to the server, and the browser-only path for a visitor's key |
| `tests/` | Tests for the rules and the attacks, and in `tests/e2e/` for the page |

## License

MIT
