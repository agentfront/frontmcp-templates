# Code Mode

**41 tools. One script.** A farm with 41 tools. The model does not read them all: it searches for what it needs, then sends one script that calls the tools in a sandbox on your server.

![A farm drawn from above: a drone brings one script from an AI chat to the server, and lines run from the server to twelve fields](./vercel/app/opengraph-image.png)

## Use it when

- Your server has many tools, or tools with long answers.
- One question takes many calls.

## Try it

Ask your AI app, or the chat on the page:

- “Which fields need water tonight?”
- “Can we deliver what we promised to our buyers?”
- “Who works on Thursday, and which machines are free?”

| In the server | What it does |
| --- | --- |
| `codecall.search`, `codecall.describe`, `codecall.execute` | Find a tool, read how it is called, and run a script that calls many |
| 40 tools that read, and `start_watering` | The farm itself, behind Code Mode |

## Choose where it runs

| Folder | Runs on | What it needs | |
| --- | --- | --- | --- |
| [`vercel/`](./vercel) | Vercel, in a Next.js app | Nothing | [![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?project-name=frontmcp-code-mode&repository-name=frontmcp-code-mode&repository-url=https%3A%2F%2Fgithub.com%2Fagentfront%2Ffrontmcp-templates%2Ftree%2Fmain%2Fcode-mode%2Fvercel) |
| [`cloudflare/`](./cloudflare) | Cloudflare Workers | The Workers Paid plan, $5 a month | [![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/agentfront/frontmcp-templates/tree/main/code-mode/cloudflare) |
| [`node/`](./node) | Your own computer or server, or a container | Node.js 24, or Docker | |

Each folder is a complete project with its own README, tests and license. You can copy one folder and forget the rest.

All have the same MCP server. The Vercel and Cloudflare versions also have the page, and the Cloudflare version leaves out the shared chat, which visitors use on your credit. The Node version is the server alone.

## Run it on your computer

You need Node.js 24 or later.

```bash
npx degit agentfront/frontmcp-templates/code-mode/vercel my-mcp-server
cd my-mcp-server
npm install
npm run dev
```

Open http://localhost:3000. The page shows every tool, and the MCP server is at http://localhost:3000/mcp.

For another version, write its folder instead of `code-mode/vercel`, for example `code-mode/node`. Its own README says how to run it.

## Read on

The [README of the project](./vercel/README.md) has the details:

- See the measured numbers, and when Code Mode is not worth it
- Add your own tools
- Set the limits of a script

The MCP server is in `mcp/`, in every version.

[All starters](../README.md) · [FrontMCP](https://frontmcp.dev)
