import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import type { ReactNode } from 'react';

import './globals.css';

const inter = localFont({ src: './fonts/inter.woff2', weight: '100 900', variable: '--font-inter' });
const code = localFont({ src: './fonts/source-code-pro.woff2', weight: '200 900', variable: '--font-code' });

export const metadata: Metadata = {
  title: 'OpenAPI to MCP',
  description: 'Turn an OpenAPI file into an MCP server. Pick the operations the model may see, and call them from ChatGPT, Claude or this page.',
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
