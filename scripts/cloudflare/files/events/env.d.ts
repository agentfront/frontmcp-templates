/// <reference types="vite/client" />
/// <reference types="vinext/types" />

/** What a Worker imports from its runtime. The bindings are in wrangler.jsonc. */
declare module 'cloudflare:workers' {
  import type { CloudflareWorkersModule, DurableObjectNamespace } from '@cloudflare/workers-types';
  import type { CloudflareDurableObjectNamespace } from '@frontmcp/utils';
  import type { HarborStore } from '@/harbor/harbor-store';

  export const env: { HARBORS?: DurableObjectNamespace<HarborStore>; SERVER?: CloudflareDurableObjectNamespace };
  export abstract class DurableObject<Env = unknown> extends CloudflareWorkersModule.DurableObject<Env> {
    /** With the Request and the Response that the rest of this project knows. */
    fetch?(request: Request): Promise<Response>;
  }
}
