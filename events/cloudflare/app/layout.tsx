import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import { headers } from 'next/headers';
import type { ReactNode } from 'react';

import { artDefs } from '@/art/harbor';
import { harborCss } from '@/art/harbor-styles';
import { artCss } from '@/art/styles';

import './globals.css';

const inter = localFont({ src: './fonts/inter.woff2', weight: '100 900', variable: '--font-inter' });
const code = localFont({ src: './fonts/source-code-pro.woff2', weight: '200 900', variable: '--font-code' });

const picture = {
  url: '/opengraph-image.png',
  width: 2400,
  height: 1260,
  alt: 'Ask once. It tells you when. A small harbor drawn from above: a ship is at the pier, a gull takes a sealed letter from the lighthouse on an MCP server to the phone of a person in a hammock, and the AI chat says: The Aurora is in.',
};

const about: Metadata = {
  title: 'MCP Events',
  description: 'An MCP server that speaks first. You ask once and close the chat. When it happens, the server tells your AI app with a signed message.',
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
        <style>{artCss + harborCss}</style>
        <svg className="art absolute size-0" aria-hidden="true" dangerouslySetInnerHTML={{ __html: artDefs }} />
        {children}
      </body>
    </html>
  );
}
