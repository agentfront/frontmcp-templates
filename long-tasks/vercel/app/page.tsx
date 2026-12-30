import { BotIdClient } from 'botid/client';

import { Build } from '@/components/build';
import { Connect } from '@/components/connect';
import { Log } from '@/components/log';
import { SiteFooter, SiteHeader } from '@/components/site-frame';
import { Story } from '@/components/story';
import { Waits } from '@/components/waits';
import { Workbench } from '@/components/workbench';
import { HAS_BOT_CHECK, isSharedChatOn } from '@/lib/chat-limits';
import { describeTools } from '@/lib/server-tools';
import { sourcesOfTools } from '@/lib/source';

/** The settings are read on every visit, so a change counts as soon as the server starts with it. */
export const dynamic = 'force-dynamic';

export default async function Page() {
  const sources = sourcesOfTools();
  const tools = (await describeTools()).map((tool) => ({ ...tool, sources: sources[tool.name] }));
  const pictureTool = tools.find(({ name }) => name === 'get_picture')!;
  const sharedChat = isSharedChatOn();

  return (
    <>
      {sharedChat && HAS_BOT_CHECK && <BotIdClient protect={[{ path: '/api/chat', method: 'POST' }]} />}
      <SiteHeader />
      <main>
        <Story pictureTool={pictureTool} />
        <Log />
        <Waits />
        <Workbench tools={tools} sharedChat={sharedChat} />
        <Build />
        <Connect />
      </main>
      <SiteFooter />
    </>
  );
}
