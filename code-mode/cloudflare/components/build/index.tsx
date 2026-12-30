import { questions } from '@/lib/questions';
import { sourceOfGuide, sourceOfServer } from '@/lib/source';

import { BuildSteps } from './build-steps';
import { Catalog } from './catalog';

const REGISTER = `import { CountHivesTool } from './count-hives';

export const tools = [
  CountHivesTool,
  ...fieldsTools,
  // and the rest, as before
];`;

const ONLY_READING = `// Scripts only call tools that say they read
includeTools: (tool) => tool.annotations?.readOnlyHint === true,`;

/** How to start working on the project: the commands, a tool, a script, and what scripts may do. */
export function Build() {
  return (
    <section id="build" aria-labelledby="build-title" className="border-y border-line bg-raised">
      <div className="page py-16 sm:py-24">
        <h2 id="build-title" className="title">
          Now open the code
          <span className="block">and make it yours</span>
        </h2>
        <p className="lead">Write your tools as usual. Code Mode is one plugin and one file of limits on top of them.</p>
        <BuildSteps
          files={{
            run: [
              {
                path: 'Terminal',
                code: `npx degit agentfront/frontmcp-templates/code-mode/cloudflare my-mcp-server\ncd my-mcp-server\nnpm install\nnpm run dev\n\n# This page, on your computer: http://localhost:3000\n# Your MCP server:             http://localhost:3000/mcp`,
              },
            ],
            tool: [sourceOfGuide('count-hives.ts'), { path: 'mcp/tools/index.ts', code: REGISTER }],
            script: [{ path: 'What codecall.execute gets', code: questions[0]!.script }],
            choose: [sourceOfServer('tools/start-watering.ts'), { path: 'mcp/script-limits.ts', code: ONLY_READING }],
            limits: [sourceOfServer('script-limits.ts')],
          }}
        />
        <Catalog />
      </div>
    </section>
  );
}
