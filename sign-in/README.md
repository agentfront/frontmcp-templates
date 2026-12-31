# Sign-in

**Same question. Your answer.** An apartment house. Three people ask what is in their mailbox, and each gets their own answer. Who asks comes from the sign-in, never from the model.

![An apartment house cut open, drawn from above: Mia and Theo ask what is in their mailbox, and the light is on in their own rooms only](./vercel/app/opengraph-image.png)

## Use it when

- The data belongs to people, and nobody may see somebody else’s.
- Some tools are for some people only.

## Try it

Ask your AI app, or the chat on the page:

- “What’s in my mailbox?”
- “When is my laundry time on Friday?”
- “Is there a letter for apartment 4?”

| In the server | What it does |
| --- | --- |
| `get_my_mail`, `get_laundry_day` | For everybody who lives in the house |
| `find_full_mailboxes` | For the caretaker. Nobody else sees that it exists |

## Choose where it runs

| Folder | Runs on | What it needs | |
| --- | --- | --- | --- |
| [`vercel/`](./vercel) | Vercel, in a Next.js app | One secret and an Upstash Redis store. The button asks for the one and adds the other | [![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?project-name=frontmcp-sign-in&repository-name=frontmcp-sign-in&repository-url=https%3A%2F%2Fgithub.com%2Fagentfront%2Ffrontmcp-templates%2Ftree%2Fmain%2Fsign-in%2Fvercel&env=JWT_SECRET&envDescription=At%20least%2032%20random%20characters%2C%20for%20example%20from%3A%20openssl%20rand%20-hex%2032&stores=%5B%7B%22type%22%3A%22integration%22%2C%22protocol%22%3A%22storage%22%2C%22integrationSlug%22%3A%22upstash%22%2C%22productSlug%22%3A%22upstash-kv%22%7D%5D) |
| [`cloudflare/`](./cloudflare) | Cloudflare Workers | The Workers Paid plan, $5 a month. One secret, and its own address as a setting | [![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/agentfront/frontmcp-templates/tree/main/sign-in/cloudflare) |

Each folder is a complete project with its own README, tests and license. You can copy one folder and forget the rest.

Both have the same MCP server and the same page. The Cloudflare version leaves out the shared chat, which visitors use on your credit.

## Run it on your computer

You need Node.js 24 or later.

```bash
npx degit agentfront/frontmcp-templates/sign-in/vercel my-mcp-server
cd my-mcp-server
npm install
npm run dev
```

Open http://localhost:3000. The page shows every tool, and the MCP server is at http://localhost:3000/mcp.

## Read on

The [README of the project](./vercel/README.md) has the details:

- Use your own sign-in. **It starts as a demo without passwords**
- Hide a tool from everybody but one role
- Try six ways to break in

The MCP server is in `mcp/`, in every version.

[All starters](../README.md) · [FrontMCP](https://frontmcp.dev)
