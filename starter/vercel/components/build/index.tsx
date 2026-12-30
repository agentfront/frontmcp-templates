import { REPOSITORY } from '@/lib/site';
import { sourceOfGuide } from '@/lib/source';
import { dependencies } from '@/package.json';

import { BuildSteps } from './build-steps';
import { Catalog } from './catalog';

const PLUGIN = `import { CachePlugin } from '@frontmcp/plugin-cache';

@App({
  id: 'orders',
  name: 'Orders',
  tools: [TrackOrderTool, FindOrdersTool],
  plugins: [CachePlugin.init({ type: 'memory', keyByIdentity: false })],
})
class OrdersApp {}`;

const CACHED_TOOL = `@Tool({
  name: 'find_orders',
  // Ask again within a minute, and the answer comes from the cache
  cache: { ttl: 60 },
})`;

const ADAPTER = `import { OpenapiAdapter } from '@frontmcp/adapter-openapi';

@App({
  id: 'shipping',
  name: 'Shipping',
  adapters: [
    OpenapiAdapter.init({
      name: 'shipping',
      url: 'https://api.example.com/openapi.json',
      baseUrl: 'https://api.example.com',
      // The API gets the key, and the model never sees it. For a bearer token, write jwt
      staticAuth: { apiKey: process.env.SHIPPING_API_KEY },
    }),
  ],
})
class ShippingApp {}

// Then add it: apps: [OrdersApp, ShippingApp]`;

/** How to start working on the project: the commands, the first tools, a plugin and an adapter. */
export function Build() {
  const version = dependencies['@frontmcp/sdk'];
  const register = (tool: string, file: string) => ({
    path: 'mcp/server.ts',
    code: `import { ${tool} } from './tools/${file}';\n\n// In @App, next to the others\ntools: [TrackOrderTool, FindOrdersTool, ${tool}],`,
  });

  return (
    <section id="build" aria-labelledby="build-title" className="border-y border-line bg-raised">
      <div className="page py-16 sm:py-24">
        <h2 id="build-title" className="title">
          Now open the code
          <span className="block">and make it yours</span>
        </h2>
        <p className="lead">The server is a few small files in the mcp folder. Add one, and it shows up on this page and in every chat.</p>
        <BuildSteps
          files={{
            run: [
              {
                path: 'Terminal',
                code: `npx create-next-app@latest my-mcp-server --example ${REPOSITORY}\ncd my-mcp-server\nnpm run dev\n\n# This page, on your computer: http://localhost:3000\n# Your MCP server:             http://localhost:3000/mcp`,
              },
            ],
            first: [sourceOfGuide('cancel-order.ts'), register('CancelOrderTool', 'cancel-order')],
            second: [sourceOfGuide('count-orders.ts'), register('CountOrdersTool', 'count-orders')],
            plugin: [
              { path: 'Terminal', code: `npm install @frontmcp/plugin-cache@${version}` },
              { path: 'mcp/server.ts', code: PLUGIN },
              { path: 'mcp/tools/find-orders.ts', code: CACHED_TOOL },
            ],
            adapter: [
              { path: 'Terminal', code: `npm install @frontmcp/adapter-openapi@${version}` },
              { path: 'mcp/server.ts', code: ADAPTER },
            ],
          }}
        />
        <Catalog />
      </div>
    </section>
  );
}
