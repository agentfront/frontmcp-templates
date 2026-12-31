# Approvals

**Your AI asks. You decide.** The refund desk of a small railway. Small refunds are paid at once. A large one waits until a person says yes, and the yes counts for exactly that request.

![A small railway drawn from above: a train full of coins from an AI chat stands at a red signal, where a person is asked for a yes or a no](./vercel/app/opengraph-image.png)

## Use it when

- A tool pays, deletes or sends something.
- A mistake would be expensive.

## Try it

Ask your AI app, or the chat on the page:

- “Ada Holm’s train was 70 minutes late. Refund her ticket.”
- “Tom Reed had no bed on the night train. Give him all of it back.”
- “What was refunded so far?”

| In the server | What it does |
| --- | --- |
| `find_tickets` | Reads the tickets |
| `refund_ticket` | Pays up to €50 at once, and holds everything above |
| `get_refund` | Says what became of a request |

## Choose where it runs

| Folder | Runs on | What it needs | |
| --- | --- | --- | --- |
| [`vercel/`](./vercel) | Vercel, in a Next.js app | An Upstash Redis store. The button adds it | [![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?project-name=frontmcp-approvals&repository-name=frontmcp-approvals&repository-url=https%3A%2F%2Fgithub.com%2Fagentfront%2Ffrontmcp-templates%2Ftree%2Fmain%2Fapprovals%2Fvercel&stores=%5B%7B%22type%22%3A%22integration%22%2C%22protocol%22%3A%22storage%22%2C%22integrationSlug%22%3A%22upstash%22%2C%22productSlug%22%3A%22upstash-kv%22%7D%5D) |
| [`cloudflare/`](./cloudflare) | Cloudflare Workers | The Workers Paid plan, $5 a month. Its store comes with the deployment | [![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/agentfront/frontmcp-templates/tree/main/approvals/cloudflare) |

Each folder is a complete project with its own README, tests and license. You can copy one folder and forget the rest.

Both have the same MCP server and the same page. The Cloudflare version leaves out the shared chat, which visitors use on your credit.

## Run it on your computer

You need Node.js 24 or later.

```bash
npx degit agentfront/frontmcp-templates/approvals/vercel my-mcp-server
cd my-mcp-server
npm install
npm run dev
```

Open http://localhost:3000. The page shows every tool, and the MCP server is at http://localhost:3000/mcp.

## Read on

The [README of the project](./vercel/README.md) has the details:

- Read how a yes works, and what it can’t do
- Put the desk behind a password
- Change the limit

The MCP server is in `mcp/`, in every version.

[All starters](../README.md) · [FrontMCP](https://frontmcp.dev)
