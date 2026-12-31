import { Build } from '@/components/build';
import { Compare } from '@/components/compare';
import { Connect } from '@/components/connect';
import { SiteFooter, SiteHeader } from '@/components/site-frame';
import { Story } from '@/components/story';
import { Tricks } from '@/components/tricks';
import { Workbench } from '@/components/workbench';
import { describeTools } from '@/lib/server-tools';
import { sourcesOfTools } from '@/lib/source';

/** The page asks the server for its tools on every visit. */
export const dynamic = 'force-dynamic';

export default async function Page() {
  const sources = sourcesOfTools();
  const tools = (await describeTools()).map((tool) => ({ ...tool, sources: sources[tool.name] }));
  const seatTool = tools.find(({ name }) => name === 'show_seats')!;

  return (
    <>
      <SiteHeader />
      <main>
        <Story seatTool={seatTool} />
        <Compare seatTool={seatTool} />
        <Tricks />
        <Workbench tools={tools} />
        <Build />
        <Connect />
      </main>
      <SiteFooter />
    </>
  );
}
