import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import { headers } from 'next/headers';
import type { ReactNode } from 'react';

import { artDefs } from '@/art/house';
import { houseCss } from '@/art/house-styles';
import { artCss } from '@/art/styles';

import './globals.css';

const inter = localFont({ src: './fonts/inter.woff2', weight: '100 900', variable: '--font-inter' });
const code = localFont({ src: './fonts/source-code-pro.woff2', weight: '200 900', variable: '--font-code' });

const picture = {
  url: '/opengraph-image.png',
  width: 2400,
  height: 1260,
  alt: 'Same question. Your answer. An apartment house cut open, drawn from above. Mia and Theo both ask: What’s in my mailbox? The light is on in their own rooms only. Mia hears about a postcard from Lisbon, Theo about his record.',
};

const about: Metadata = {
  title: 'MCP Sign-in',
  description: 'An MCP server that knows who asks. Three people ask the same question, and each gets their own answer. Try to get in without a good key.',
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
        <style>{artCss + houseCss}</style>
        <svg className="art absolute size-0" aria-hidden="true" dangerouslySetInnerHTML={{ __html: artDefs }} />
        {children}
      </body>
    </html>
  );
}
