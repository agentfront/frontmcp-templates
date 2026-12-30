import { BotIdClient } from 'botid/client';

import { Build } from '@/components/build';
import { Connect } from '@/components/connect';
import { Logo } from '@/components/logo';
import { Story } from '@/components/story';
import { Workbench } from '@/components/workbench';
import { HAS_BOT_CHECK, isSharedChatOn } from '@/lib/chat-limits';
import { listFarmTools } from '@/lib/server-tools';
import { DEPLOY, DOCS, REPOSITORY } from '@/lib/site';

export default async function Page() {
  const tools = await listFarmTools();
  const sharedChat = isSharedChatOn();

  return (
    <>
      {sharedChat && HAS_BOT_CHECK && <BotIdClient protect={[{ path: '/api/chat', method: 'POST' }]} />}
      <header className="flex flex-wrap items-center gap-x-6 gap-y-1 border-b border-line px-4 py-2 sm:px-6">
        <p className="mr-auto flex min-h-11 items-center gap-2.5 text-lg font-bold tracking-tight max-sm:gap-2 max-sm:text-[15px]">
          <Logo className="size-7" />
          Code Mode MCP Server
        </p>
        <nav aria-label="Project" className="flex items-center gap-5 font-medium">
          <a className="py-2.5 hover:text-accent max-sm:hidden" href={DOCS}>
            Docs
          </a>
          <a className="py-2.5 hover:text-accent max-sm:hidden" href={REPOSITORY}>
            GitHub
          </a>
          <a className="button-plain" href={DEPLOY}>
            Deploy
          </a>
        </nav>
      </header>
      <main>
        <Story toolCount={tools.length} />
        <Workbench tools={tools} sharedChat={sharedChat} />
        <Build />
        <Connect />
      </main>
      <footer className="flex flex-wrap gap-x-6 border-t border-line px-4 py-3 text-[15px] text-muted sm:px-6">
        <a className="py-2.5 hover:text-accent" href={DOCS}>
          FrontMCP docs
        </a>
        <a className="py-2.5 hover:text-accent" href={REPOSITORY}>
          Code on GitHub
        </a>
        <a className="py-2.5 hover:text-accent" href="https://modelcontextprotocol.io">
          What MCP is
        </a>
      </footer>
    </>
  );
}
