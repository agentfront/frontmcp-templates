/// <reference types="vite/client" />
/// <reference types="vinext/types" />

/** What a Worker imports from its runtime. The bindings are in wrangler.jsonc. */
declare module 'cloudflare:workers' {
  import type { CloudflareWorkersModule, DurableObjectNamespace } from '@cloudflare/workers-types';
  import type { SeatStore } from '@/theater/seat-store';

  export const env: { SEATS?: DurableObjectNamespace<SeatStore> };
  export abstract class DurableObject<Env = unknown> extends CloudflareWorkersModule.DurableObject<Env> {}
}

/** The widgets, built by compiled-widgets.ts. */
declare module 'virtual:compiled-widgets' {
  const widgets: import('@frontmcp/sdk').BundledFiles['widgets'];
  export default widgets;
}
