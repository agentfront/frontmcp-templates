import { cloudflare } from '@cloudflare/vite-plugin';
import { defineConfig } from 'vite';
import vinext from 'vinext';

import { compiledWidgets } from './compiled-widgets.ts';

export default defineConfig({
  plugins: [compiledWidgets(), vinext(), cloudflare({ viteEnvironment: { name: 'rsc', childEnvironments: ['ssr'] } })],
});
