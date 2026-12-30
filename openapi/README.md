# OpenAPI to MCP

**Your API, now in every AI chat.** You have an OpenAPI file. FrontMCP makes a tool of each operation you choose, checks every input against the file, and calls your API. It starts with a sample API of a small hotel, so you can try it first.

![A crane carries crates named after API operations from a hotel, your API, to an MCP server](./vercel/app/opengraph-image.png)

## Use it when

- You have an API with an OpenAPI file.
- A model may use some of its operations, but not all.

## Try it

Ask your AI app, or the chat on the page:

- “Any room on Friday?”
- “Which room for two has a bath, and is it free on Sunday?”
- “Cancel booking B-204”

| In the server | What it does |
| --- | --- |
| One tool for each operation in `mcp/operations.ts` | An operation that is not in the list does not exist for the model |

## Choose where it runs

| Folder | Runs on | What it needs | |
| --- | --- | --- | --- |
| [`vercel/`](./vercel) | Vercel, in a Next.js app | Nothing | [![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?project-name=frontmcp-openapi&repository-name=frontmcp-openapi&repository-url=https%3A%2F%2Fgithub.com%2Fagentfront%2Ffrontmcp-templates%2Ftree%2Fmain%2Fopenapi%2Fvercel) |
| [`cloudflare/`](./cloudflare) | Cloudflare Workers | The Workers Paid plan, $5 a month | [![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/agentfront/frontmcp-templates/tree/main/openapi/cloudflare) |
| [`node/`](./node) | Your own computer or server, or a container | Node.js 24, or Docker | |

Each folder is a complete project with its own README, tests and license. You can copy one folder and forget the rest.

All have the same MCP server. The Vercel and Cloudflare versions also have the page, and the Cloudflare version leaves out the shared chat, which visitors use on your credit. The Node version is the server alone.

## Run it on your computer

You need Node.js 24 or later.

```bash
npx degit agentfront/frontmcp-templates/openapi/vercel my-mcp-server
cd my-mcp-server
npm install
npm run dev
```

Open http://localhost:3000. The page shows every tool, and the MCP server is at http://localhost:3000/mcp.

For another version, write its folder instead of `openapi/vercel`, for example `openapi/node`. Its own README says how to run it.

## Read on

The [README of the project](./vercel/README.md) has the details:

- Bring your own API and its key
- Choose the operations
- Delete the sample API

The MCP server is in `mcp/`, in every version.

[All starters](../README.md) · [FrontMCP](https://frontmcp.dev)
