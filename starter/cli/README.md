# FrontMCP Starter as a command line program

The tools of an MCP server as commands for your terminal and your scripts. The same program is also an MCP server for the AI apps on your computer. It is built with [FrontMCP](https://frontmcp.dev).

- **Two tools.** `track_order` shows one order, and `find_orders` lists them. The orders are sample data in `mcp/orders.ts`.
- **A resource and a prompt**, so you can see how both are written.

## Build it

You need Node.js 24 or later.

```bash
npm install
npm run build
```

The program is `dist/cli/frontmcp-starter`. It needs the packages in `node_modules`, so keep it in this folder, or install it as below.

## Use it

```bash
./dist/cli/frontmcp-starter track-order --id 1042
./dist/cli/frontmcp-starter find-orders --late
./dist/cli/frontmcp-starter --help
```

Each tool is a command, with its inputs as options. A command prints the answer of the tool as JSON on one line. When something goes wrong, it prints the reason, and the exit code is 1, or 2 for a wrong option or input.

With FrontMCP 2.0.0-rc.3, a yes/no option that you leave out counts as no. So `find-orders` lists only the orders on time, and `find-orders --late` lists the late ones.

For a script, `--output json` prints the whole result, with the answer in `structuredContent`:

```bash
./dist/cli/frontmcp-starter track-order --id 1042 --output json
```

## Install it

```bash
npm pack
npm install --global ./frontmcp-starter-1.0.0.tgz
frontmcp-starter track-order --id 1042
```

This copies the built program with the packages it needs, and works from every folder. To take it away again, run `npm uninstall --global frontmcp-starter`.

## Use it as an MCP server

An AI app on your computer can start the program itself. For Claude Code, after you installed it:

```bash
claude mcp add my-orders -- frontmcp-starter serve --stdio
```

Without `--stdio`, `frontmcp-starter serve` answers at http://localhost:3000/mcp. Set another port with `--port`.

## Add a tool

Create `mcp/tools/cancel-order.ts`:

```ts
import { Tool, ToolContext, z } from '@frontmcp/sdk';

import { orders } from '@/mcp/orders';

@Tool({
  name: 'cancel_order',
  description: 'Cancel an order. Use it only when the customer asks for it.',
  inputSchema: { id: z.string().describe('Order number, four digits') },
  annotations: { destructiveHint: true },
})
export class CancelOrderTool extends ToolContext {
  async execute({ id }: { id: string }) {
    const order = orders.find((candidate) => candidate.id === id);
    if (!order) this.fail(`There is no order ${id}. Call find_orders to see the orders there are.`);
    // Cancel it in your own system here
    return `Order ${id} is cancelled. ${order.customer} gets the money back.`;
  }
}
```

Import `CancelOrderTool` in `mcp/server.ts`, and add it to `tools`. Build the program again, and it has the command `cancel-order`.

## Test it

```bash
npm test             # the code of the tools
npm run test:e2e     # the built program, as you would run it
```

## Where things are

| Path | What it holds |
| --- | --- |
| `mcp/` | The tools, the resource, the prompt and the sample data |
| `src/main.ts` | Where the build starts |
| `art/` | The drawings of the widget, which AI apps show and the terminal doesn't |
| `tests/` | Tests for the code, and in `tests/e2e/` for the built program |

## License

MIT
