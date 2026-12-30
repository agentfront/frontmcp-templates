import { REPOSITORY } from '@/lib/site';
import { sourceOf, sourceOfGuide } from '@/lib/source';
import { dependencies } from '@/package.json';

import { BuildSteps } from './build-steps';
import { Catalog } from './catalog';

const RUN = `npx create-next-app@latest my-mcp-server --example ${REPOSITORY}
cd my-mcp-server
npm run dev

# This page, on your computer: http://localhost:3000
# Your MCP server:             http://localhost:3000/mcp`;

const REGISTER = `import { ShowPosterTool } from './tools/show-poster';

// In @App, next to the others
tools: [FindShowsTool, ShowSeatsTool, HoldSeatsTool, ReleaseSeatsTool, ShowPosterTool],`;

const PARTS = `import { OpenapiAdapter } from '@frontmcp/adapter-openapi';
import { CachePlugin } from '@frontmcp/plugin-cache';

@App({
  id: 'theater',
  name: 'Theater',
  tools: [FindShowsTool, ShowSeatsTool, HoldSeatsTool, ReleaseSeatsTool],
  // A tool with \`cache: { ttl: 60 }\` answers from the cache for a minute. Never use it on a tool that holds something
  plugins: [CachePlugin.init({ type: 'memory', keyByIdentity: false })],
  // Every operation of this API becomes a tool
  adapters: [OpenapiAdapter.init({ name: 'parking', url: 'https://api.example.com/openapi.json', baseUrl: 'https://api.example.com' })],
})
class TheaterApp {}`;

/** How to start working on the project: the commands, both kinds of answers, the page, a widget of your own, plugins and adapters. */
export function Build() {
  const version = dependencies['@frontmcp/sdk'];
  return (
    <section id="build" aria-labelledby="build-title" className="border-y border-line bg-raised">
      <div className="page py-16 sm:py-24">
        <h2 id="build-title" className="title">
          Now open the code
          <span className="block">and send your own page</span>
        </h2>
        <p className="lead">A widget is one React file next to its tool. These are the files that run this page.</p>
        <BuildSteps
          files={{
            run: [{ path: 'Terminal', code: RUN }],
            words: [sourceOf('mcp/tools/find-shows.ts')],
            page: [sourceOf('mcp/tools/show-seats.ts')],
            look: [sourceOf('mcp/widgets/seat-map.widget.tsx'), sourceOf('mcp/widgets/seat-map.styles.ts')],
            ask: [sourceOf('mcp/tools/hold-seats.ts'), sourceOf('theater/box-office.ts')],
            own: [
              sourceOfGuide('show-poster.ts', 'mcp/tools/show-poster.ts'),
              sourceOfGuide('poster.widget.tsx', 'mcp/widgets/poster.widget.tsx'),
              { path: 'mcp/server.ts', code: REGISTER },
            ],
            parts: [
              { path: 'Terminal', code: `npm install @frontmcp/plugin-cache@${version} @frontmcp/adapter-openapi@${version}` },
              { path: 'mcp/server.ts', code: PARTS },
            ],
          }}
        />
        <Catalog />
      </div>
    </section>
  );
}
