import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import { headers } from 'next/headers';
import type { ReactNode } from 'react';

import { artCss } from '@/art/styles';
import { artDefs } from '@/art/theater';
import { theaterCss } from '@/art/theater-styles';

import './globals.css';

const inter = localFont({ src: './fonts/inter.woff2', weight: '100 900', variable: '--font-inter' });
const code = localFont({ src: './fonts/source-code-pro.woff2', weight: '200 900', variable: '--font-code' });

const picture = {
  url: '/opengraph-image.png',
  width: 2400,
  height: 1260,
  alt: 'Answers you can touch. A small theater cut open, drawn from above, and beside it the seat map from the chat. Seats E8 and E9 are picked for The Tempest, and a light falls on the same two seats in the hall.',
};

const about: Metadata = {
  title: 'MCP Widgets',
  description: 'An MCP server whose answer is a page in the chat. People pick seats on it, the server decides who gets them, and the model knows what was picked.',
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
        <style>{artCss + theaterCss}</style>
        <svg className="art absolute size-0" aria-hidden="true" dangerouslySetInnerHTML={{ __html: artDefs }} />
        {children}
      </body>
    </html>
  );
}
