import type { NextConfig } from 'next';

import { PROVIDER_ORIGINS } from './lib/providers';

const isDevelopment = process.env.NODE_ENV === 'development';

/** The page can only reach this app and the AI providers, so a visitor's own key has nowhere else to go. */
const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDevelopment ? " 'unsafe-eval'" : ''}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  `connect-src 'self' ${PROVIDER_ORIGINS.join(' ')}`,
  "frame-src 'self' blob:",
  "frame-ancestors 'self'",
  "form-action 'self'",
  "base-uri 'none'",
  "object-src 'none'",
].join('; ');

const nextConfig: NextConfig = {
  // FrontMCP loads its optional packages at run time, so Next.js must not bundle it
  serverExternalPackages: ['@frontmcp/sdk'],
  headers: async () => [
    {
      source: '/',
      headers: [
        { key: 'Content-Security-Policy', value: contentSecurityPolicy },
        { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        { key: 'X-Content-Type-Options', value: 'nosniff' },
      ],
    },
    {
      source: '/widget-sandbox.html',
      headers: [{ key: 'Content-Security-Policy', value: "frame-ancestors 'self'" }],
    },
  ],
};

export default nextConfig;
