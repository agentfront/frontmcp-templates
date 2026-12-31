import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import type { ReactNode } from 'react';

import { artCss } from '@/art/styles';
import { artDefs } from '@/art/theater';
import { theaterCss } from '@/art/theater-styles';

import './globals.css';

const inter = localFont({ src: './fonts/inter.woff2', weight: '100 900', variable: '--font-inter' });
const code = localFont({ src: './fonts/source-code-pro.woff2', weight: '200 900', variable: '--font-code' });

export const metadata: Metadata = {
  title: 'MCP Widgets',
  description: 'An MCP server whose answer is a page in the chat. People pick seats on it, the server decides who gets them, and the model knows what was picked.',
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
        <style>{artCss + theaterCss}</style>
        <svg className="art absolute size-0" aria-hidden="true" dangerouslySetInnerHTML={{ __html: artDefs }} />
        {children}
      </body>
    </html>
  );
}
