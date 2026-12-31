import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import { headers } from 'next/headers';
import type { ReactNode } from 'react';

import './globals.css';

const inter = localFont({ src: './fonts/inter.woff2', weight: '100 900', variable: '--font-inter' });
const code = localFont({ src: './fonts/source-code-pro.woff2', weight: '200 900', variable: '--font-code' });

const about: Metadata = {
  title: 'FrontMCP Starter',
  description: 'A TypeScript MCP server with tools, an in-chat widget and tests, plus a page where you can call every tool.',
};

/** A Worker learns its address from the request. A link preview needs it for the picture. */
export async function generateMetadata(): Promise<Metadata> {
  const host = (await headers()).get('host');
  return { ...about, metadataBase: new URL(`https://${host}`) };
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
      <body>{children}</body>
    </html>
  );
}
