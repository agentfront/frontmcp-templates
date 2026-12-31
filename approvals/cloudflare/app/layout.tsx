import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import { headers } from 'next/headers';
import type { ReactNode } from 'react';

import { artDefs } from '@/art/railway';
import { railwayCss } from '@/art/railway-styles';
import { artCss } from '@/art/styles';

import './globals.css';

const inter = localFont({ src: './fonts/inter.woff2', weight: '100 900', variable: '--font-inter' });
const code = localFont({ src: './fonts/source-code-pro.woff2', weight: '200 900', variable: '--font-code' });

const picture = {
  url: '/opengraph-image.png',
  width: 2400,
  height: 1260,
  alt: 'Your AI asks. You decide. A small railway drawn from above: a train full of coins from an AI chat stands at a red signal, where a person is asked: Refund €240? Yes or No.',
};

const about: Metadata = {
  title: 'MCP Approvals',
  description: 'An MCP server where the AI does small things by itself, and waits for a person for big ones. One yes belongs to one exact request, and works once.',
};

/** A Worker learns its address from the request. A link preview needs it for the picture. */
export async function generateMetadata(): Promise<Metadata> {
  const host = (await headers()).get('host');
  return { ...about, metadataBase: new URL(`https://${host}`), openGraph: { images: [picture] }, twitter: { card: 'summary_large_image', images: [picture] } };
}

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
    { media: '(prefers-color-scheme: dark)', color: '#1b1f26' },
  ],
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${code.variable}`}>
      <body>
        <style>{artCss + railwayCss}</style>
        <svg className="art absolute size-0" aria-hidden="true" dangerouslySetInnerHTML={{ __html: artDefs }} />
        {children}
      </body>
    </html>
  );
}
