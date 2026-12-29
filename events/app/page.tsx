import { BotIdClient } from 'botid/client';

import { Build } from '@/components/build';
import { Connect } from '@/components/connect';
import { Harbour } from '@/components/harbour';
import { SiteFooter, SiteHeader } from '@/components/site-frame';
import { Story } from '@/components/story';
import { Workbench } from '@/components/workbench';
import { modeOf } from '@/harbour/access';
import { HAS_BOT_CHECK, isSharedChatOn } from '@/lib/chat-limits';
import { sourcesOfTools } from '@/lib/source';

/** The settings are read on every visit, so a new password works as soon as the server starts with it. */
export const dynamic = 'force-dynamic';

export default function Page() {
  const sharedChat = isSharedChatOn();
  const isPrivate = modeOf() === 'private';

  return (
    <>
      {sharedChat && HAS_BOT_CHECK && <BotIdClient protect={[{ path: '/api/chat', method: 'POST' }]} />}
      <SiteHeader />
      <main>
        {isPrivate && <Story />}
        <Harbour isPage={!isPrivate} />
        <Workbench sources={sourcesOfTools()} sharedChat={sharedChat} />
        <Build />
        <Connect mode={modeOf()} />
      </main>
      <SiteFooter />
    </>
  );
}
