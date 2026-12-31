/// <reference types="vite/client" />
/// <reference types="vinext/types" />

/** What a Worker imports from its runtime. The bindings are in wrangler.jsonc. */
declare module 'cloudflare:workers' {
  import type { CloudflareWorkersModule, DurableObjectNamespace } from '@cloudflare/workers-types';
  import type { RefundStore } from '@/desk/refund-store';

  export const env: { REFUNDS?: DurableObjectNamespace<RefundStore> };
  export abstract class DurableObject<Env = unknown> extends CloudflareWorkersModule.DurableObject<Env> {}
}
