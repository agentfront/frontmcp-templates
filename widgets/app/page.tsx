import { BotIdClient } from 'botid/client';

import { Build } from '@/components/build';
import { Compare } from '@/components/compare';
import { Connect } from '@/components/connect';
import { NoStore } from '@/components/no-store';
import { SiteFooter, SiteHeader } from '@/components/site-frame';
import { Story } from '@/components/story';
import { Tricks } from '@/components/tricks';
import { Workbench } from '@/components/workbench';
import { HAS_BOT_CHECK, isSharedChatOn } from '@/lib/chat-limits';
import { describeTools } from '@/lib/server-tools';
import { sourcesOfTools } from '@/lib/source';
import { hasStore } from '@/theater/open-store';

/** The settings are read on every visit, so a store counts as soon as the server starts with it. */
export const dynamic = 'force-dynamic';

export default async function Page() {
  const sources = sourcesOfTools();
  const tools = (await describeTools()).map((tool) => ({ ...tool, sources: sources[tool.name] }));
  const seatTool = tools.find(({ name }) => name === 'show_seats')!;
  const sharedChat = isSharedChatOn();

  return (
    <>
      {sharedChat && HAS_BOT_CHECK && <BotIdClient protect={[{ path: '/api/chat', method: 'POST' }]} />}
      <SiteHeader />
      {!hasStore() && <NoStore />}
      <main>
        <Story seatTool={seatTool} />
        <Compare seatTool={seatTool} />
        <Tricks />
        <Workbench tools={tools} sharedChat={sharedChat} />
        <Build />
        <Connect />
      </main>
      <SiteFooter />
    </>
  );
}
