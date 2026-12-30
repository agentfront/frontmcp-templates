import type { NextConfig } from 'next';
import { withWorkflow } from 'workflow/next';

import { PROVIDER_ORIGINS } from './lib/providers';

const isDevelopment = process.env.NODE_ENV === 'development';

/** The page can only reach this app and the AI providers, so a visitor's own key has nowhere else to go. A widget runs under the same rules. */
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

/** The server builds the widget when it starts, with packages that Next.js can't see. Without this list, a deployment is missing them. */
const WIDGET_PACKAGES = ['esbuild', '@esbuild/*', '@frontmcp/ui', 'react', 'react-dom', 'scheduler'];

/** Outside Vercel, the engine reads its own version when it starts. */
const ENGINE_VERSION = 'node_modules/@workflow/world-local/package.json';

const nextConfig: NextConfig = {
  // FrontMCP loads its optional packages at run time, so Next.js must not bundle it
  serverExternalPackages: ['@frontmcp/sdk'],
  outputFileTracingIncludes: {
    '/*': [...WIDGET_PACKAGES.map((name) => `node_modules/${name}/**/*`), 'mcp/widgets/**/*', ENGINE_VERSION],
  },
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

export default withWorkflow(nextConfig);
