import { Answers } from '@/components/answers';
import { BreakIn } from '@/components/break-in';
import { Build } from '@/components/build';
import { Connect } from '@/components/connect';
import { Key } from '@/components/key';
import { OtherAddress } from '@/components/other-address';
import { SiteFooter, SiteHeader } from '@/components/site-frame';
import { Story } from '@/components/story';
import { Workbench } from '@/components/workbench';
import { signInMode, whatIsMissing } from '@/house/setup';
import { siteAddress } from '@/house/site-address';
import { sourcesOfTools } from '@/lib/source';

/** The settings are read on every visit, so a new one works as soon as the Worker has it. */
export const dynamic = 'force-dynamic';

export default function Page() {
  const origin = siteAddress();

  return (
    <>
      <SiteHeader />
      {whatIsMissing()?.what !== 'address' && <OtherAddress origin={origin} />}
      <main>
        <Story />
        <Answers />
        <BreakIn />
        <Key />
        <Workbench sources={sourcesOfTools()} />
        <Build />
        <Connect origin={origin} isDemo={signInMode() === 'demo'} />
      </main>
      <SiteFooter />
    </>
  );
}
