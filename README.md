# FrontMCP starters

Nine small MCP servers to start from, built with [FrontMCP](https://frontmcp.dev). Each one shows one idea with a small world you can play with, and has a page where you can call every tool.

| Starter | Take it to | Runs on | Try it live |
| --- | --- | --- | --- |
| [**FrontMCP Starter**](./starter) | Start a new MCP server | [Vercel](./starter/vercel) · [Cloudflare](./starter/cloudflare) · [Node.js](./starter/node) · [Command line](./starter/cli) | [on Vercel](https://frontmcp-starter.vercel.app) · [on Cloudflare](https://frontmcp-starter.davidmantoon.workers.dev) |
| [**OpenAPI to MCP**](./openapi) | Use an API you already have | [Vercel](./openapi/vercel) · [Cloudflare](./openapi/cloudflare) · [Node.js](./openapi/node) | [on Vercel](https://frontmcp-openapi.vercel.app) · [on Cloudflare](https://frontmcp-openapi.davidmantoon.workers.dev) |
| [**Code Mode**](./code-mode) | Answer questions that take many calls | [Vercel](./code-mode/vercel) · [Cloudflare](./code-mode/cloudflare) · [Node.js](./code-mode/node) | [on Vercel](https://frontmcp-code-mode.vercel.app) · [on Cloudflare](https://frontmcp-code-mode.davidmantoon.workers.dev) |
| [**Approvals**](./approvals) | Let a person say yes first | [Vercel](./approvals/vercel) · [Cloudflare](./approvals/cloudflare) | [on Vercel](https://frontmcp-approvals.vercel.app) · [on Cloudflare](https://frontmcp-approvals.davidmantoon.workers.dev) |
| [**Events**](./events) | Tell the chat when something happens | [Vercel](./events/vercel) · [Cloudflare](./events/cloudflare) | [on Vercel](https://frontmcp-events.vercel.app) · [on Cloudflare](https://frontmcp-events.davidmantoon.workers.dev) |
| [**Sign-in**](./sign-in) | Give each person their own answer | [Vercel](./sign-in/vercel) · [Cloudflare](./sign-in/cloudflare) | [on Vercel](https://frontmcp-sign-in.vercel.app) · [on Cloudflare](https://frontmcp-sign-in.davidmantoon.workers.dev) |
| [**Widgets**](./widgets) | Let people click on the answer | [Vercel](./widgets/vercel) · [Cloudflare](./widgets/cloudflare) | [on Vercel](https://frontmcp-widgets.vercel.app) · [on Cloudflare](https://frontmcp-widgets.davidmantoon.workers.dev) |
| [**Long tasks**](./long-tasks) | Do work that takes minutes | [Vercel](./long-tasks/vercel) · [Cloudflare](./long-tasks/cloudflare) | [on Vercel](https://frontmcp-long-tasks.vercel.app) · [on Cloudflare](https://frontmcp-long-tasks.davidmantoon.workers.dev) |
| [**Skills**](./skills) | Show the model how you do it | [Vercel](./skills/vercel) · [Cloudflare](./skills/cloudflare) | [on Vercel](https://frontmcp-skills.vercel.app) · [on Cloudflare](https://frontmcp-skills.davidmantoon.workers.dev) |

New to MCP servers? Take the [FrontMCP Starter](./starter).

## How this repository is built

```
starter/
  README.md      what it shows, what to ask, where it can run
  vercel/        a complete project for Vercel
  cloudflare/    a complete project for Cloudflare Workers
  node/          the MCP server alone, for your own computer or a container
  cli/           the same tools as a command line program
openapi/
  …
scripts/         for people who work on this repository
```

Every folder inside a starter is a project of its own, because the deploy buttons copy one folder. So take the folder of your platform and leave the rest.

## Start one

```bash
npx degit agentfront/frontmcp-templates/starter/vercel my-mcp-server
cd my-mcp-server
npm install
npm run dev
```

Open http://localhost:3000, and add http://localhost:3000/mcp to an AI app on your computer. To use it in ChatGPT or Claude on the web, deploy it: the README of each starter has a button.

## Work on this repository

- **The Vercel version is the original.** `scripts/platforms.mjs` writes the other versions from it, so don’t change a `cloudflare/`, `node/` or `cli/` folder by hand. What is different there is in the folder of the same name in `scripts/`.
- **Test one starter, or all of them,** from a clean copy, as somebody who just downloaded it:

```bash
node scripts/platforms.mjs --check
node scripts/check.mjs <starter> <vercel|cloudflare|node|cli>
node scripts/check-all.mjs
```

Each project is installed, type checked, tested and built. Then its page is opened in a real browser, or its server or program is called. A `node/` project is tested once more in its Docker image, where Docker runs. With `--frontmcp <version>`, or a folder with packed packages, it is tested with another FrontMCP than the one it names.

### How the starters stay up to date

| When | What happens |
| --- | --- |
| A pull request here is ready for review | Every starter is tested. Drafts are not, to save time |
| Before a release of FrontMCP | Run the workflow “Check the starters” with the branch of the release. It builds that branch and tests every starter with it, before anything is published |
| After a release | “Update the starters” finds the new version within a day, moves every starter to it, opens a pull request and tests it with the published packages |
| Every Monday | The same for all other packages, so their repairs get in too |

## License

MIT. Each project has a copy of the license.
