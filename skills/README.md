# Skills

**The model knows how to bake. It doesn’t know your oven.** A bakery with four kitchen tools and two recipes. A skill is a folder with a Markdown file: you write down once how your team does something, and every AI app that calls the server can work that way.

![A bakery cut open, drawn from above, and beside it a golden croissant baked with the recipe and a dark one baked without it](./vercel/app/opengraph-image.png)

## Use it when

- The tools are there, but your order, your numbers or your rules are special.
- You want the same good result every time.

## Try it

Ask your AI app, or the chat on the page:

- “Bake a batch of croissants for me, please.”
- “Bake croissants for me, please. I like them darker than usual.”
- “Bake a rye bread for me, please.”

| In the server | What it does |
| --- | --- |
| `mix_dough`, `fold_dough`, `rest_dough`, `bake` | The kitchen. The tools say what a baker would see, never what is right |
| `open_recipe` | The recipes, for apps and models that only know tools |

## Choose where it runs

| Folder | Runs on | What it needs | |
| --- | --- | --- | --- |
| [`vercel/`](./vercel) | Vercel, in a Next.js app | Nothing | [![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?project-name=frontmcp-skills&repository-name=frontmcp-skills&repository-url=https%3A%2F%2Fgithub.com%2Fagentfront%2Ffrontmcp-templates%2Ftree%2Fmain%2Fskills%2Fvercel) |
| [`cloudflare/`](./cloudflare) | Cloudflare Workers | The Workers Paid plan, $5 a month | [![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/agentfront/frontmcp-templates/tree/main/skills/cloudflare) |

Each folder is a complete project with its own README, tests and license. You can copy one folder and forget the rest.

Both have the same MCP server and the same page. The Cloudflare version leaves out the shared chat, which visitors use on your credit.

## Run it on your computer

You need Node.js 24 or later.

```bash
npx degit agentfront/frontmcp-templates/skills/vercel my-mcp-server
cd my-mcp-server
npm install
npm run dev
```

Open http://localhost:3000. The page shows every tool, and the MCP server is at http://localhost:3000/mcp.

## Read on

The [README of the project](./vercel/README.md) has the details:

- Read when to write a skill, and when one line is enough
- Measure your own skill with real models
- Keep skills safe

The MCP server is in `mcp/`, in every version.

[All starters](../README.md) · [FrontMCP](https://frontmcp.dev)
