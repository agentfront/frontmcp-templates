import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import { headers } from 'next/headers';
import type { ReactNode } from 'react';

import { artDefs } from '@/art/observatory';
import { observatoryCss } from '@/art/observatory-styles';
import { artCss } from '@/art/styles';

import './globals.css';

const inter = localFont({ src: './fonts/inter.woff2', weight: '100 900', variable: '--font-inter' });
const code = localFont({ src: './fonts/source-code-pro.woff2', weight: '200 900', variable: '--font-code' });

const picture = {
  url: '/opengraph-image.png',
  width: 2400,
  height: 1260,
  alt: 'Ask now. Come back later. An observatory at night, drawn from above, with its dome open. The person beside it sleeps in a tent, and the chat is closed. A picture of the Whirlpool Galaxy is at 7 of 12 exposures.',
};

const about: Metadata = {
  title: 'MCP Long Tasks',
  description: 'An MCP server for work that takes longer than a chat waits. The tool answers at once, the work goes on, and the answer is there when you come back.',
};

/** A Worker learns its address from the request. A link preview needs it for the picture. */
export async function generateMetadata(): Promise<Metadata> {
  const host = (await headers()).get('host');
  return { ...about, metadataBase: new URL(`https://${host}`), openGraph: { images: [picture] }, twitter: { card: 'summary_large_image', images: [picture] } };
}

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
    { media: '(prefers-color-scheme: dark)', color: '#23272f' },
  ],
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${code.variable}`}>
      <body>
        <style>{artCss + observatoryCss}</style>
        <svg className="art absolute size-0" aria-hidden="true" dangerouslySetInnerHTML={{ __html: artDefs }} />
        {children}
      </body>
    </html>
  );
}
