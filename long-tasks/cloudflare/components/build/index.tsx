import { sourceOf, sourceOfGuide } from '@/lib/source';
import { dependencies } from '@/package.json';

import { BuildSteps } from './build-steps';
import { Catalog } from './catalog';

const RUN = `npx degit agentfront/frontmcp-templates/long-tasks/cloudflare my-mcp-server
cd my-mcp-server
npm install
npm run dev

# This page, on your computer: http://localhost:3000
# Your MCP server:             http://localhost:3000/mcp`;

const REGISTER = `import { GetReportTool, StartReportTool } from './tools/reports';

// In @App, next to the others
tools: [TakePictureTool, GetPictureTool, AnswerQuestionTool, CancelPictureTool, WatchPictureTool, StartReportTool, GetReportTool],`;

const WORKER = `export { WriteReport } from './workflows/write-report';`;

const BINDING = `"workflows": [
  { "name": "frontmcp-long-tasks", "binding": "TAKE_PICTURE", "class_name": "TakePicture" },
  { "name": "frontmcp-reports", "binding": "WRITE_REPORT", "class_name": "WriteReport" }
],`;

const PARTS = `import { OpenapiAdapter } from '@frontmcp/adapter-openapi';
import { CachePlugin } from '@frontmcp/plugin-cache';

@App({
  id: 'observatory',
  name: 'Observatory',
  tools: [TakePictureTool, GetPictureTool, AnswerQuestionTool, CancelPictureTool, WatchPictureTool],
  // A tool with \`cache: { ttl: 60 }\` answers from the cache for a minute. Never use it on a tool that starts something
  plugins: [CachePlugin.init({ type: 'memory', keyByIdentity: false })],
  // Every operation of this API becomes a tool
  adapters: [OpenapiAdapter.init({ name: 'weather', url: 'https://api.example.com/openapi.json', baseUrl: 'https://api.example.com' })],
})
class ObservatoryApp {}`;

/** How to start working on the project: the commands, the tools, the work, the question, a long task of your own, plugins and adapters. */
export function Build() {
  const version = dependencies['@frontmcp/sdk'];
  return (
    <section id="build" aria-labelledby="build-title" className="border-y border-line bg-raised">
      <div className="page py-16 sm:py-24">
        <h2 id="build-title" className="title">
          Now open the code
          <span className="block">and start your own work</span>
        </h2>
        <p className="lead">The work is one function with a few steps. These are the files that run this page.</p>
        <BuildSteps
          files={{
            run: [{ path: 'Terminal', code: RUN }],
            start: [sourceOf('mcp/tools/take-picture.ts'), sourceOf('observatory/pictures.ts')],
            work: [sourceOf('workflows/take-picture.ts')],
            show: [sourceOf('mcp/tools/get-picture.ts'), sourceOf('mcp/widgets/picture.widget.tsx'), sourceOf('mcp/tools/watch-picture.ts')],
            ask: [sourceOf('mcp/tools/answer-question.ts')],
            own: [
              sourceOfGuide('workflows/write-report.ts'),
              sourceOfGuide('mcp/tools/reports.ts'),
              { path: 'mcp/server.ts', code: REGISTER },
              { path: 'worker.ts', code: WORKER },
              { path: 'wrangler.jsonc', code: BINDING },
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
