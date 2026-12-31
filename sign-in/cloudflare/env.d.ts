/// <reference types="vite/client" />
/// <reference types="vinext/types" />

/** What a Worker imports from its runtime. The bindings are in wrangler.jsonc. */
declare module 'cloudflare:workers' {
  import type { CloudflareWorkersModule, DurableObjectNamespace } from '@cloudflare/workers-types';
  import type { CloudflareDurableObjectNamespace } from '@frontmcp/utils';
  import type { HouseStore } from '@/house/house-store';

  export const env: { HOUSE?: DurableObjectNamespace<HouseStore> & CloudflareDurableObjectNamespace };
  export abstract class DurableObject<Env = unknown> extends CloudflareWorkersModule.DurableObject<Env> {
    /** With the Request and the Response that the rest of this project knows. */
    fetch?(request: Request): Promise<Response>;
  }
}
