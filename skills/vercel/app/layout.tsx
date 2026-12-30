import type { Metadata, Viewport } from 'next';
import { Inter, Source_Code_Pro } from 'next/font/google';
import type { ReactNode } from 'react';

import { artDefs } from '@/art/bakery';
import { bakeryCss } from '@/art/bakery-styles';
import { artCss } from '@/art/styles';

import './globals.css';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });
const code = Source_Code_Pro({ subsets: ['latin'], variable: '--font-code' });

export const metadata: Metadata = {
  title: 'MCP Skills',
  description: 'An MCP server that knows how your team does things. You write it down once in Markdown, and every AI app that calls your tools works that way.',
};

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
        <style>{artCss + bakeryCss}</style>
        <svg className="art absolute size-0" aria-hidden="true" dangerouslySetInnerHTML={{ __html: artDefs }} />
        {children}
      </body>
    </html>
  );
}
