import { readServerFile } from '@/lib/project-files';
import { sourceOfGuide } from '@/lib/source';

import { BuildSteps } from './build-steps';
import { Catalog } from './catalog';

const CHOSEN = `export const operations: Record<string, ToolTransform> = {
  findFreeRooms: { name: 'find_free_rooms', ui: freeRoomsWidget },
  getRoom: { name: 'get_room', description: 'What a room costs and what is in it.' },
  createBooking: { name: 'book_room', description: 'Book a room. Ask the guest to confirm first.' },
};`;

const WITH_KEY = `OpenapiAdapter.init({
  name: 'hotel',
  baseUrl: apiUrl,
  spec,
  // Sent to the API with every call. The model never sees it. For a bearer token, write jwt
  staticAuth: { apiKey: process.env.API_KEY },`;

const WITH_TOOL = `import { PlacesNearbyTool } from './tools/places-nearby';

@App({
  id: 'hotel',
  name: 'Hotel',
  tools: [PlacesNearbyTool],
  adapters: [`;

/** The part of `mcp/server.ts` that turns openapi.json into tools. */
function readApp(): string {
  const server = readServerFile('server.ts');
  return server.slice(server.indexOf('@App'), server.indexOf('let handler')).trim();
}

/** How to start working on the project: your API, your choice of operations, its key, and a tool beside them. */
export function Build() {
  return (
    <section id="build" aria-labelledby="build-title" className="border-y border-line bg-raised">
      <div className="page py-16 sm:py-24">
        <h2 id="build-title" className="title">
          Now open the code
          <span className="block">and bring your API</span>
        </h2>
        <p className="lead">The hotel is a sample. Two files stand between it and yours: openapi.json, and the list of what the model may see.</p>
        <BuildSteps
          files={{
            run: [
              {
                path: 'Terminal',
                code: `npx degit agentfront/frontmcp-templates/openapi/cloudflare my-api-mcp\ncd my-api-mcp\nnpm install\nnpm run dev\n\n# This page, on your computer: http://localhost:3000\n# Your MCP server:             http://localhost:3000/mcp`,
              },
            ],
            api: [
              { path: 'Terminal', code: 'curl -o openapi.json https://api.example.com/openapi.json' },
              { path: 'wrangler.jsonc', code: '"vars": { "API_URL": "https://api.example.com/v1" },' },
              { path: 'mcp/server.ts', code: readApp() },
            ],
            choose: [{ path: 'mcp/operations.ts', code: CHOSEN }],
            key: [
              { path: 'Terminal', code: '# For your Worker\nnpx wrangler secret put API_KEY\n\n# For your computer\necho "API_KEY=your-api-key" > .dev.vars' },
              { path: 'mcp/server.ts', code: WITH_KEY },
            ],
            tool: [sourceOfGuide('places-nearby.ts'), { path: 'mcp/server.ts', code: WITH_TOOL }],
          }}
        />
        <Catalog />
      </div>
    </section>
  );
}
