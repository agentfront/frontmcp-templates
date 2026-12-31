import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import type { ReactNode } from 'react';

import './globals.css';

const inter = localFont({ src: './fonts/inter.woff2', weight: '100 900', variable: '--font-inter' });
const code = localFont({ src: './fonts/source-code-pro.woff2', weight: '200 900', variable: '--font-code' });

export const metadata: Metadata = {
  title: 'Code Mode MCP Server',
  description: 'An MCP server with 41 tools and one script. The model finds the tools it needs and calls them all from a sandbox on your server.',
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
      <body>{children}</body>
    </html>
  );
}
