import { BotIdClient } from 'botid/client';

import { Build } from '@/components/build';
import { Connect } from '@/components/connect';
import { Desk } from '@/components/desk';
import { SiteFooter, SiteHeader } from '@/components/site-frame';
import { Story } from '@/components/story';
import { Workbench } from '@/components/workbench';
import { modeOf } from '@/desk/access';
import { HAS_BOT_CHECK, isSharedChatOn } from '@/lib/chat-limits';
import { describeTools } from '@/lib/server-tools';
import { sourceOfTool } from '@/lib/source';

/** The settings are read on every visit, so a new password works as soon as the server starts with it. */
export const dynamic = 'force-dynamic';

export default async function Page() {
  const tools = (await describeTools()).map((tool) => ({ ...tool, source: sourceOfTool(tool.name) }));
  const sharedChat = isSharedChatOn();
  const isPrivate = modeOf() === 'private';

  return (
    <>
      {sharedChat && HAS_BOT_CHECK && <BotIdClient protect={[{ path: '/api/chat', method: 'POST' }]} />}
      <SiteHeader />
      <main>
        {isPrivate && <Story />}
        <Desk isPage={!isPrivate} />
        <Workbench tools={tools} sharedChat={sharedChat} />
        <Build />
        <Connect />
      </main>
      <SiteFooter />
    </>
  );
}
