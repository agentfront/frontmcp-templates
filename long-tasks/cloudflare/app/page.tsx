import { Build } from '@/components/build';
import { Connect } from '@/components/connect';
import { Log } from '@/components/log';
import { SiteFooter, SiteHeader } from '@/components/site-frame';
import { Story } from '@/components/story';
import { Waits } from '@/components/waits';
import { Workbench } from '@/components/workbench';
import { describeTools } from '@/lib/server-tools';
import { sourcesOfTools } from '@/lib/source';

/** The page asks the server for its tools on every visit. */
export const dynamic = 'force-dynamic';

export default async function Page() {
  const sources = sourcesOfTools();
  const tools = (await describeTools()).map((tool) => ({ ...tool, sources: sources[tool.name] }));
  const pictureTool = tools.find(({ name }) => name === 'get_picture')!;

  return (
    <>
      <SiteHeader />
      <main>
        <Story pictureTool={pictureTool} />
        <Log />
        <Waits />
        <Workbench tools={tools} />
        <Build />
        <Connect />
      </main>
      <SiteFooter />
    </>
  );
}
