# MCP Sign-in

A TypeScript MCP server that knows who asks. Three people ask the same question, and each gets their own answer. The example is an apartment house: everybody asks what is in their mailbox, and nobody can ask about somebody else's. It runs in a Next.js app, and is built with [FrontMCP](https://frontmcp.dev).

![An apartment house cut open, drawn from above: Mia and Theo ask what is in their mailbox, and the light is on in their own rooms only](./app/opengraph-image.png)

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?project-name=frontmcp-sign-in&repository-name=frontmcp-sign-in&repository-url=https%3A%2F%2Fgithub.com%2Fagentfront%2Ffrontmcp-templates%2Ftree%2Fmain%2Fsign-in%2Fvercel&env=JWT_SECRET&envDescription=At%20least%2032%20random%20characters%2C%20for%20example%20from%3A%20openssl%20rand%20-hex%2032&stores=%5B%7B%22type%22%3A%22integration%22%2C%22protocol%22%3A%22storage%22%2C%22integrationSlug%22%3A%22upstash%22%2C%22productSlug%22%3A%22upstash-kv%22%7D%5D)

The button asks for one secret, `JWT_SECRET`, and adds an Upstash Redis store, which remembers the sign-ins. When the deployment is ready, open the page, and add the address it shows to ChatGPT. The page has the steps, also for Claude, Claude Code, Grok Build (Cursor) and VS Code.

> **It starts as a demo.** The sign-in page asks "Who are you?", and anybody may choose Mia, Theo or Olive. There is no password. This is fine for sample data, and for nothing else. [Use your own sign-in](#use-your-own-sign-in) before you put real data in.

## What is in it

- **Three tools.** `get_my_mail` and `get_laundry_day` are for everybody who lives here. `find_full_mailboxes` is for the caretaker, and nobody else sees that it exists.
- **Two ways to sign in.** Three made-up people to try it, or your own provider.
- **A sign-in page** that says which app asks, and where the key goes.
- **A page that shows it.** People come to the door of the house, and the light goes on in their own room. Every step is a real request.
- **Six ways to break in**, as buttons: no key, a changed key, a key for another server, an old key, the neighbor's mail, the caretaker's tool. Each sends a real request, and shows the real refusal.
- **A chat** that speaks as the person you choose. It runs on the visitor's own key or on yours.
- **Tests** that try to become somebody else, in every way we could think of.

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
   https://your-app.vercel.app/oauth/provider/sign-in/callback
   ```

2. **Set three settings** in your project, and deploy again:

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

The return address must be the same every time. A preview deployment has an address of its own, so add that one at your provider too, or keep the demo there.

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

Open http://localhost:3000. The page shows the address of your MCP server, and keeps everything in memory.

```bash
npm test             # who gets in, the attacks, a full sign-in at a made-up provider
npx playwright install chromium
npm run build && npm run test:e2e   # the page, on a desktop and a phone size, with a provider and without a store
```

To test two servers on one store too, set `TEST_REDIS_URL` for the browser tests to an empty Redis, such as `redis://localhost:6379`.

`npm run build && npm start` is a production server, so it wants a store. On your own computer, use `MEMORY_STORE=on npm start`. ChatGPT can't reach your computer: deploy first, or use a tunnel, and set `SITE_URL` to its address.

| Setting | Needed | What it does |
| --- | --- | --- |
| `JWT_SECRET` | In production | Signs the keys, and seals the ones in cookies. At least 32 characters. With a new one, the keys that are out open nothing |
| `KV_REST_API_URL`, `KV_REST_API_TOKEN` and `REDIS_URL` | In production | The Upstash Redis store. Vercel sets all of them when you add one. `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` and `KV_URL` work too |
| `SIGN_IN_PROVIDER`, `SIGN_IN_CLIENT_ID`, `SIGN_IN_CLIENT_SECRET` | No | Your own sign-in. All three or none |
| `SITE_URL` | Outside Vercel | The address of this site. On Vercel it comes from the project |
| `MEMORY_STORE` | No | `on` keeps everything in memory in production. Only for a single process |
| `SHARED_CHAT` | No | `on` lets visitors chat on your credit |
| `CHAT_MODEL` | No | The AI Gateway model of the shared chat. It is `openai/gpt-6-luna` unless you set it |

Without a store or without `JWT_SECRET`, a deployment lets nobody in. The page says what to do.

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
- **Request limits** of the MCP server are FrontMCP's own, and count for each running instance. The limits of the sign-in are in `house/limits.ts`, and count for all of them together.

## Make the page yours

The colors and sizes are at the top of `app/globals.css`, and the colors of the drawings are in `art/styles.ts` and `art/house-styles.ts`. The drawings are SVG made by the small functions in `art/`. The sign-in page is `mcp/sign-in-page.ts`.

To remove the house scene, delete `components/story/` and its two lines in `app/page.tsx`.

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
| `app/mcp/`, `app/oauth/`, `app/.well-known/` | The routes that lead to the MCP server |
| `app/api/page/` | The page as an AI app |
| `app/api/chat/` | The shared chat |
| `app/page.tsx`, `components/` | The page |
| `guide/` | The tool the page teaches |
| `art/` | The drawings |
| `lib/` | The page's connection to the server, the chat limits, and the browser-only path for a visitor's key |
| `tests/` | Tests for the rules and the attacks, and in `tests/e2e/` for the page |

## License

MIT
