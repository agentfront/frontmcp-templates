import { Build } from '@/components/build';
import { Connect } from '@/components/connect';
import { Desk } from '@/components/desk';
import { SiteFooter, SiteHeader } from '@/components/site-frame';
import { Story } from '@/components/story';
import { Workbench } from '@/components/workbench';
import { modeOf } from '@/desk/access';
import { describeTools } from '@/lib/server-tools';
import { sourceOfTool } from '@/lib/source';

/** The settings are read on every visit, so a new one works as soon as the Worker has it. */
export const dynamic = 'force-dynamic';

export default async function Page() {
  const tools = (await describeTools()).map((tool) => ({ ...tool, source: sourceOfTool(tool.name) }));
  const isPrivate = modeOf() === 'private';

  return (
    <>
      <SiteHeader />
      <main>
        {isPrivate && <Story />}
        <Desk isPage={!isPrivate} />
        <Workbench tools={tools} />
        <Build />
        <Connect />
      </main>
      <SiteFooter />
    </>
  );
}
