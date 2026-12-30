import type { NextConfig } from 'next';

import { PROVIDER_ORIGINS } from './lib/providers';

const isDevelopment = process.env.NODE_ENV === 'development';

/** The page can only reach this app and the AI providers, so a visitor's own key has nowhere else to go. A page in the chat runs under the same rules. */
const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDevelopment ? " 'unsafe-eval'" : ''}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  `connect-src 'self' ${PROVIDER_ORIGINS.join(' ')}`,
  "frame-src 'none'",
  "frame-ancestors 'none'",
  "form-action 'self'",
  "base-uri 'none'",
  "object-src 'none'",
].join('; ');

const nextConfig: NextConfig = {
  // FrontMCP loads its optional packages at run time, so Next.js must not bundle it
  serverExternalPackages: ['@frontmcp/sdk'],
  // The server reads the recipes from their folder, so a deployment needs the whole folder
  outputFileTracingIncludes: { '/*': ['skills/**/*'] },
  headers: async () => [
    {
      source: '/:path*',
      headers: [
        { key: 'Content-Security-Policy', value: contentSecurityPolicy },
        { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'X-Frame-Options', value: 'DENY' },
      ],
    },
  ],
};

export default nextConfig;
