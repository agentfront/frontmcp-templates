import { returnAddress } from '@/house/site-address';
import { REPOSITORY } from '@/lib/site';
import { sourceOf, sourceOfGuide } from '@/lib/source';

import { BuildSteps } from './build-steps';
import { Catalog } from './catalog';

const RUN = `npx create-next-app@latest my-mcp-server --example ${REPOSITORY}
cd my-mcp-server
npm run dev

# This page, on your computer: http://localhost:3000
# It shows the address of your MCP server`;

const REGISTER = `import { GetMyParcelsTool } from './tools/get-my-parcels';

// In @App, next to the others
tools: [GetMyMailTool, GetLaundryDayTool, FindFullMailboxesTool, GetMyParcelsTool],`;

const SETTINGS = `# From your provider, after you made an app there
npx vercel env add SIGN_IN_PROVIDER production       # such as https://login.example.com
npx vercel env add SIGN_IN_CLIENT_ID production
npx vercel env add SIGN_IN_CLIENT_SECRET production
npx vercel --prod`;

/** How to start working on the project: the commands, who asks, a hidden tool, a tool of your own, your people, and your sign-in. */
export function Build() {
  return (
    <section id="build" aria-labelledby="build-title" className="border-y border-line">
      <div className="page py-16 sm:py-24">
        <h2 id="build-title" className="title">
          Now open the code
          <span className="block">and let your own people in</span>
        </h2>
        <p className="lead">These are the files that run this page. The rule behind all of them: what somebody asks comes from the model, and who asks comes from the key.</p>
        <BuildSteps
          files={{
            run: [{ path: 'Terminal', code: RUN }],
            who: [sourceOf('mcp/tools/get-my-mail.ts'), sourceOf('mcp/house-tool.ts'), sourceOf('house/who-asks.ts')],
            rule: [sourceOf('mcp/tools/find-full-mailboxes.ts'), sourceOf('mcp/server.ts')],
            tool: [sourceOfGuide('get-my-parcels.ts', 'mcp/tools/get-my-parcels.ts'), { path: 'mcp/server.ts', code: REGISTER }],
            people: [sourceOf('house/residents.ts')],
            provider: [{ path: 'The return address to enter at your provider', code: returnAddress() }, { path: 'Terminal', code: SETTINGS }, sourceOf('mcp/sign-in.ts')],
          }}
        />
        <Catalog />
      </div>
    </section>
  );
}
