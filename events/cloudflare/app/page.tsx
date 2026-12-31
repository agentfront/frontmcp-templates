import { Build } from '@/components/build';
import { Connect } from '@/components/connect';
import { Harbor } from '@/components/harbor';
import { SiteFooter, SiteHeader } from '@/components/site-frame';
import { Story } from '@/components/story';
import { Workbench } from '@/components/workbench';
import { modeOf } from '@/harbor/access';
import { sourcesOfTools } from '@/lib/source';

/** The settings are read on every visit, so a new one works as soon as the Worker has it. */
export const dynamic = 'force-dynamic';

export default function Page() {
  const isPrivate = modeOf() === 'private';

  return (
    <>
      <SiteHeader />
      <main>
        {isPrivate && <Story />}
        <Harbor isPage={!isPrivate} />
        <Workbench sources={sourcesOfTools()} />
        <Build />
        <Connect mode={modeOf()} />
      </main>
      <SiteFooter />
    </>
  );
}
