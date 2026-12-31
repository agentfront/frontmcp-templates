# Long tasks

**Ask now. Come back later.** An observatory that takes a picture from 12 exposures. The tool answers at once, the work goes on after the chat is closed, and it survives a crash or a new deployment.

![An observatory at night, drawn from above, and beside it a picture of a galaxy after 7 of 12 exposures](./vercel/app/opengraph-image.png)

## Use it when

- The work takes longer than a chat waits.
- The work may have to ask a person in the middle.

## Try it

Ask your AI app, or the chat on the page:

- “Take a picture of the Sombrero Galaxy.”
- “How is my picture?”
- “What do you see on it?”

| In the server | What it does |
| --- | --- |
| `take_picture` | Starts the work and answers with an id |
| `get_picture`, `answer_question`, `cancel_picture` | Look at it, answer its question, stop it |
| `watch_picture` | For the page in the chat, which follows the work by itself |

## Choose where it runs

| Folder | Runs on | What it needs | |
| --- | --- | --- | --- |
| [`vercel/`](./vercel) | Vercel, in a Next.js app | Nothing | [![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?project-name=frontmcp-long-tasks&repository-name=frontmcp-long-tasks&repository-url=https%3A%2F%2Fgithub.com%2Fagentfront%2Ffrontmcp-templates%2Ftree%2Fmain%2Flong-tasks%2Fvercel) |
| [`cloudflare/`](./cloudflare) | Cloudflare Workers | The Workers Paid plan, $5 a month. Nothing to fill in | [![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/agentfront/frontmcp-templates/tree/main/long-tasks/cloudflare) |

Each folder is a complete project with its own README, tests and license. You can copy one folder and forget the rest.

Both have the same MCP server and the same page. The Cloudflare version leaves out the shared chat, which visitors use on your credit.

## Run it on your computer

You need Node.js 24 or later.

```bash
npx degit agentfront/frontmcp-templates/long-tasks/vercel my-mcp-server
cd my-mcp-server
npm install
npm run dev
```

Open http://localhost:3000. The page shows every tool, and the MCP server is at http://localhost:3000/mcp.

## Read on

The [README of the project](./vercel/README.md) has the details:

- See what it costs, and its limits
- Stop the server in the middle and start it again
- Put your own work in the workflow

The MCP server is in `mcp/`, in every version.

[All starters](../README.md) · [FrontMCP](https://frontmcp.dev)
