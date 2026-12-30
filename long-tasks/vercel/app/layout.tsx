import type { Metadata, Viewport } from 'next';
import { Inter, Source_Code_Pro } from 'next/font/google';
import type { ReactNode } from 'react';

import { artDefs } from '@/art/observatory';
import { observatoryCss } from '@/art/observatory-styles';
import { artCss } from '@/art/styles';

import './globals.css';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });
const code = Source_Code_Pro({ subsets: ['latin'], variable: '--font-code' });

export const metadata: Metadata = {
  title: 'MCP Long Tasks',
  description: 'An MCP server for work that takes longer than a chat waits. The tool answers at once, the work goes on, and the answer is there when you come back.',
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
        <style>{artCss + observatoryCss}</style>
        <svg className="art absolute size-0" aria-hidden="true" dangerouslySetInnerHTML={{ __html: artDefs }} />
        {children}
      </body>
    </html>
  );
}
