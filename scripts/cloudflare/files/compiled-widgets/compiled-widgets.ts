import { globSync } from 'node:fs';
import { resolve } from 'node:path';

import { compileFileSource } from '@frontmcp/uipack';
import type { Plugin } from 'vite';

const NAME = 'virtual:compiled-widgets';
const LOADED = `\0${NAME}`;

/** One page with everything in it, React too, as FrontMCP builds a widget when `resourceMode` is not set. */
const BUILD = { inlineReact: true, hydrate: false, transformOnly: false };

/** How FrontMCP asks for a widget. `/app` stands for this folder. */
const keyOf = (file: string) => JSON.stringify([`/app/${file}`, 'default', ...Object.values(BUILD), null]);

/** A Worker has no files and no esbuild, so the widgets in mcp/widgets/ are built here, before it runs. */
export const compiledWidgets = (): Plugin => ({
  name: 'compiled-widgets',
  resolveId: (id) => (id === NAME ? LOADED : undefined),
  load(id) {
    if (id !== LOADED) return undefined;
    const widgets = globSync('mcp/widgets/*.widget.tsx').map((file) => {
      const { component, sources = [] } = compileFileSource({ file: resolve(file) }, BUILD);
      for (const source of sources) this.addWatchFile(source);
      return [keyOf(file.replaceAll('\\', '/')), { component }] as const;
    });
    return `export default ${JSON.stringify(Object.fromEntries(widgets))}`;
  },
});
