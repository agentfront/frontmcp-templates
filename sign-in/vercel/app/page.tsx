import { BotIdClient } from 'botid/client';

import { Answers } from '@/components/answers';
import { BreakIn } from '@/components/break-in';
import { Build } from '@/components/build';
import { Connect } from '@/components/connect';
import { Key } from '@/components/key';
import { OtherAddress } from '@/components/other-address';
import { SiteFooter, SiteHeader } from '@/components/site-frame';
import { Story } from '@/components/story';
import { Workbench } from '@/components/workbench';
import { signInMode } from '@/house/setup';
import { siteAddress } from '@/house/site-address';
import { HAS_BOT_CHECK, isSharedChatOn } from '@/lib/chat-limits';
import { sourcesOfTools } from '@/lib/source';

/** The settings are read on every visit, so a new sign-in works as soon as the server starts with it. */
export const dynamic = 'force-dynamic';

export default function Page() {
  const sharedChat = isSharedChatOn();
  const origin = siteAddress();

  return (
    <>
      {sharedChat && HAS_BOT_CHECK && <BotIdClient protect={[{ path: '/api/chat', method: 'POST' }]} />}
      <SiteHeader />
      <OtherAddress origin={origin} />
      <main>
        <Story />
        <Answers />
        <BreakIn />
        <Key />
        <Workbench sources={sourcesOfTools()} sharedChat={sharedChat} />
        <Build />
        <Connect origin={origin} isDemo={signInMode() === 'demo'} />
      </main>
      <SiteFooter />
    </>
  );
}
