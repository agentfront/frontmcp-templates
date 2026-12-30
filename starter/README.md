# FrontMCP Starter

**Where's my order?** A small MCP server with one of everything: tools, a widget, a resource, a prompt and tests. The example is a shop, and the question is where a parcel is.

![A small town drawn from above: a question goes to an MCP server, and the answer moves a parcel from the shop to the front door](./vercel/app/opengraph-image.png)

## Use it when

- You start a new MCP server and want a base that works.
- You want to see how a tool, a widget, a resource and a prompt are written.

## Try it

Ask your AI app, or the chat on the page:

- “Where is order 1042?”
- “Which orders are late?”
- “What did Maya order, and when does it arrive?”

| In the server | What it does |
| --- | --- |
| `find_orders` | Lists the orders, also by what is late |
| `track_order` | Shows one order, as a widget where the app can draw one |

## Choose where it runs

| Folder | Runs on | What it needs | |
| --- | --- | --- | --- |
| [`vercel/`](./vercel) | Vercel, in a Next.js app | Nothing | [![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?project-name=frontmcp-starter&repository-name=frontmcp-starter&repository-url=https%3A%2F%2Fgithub.com%2Fagentfront%2Ffrontmcp-templates%2Ftree%2Fmain%2Fstarter%2Fvercel) |
| [`cloudflare/`](./cloudflare) | Cloudflare Workers | The Workers Paid plan, $5 a month | [![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/agentfront/frontmcp-templates/tree/main/starter/cloudflare) |
| [`node/`](./node) | Your own computer or server, or a container | Node.js 24, or Docker | |
| [`cli/`](./cli) | A terminal, as a command line program | Node.js 24 | |

Each folder is a complete project with its own README, tests and license. You can copy one folder and forget the rest.

All have the same MCP server. The Vercel and Cloudflare versions also have the page, and the Cloudflare version leaves out the shared chat, which visitors use on your credit. The Node version is the server alone, and the command line version has the same tools as commands.

## Run it on your computer

You need Node.js 24 or later.

```bash
npx degit agentfront/frontmcp-templates/starter/vercel my-mcp-server
cd my-mcp-server
npm install
npm run dev
```

Open http://localhost:3000. The page shows every tool, and the MCP server is at http://localhost:3000/mcp.

For another version, write its folder instead of `starter/vercel`, for example `starter/node`. Its own README says how to run it.

## Read on

The [README of the project](./vercel/README.md) has the details:

- Add a tool, a plugin or an adapter
- Turn on the shared chat
- Take the story off the page

The MCP server is in `mcp/`, in every version.

[All starters](../README.md) · [FrontMCP](https://frontmcp.dev)
