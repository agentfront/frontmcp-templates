# Widgets

**Answers you can touch.** A theater. The answer to “which seats are free?” is a seat map in the chat. The person picks seats on it, the server decides who gets them, and the model knows what was picked.

![A small theater cut open, drawn from above, and beside it the seat map from the chat with two seats picked](./vercel/app/opengraph-image.png)

## Use it when

- Some answers are easier to see and choose on a page than in a text.
- A click in the chat should do something on your server.

## Try it

Ask your AI app, or the chat on the page:

- “Which seats are free on Friday?”
- “Find four seats together on Sunday, close to the stage.”
- “Can we sit closer to the aisle?”

| In the server | What it does |
| --- | --- |
| `find_shows`, `show_seats` | For the model. The second one answers with the seat map |
| `hold_seats`, `release_seats` | For the buttons of the seat map. A model does not get them |

## Choose where it runs

| Folder | Runs on | What it needs | |
| --- | --- | --- | --- |
| [`vercel/`](./vercel) | Vercel, in a Next.js app | An Upstash Redis store. The button adds it | [![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?project-name=frontmcp-widgets&repository-name=frontmcp-widgets&repository-url=https%3A%2F%2Fgithub.com%2Fagentfront%2Ffrontmcp-templates%2Ftree%2Fmain%2Fwidgets%2Fvercel&stores=%5B%7B%22type%22%3A%22integration%22%2C%22protocol%22%3A%22storage%22%2C%22integrationSlug%22%3A%22upstash%22%2C%22productSlug%22%3A%22upstash-kv%22%7D%5D) |
| [`cloudflare/`](./cloudflare) | Cloudflare Workers | The Workers Paid plan, $5 a month. Its store comes with the deployment | [![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/agentfront/frontmcp-templates/tree/main/widgets/cloudflare) |

Each folder is a complete project with its own README, tests and license. You can copy one folder and forget the rest.

Both have the same MCP server and the same page. The Cloudflare version leaves out the shared chat, which visitors use on your credit.

## Run it on your computer

You need Node.js 24 or later.

```bash
npx degit agentfront/frontmcp-templates/widgets/vercel my-mcp-server
cd my-mcp-server
npm install
npm run dev
```

Open http://localhost:3000. The page shows every tool, and the MCP server is at http://localhost:3000/mcp.

## Read on

The [README of the project](./vercel/README.md) has the details:

- Read how the widget, the model and the server talk
- Try seven ways to cheat
- See what to change before real use

The MCP server is in `mcp/`, in every version.

[All starters](../README.md) · [FrontMCP](https://frontmcp.dev)
