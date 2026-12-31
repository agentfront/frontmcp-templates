import { sourceOfGuide, sourceOfRules } from '@/lib/source';

import { BuildSteps } from './build-steps';
import { Catalog } from './catalog';

const RUN = `npx degit agentfront/frontmcp-templates/approvals/cloudflare my-mcp-server
cd my-mcp-server
npm install
npm run dev

# This page, on your computer: http://localhost:3000
# It shows the address of your MCP server`;

const REGISTER = `import { CancelTripTool } from './tools/cancel-trip';

// In @App, next to the others
tools: [FindTicketsTool, RefundTicketTool, GetRefundTool, CancelTripTool],`;

const TELL = `// In refund(), when a new question was saved
const outcome = await this.change(/* as before */);
const isNewQuestion = outcome.kind === 'waiting' && outcome.request.id === newId;
if (isNewQuestion) await tellSomeone(outcome.request);
return outcome;`;

const SITE = `"vars": { "SITE_URL": "https://your-app.your-name.workers.dev" },`;

const PASSWORD = `openssl rand -base64 24   # makes a good password. Keep it in your password manager

npx wrangler secret put APPROVER_PASSWORD`;

/** How to start working on the project: the commands, the limit, another tool, a message, and a password. */
export function Build() {
  return (
    <section id="build" aria-labelledby="build-title" className="border-y border-line bg-raised">
      <div className="page py-16 sm:py-24">
        <h2 id="build-title" className="title">
          Now open the code
          <span className="block">and make it yours</span>
        </h2>
        <p className="lead">The rules are one file, the tools are three. Change who is asked, when, and how they hear about it.</p>
        <BuildSteps
          files={{
            run: [
              {
                path: 'Terminal',
                code: RUN,
              },
            ],
            limit: [sourceOfRules()],
            tool: [sourceOfGuide('cancel-trip.ts', 'mcp/tools'), { path: 'mcp/server.ts', code: REGISTER }],
            tell: [sourceOfGuide('tell-someone.ts', 'desk'), { path: 'desk/refunds.ts', code: TELL }, { path: 'wrangler.jsonc', code: SITE }],
            password: [{ path: 'Terminal', code: PASSWORD }],
          }}
        />
        <Catalog />
      </div>
    </section>
  );
}
