import type { Metadata } from 'next';

import { Desk } from '@/components/desk';
import { SiteFooter, SiteHeader } from '@/components/site-frame';

export const metadata: Metadata = { title: 'Yes or no? MCP Approvals', robots: { index: false }, referrer: 'no-referrer' };

/** Where the AI's link leads. It holds no key: the desk opens only for the browser, or the password, it belongs to. */
export default async function ApprovalPage({ params }: { params: Promise<{ request: string }> }) {
  const { request } = await params;
  return (
    <>
      <SiteHeader />
      <main>
        <Desk isPage requestId={request} />
      </main>
      <SiteFooter />
    </>
  );
}
