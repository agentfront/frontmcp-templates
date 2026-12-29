import { REPOSITORY } from '@/lib/site';
import { sourceOfEvent, sourceOfGuide, sourceOfPublish } from '@/lib/source';

import { BuildSteps } from './build-steps';
import { Catalog } from './catalog';

const RUN = `npx create-next-app@latest my-mcp-server --example ${REPOSITORY}
cd my-mcp-server
npm run dev

# This page, on your computer: http://localhost:3000
# It shows the address of your MCP server`;

const REGISTER = `import { orderShipped } from './events/order-shipped';

// In @App, next to the other one
events: [shipArrived, orderShipped],`;

const SECRET = `openssl rand -hex 32   # makes a good secret

npx vercel env add PUBLISH_SECRET production
npx vercel --prod

# Give the same secret to the backend that publishes`;

const PASSWORD = `openssl rand -base64 24   # makes a good password. Keep it in your password manager

npx vercel env add HARBOUR_PASSWORD production
npx vercel --prod`;

const AUDIENCE = `audience: { sub: customerId }              // this person, when they asked
audience: { sub: [ownerId, assistantId] }  // these two, when they asked
audience: undefined                        // everybody who asked`;

/** How to start working on the project: the commands, an event, a backend that publishes, who hears it, an inbox, and a password. */
export function Build() {
  return (
    <section id="build" aria-labelledby="build-title" className="border-y border-line bg-raised">
      <div className="page py-16 sm:py-24">
        <h2 id="build-title" className="title">
          Now open the code
          <span className="block">and tell your own news</span>
        </h2>
        <p className="lead">An event is one small file. Your backend says when it happened, and the server finds out who asked.</p>
        <BuildSteps
          files={{
            run: [{ path: 'Terminal', code: RUN }],
            event: [sourceOfGuide('order-shipped.ts', 'mcp/events/order-shipped.ts'), { path: 'mcp/server.ts', code: REGISTER }],
            publish: [sourceOfGuide('tell-customer.ts', 'your-backend/tell-customer.ts'), sourceOfPublish(), { path: 'Terminal', code: SECRET }],
            readers: [{ path: 'Who a letter is for', code: AUDIENCE }, sourceOfEvent()],
            inbox: [sourceOfGuide('slack-inbox.ts', 'app/api/slack-inbox/route.ts')],
            password: [{ path: 'Terminal', code: PASSWORD }],
          }}
        />
        <Catalog />
      </div>
    </section>
  );
}
