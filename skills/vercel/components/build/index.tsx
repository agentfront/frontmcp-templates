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

const MEASURE = `# The question of this page, 5 chats without the recipes and 5 with them
npm run measure

# A question for a skill of your own
npm run measure -- --ask "Bake a white bread for me, please." --chats 3`;

const PARTS = `import { OpenapiAdapter } from '@frontmcp/adapter-openapi';
import { CachePlugin } from '@frontmcp/plugin-cache';

@App({
  id: 'bakery',
  name: 'Bakery',
  tools: [OpenRecipeTool, MixDoughTool, FoldDoughTool, RestDoughTool, BakeTool],
  skills: recipes,
  // A tool with \`cache: { ttl: 60 }\` answers from the cache for a minute. Never use it on a tool that changes something
  plugins: [CachePlugin.init({ type: 'memory', keyByIdentity: false })],
  // Every operation of this API becomes a tool
  adapters: [OpenapiAdapter.init({ name: 'orders', url: 'https://api.example.com/openapi.json', baseUrl: 'https://api.example.com' })],
})
class BakeryApp {}`;

/** How to start working on the project: the commands, the recipes, the tools, measuring, plugins and adapters. */
export function Build() {
  const version = dependencies['@frontmcp/sdk'];
  return (
    <section id="build" aria-labelledby="build-title" className="border-y border-line bg-raised">
      <div className="page py-16 sm:py-24">
        <h2 id="build-title" className="title">
          Now open the code
          <span className="block">and write your own way down</span>
        </h2>
        <p className="lead">A skill is a folder with a Markdown file. These are the files that run this page.</p>
        <BuildSteps
          files={{
            run: [{ path: 'Terminal', code: RUN }],
            change: [sourceOf('skills/bake-croissants/SKILL.md'), sourceOf('skills/bake-croissants/references/oven.md')],
            own: [sourceOfGuide('skills/bake-white-bread/SKILL.md')],
            serve: [sourceOf('mcp/recipes.ts'), sourceOf('mcp/tools/open-recipe.ts')],
            show: [sourceOf('mcp/tools/bake.ts'), sourceOf('mcp/bread-page.ts')],
            measure: [{ path: 'Terminal', code: MEASURE }],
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
