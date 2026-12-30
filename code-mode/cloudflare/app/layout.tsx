import type { Metadata, Viewport } from 'next';
import { Inter, Source_Code_Pro } from 'next/font/google';
import { headers } from 'next/headers';
import type { ReactNode } from 'react';

import './globals.css';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });
const code = Source_Code_Pro({ subsets: ['latin'], variable: '--font-code' });

const about: Metadata = {
  title: 'Code Mode MCP Server',
  description: 'An MCP server with 41 tools and one script. The model finds the tools it needs and calls them all from a sandbox on your server.',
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
