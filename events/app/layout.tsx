import type { Metadata, Viewport } from 'next';
import { Inter, Source_Code_Pro } from 'next/font/google';
import type { ReactNode } from 'react';

import { artDefs } from '@/art/harbour';
import { harbourCss } from '@/art/harbour-styles';
import { artCss } from '@/art/styles';

import './globals.css';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });
const code = Source_Code_Pro({ subsets: ['latin'], variable: '--font-code' });

export const metadata: Metadata = {
  title: 'MCP Events',
  description: 'An MCP server that speaks first. You ask once and close the chat. When it happens, the server tells your AI app with a signed message.',
};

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
        <style>{artCss + harbourCss}</style>
        <svg className="art absolute size-0" aria-hidden="true" dangerouslySetInnerHTML={{ __html: artDefs }} />
        {children}
      </body>
    </html>
  );
}
