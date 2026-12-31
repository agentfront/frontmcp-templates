# Events

**Ask once. It tells you when.** A harbor where ships come in. A person asks once and closes the chat. When the ship is there, the server tells the AI app with a signed message.

![A small harbor drawn from above: a gull takes a sealed letter from a lighthouse on an MCP server to the phone of a person who sleeps in a hammock](./vercel/app/opengraph-image.png)

## Use it when

- The answer comes later: a parcel arrives, a build ends.
- The person should not have to ask again.

## Try it

Ask your AI app, or the chat on the page:

- “Tell me when the Juniper comes in.”
- “Which ships are still outside?”
- “What does Old Betty bring?”

| In the server | What it does |
| --- | --- |
| `ship.arrived` | The event that a person can ask for |
| `list_ships`, `get_ship` | Say what is outside and what is in |

## Choose where it runs

| Folder | Runs on | What it needs | |
| --- | --- | --- | --- |
| [`vercel/`](./vercel) | Vercel, in a Next.js app | One secret and an Upstash Redis store. The button asks for the one and adds the other | [![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?project-name=frontmcp-events&repository-name=frontmcp-events&repository-url=https%3A%2F%2Fgithub.com%2Fagentfront%2Ffrontmcp-templates%2Ftree%2Fmain%2Fevents%2Fvercel&env=JWT_SECRET&envDescription=At%20least%2032%20random%20characters%2C%20for%20example%20from%3A%20openssl%20rand%20-hex%2032&stores=%5B%7B%22type%22%3A%22integration%22%2C%22protocol%22%3A%22storage%22%2C%22integrationSlug%22%3A%22upstash%22%2C%22productSlug%22%3A%22upstash-kv%22%7D%5D) |
| [`cloudflare/`](./cloudflare) | Cloudflare Workers | The Workers Paid plan, $5 a month. One secret, and its own address as a setting | [![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/agentfront/frontmcp-templates/tree/main/events/cloudflare) |

Each folder is a complete project with its own README, tests and license. You can copy one folder and forget the rest.

Both have the same MCP server and the same page. The Cloudflare version leaves out the shared chat, which visitors use on your credit.

## Run it on your computer

You need Node.js 24 or later.

```bash
npx degit agentfront/frontmcp-templates/events/vercel my-mcp-server
cd my-mcp-server
npm install
npm run dev
```

Open http://localhost:3000. The page shows every tool, and the MCP server is at http://localhost:3000/mcp.

## Read on

The [README of the project](./vercel/README.md) has the details:

- See which AI apps listen to events today
- Publish an event from your own backend
- Send a missed message again

The MCP server is in `mcp/`, in every version.

[All starters](../README.md) · [FrontMCP](https://frontmcp.dev)
