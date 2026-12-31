/// <reference types="vite/client" />
/// <reference types="vinext/types" />

/** What a Worker imports from its runtime. The bindings are in wrangler.jsonc. */
declare module 'cloudflare:workers' {
  import type { CloudflareWorkersModule, DurableObjectNamespace, Workflow } from '@cloudflare/workers-types';
  import type { PictureStore } from '@/observatory/picture-store';
  import type { StartCounter } from '@/observatory/start-counter';
  import type { Order } from '@/workflows/take-picture';

  export const env: {
    TAKE_PICTURE: Workflow<Order>;
    PICTURES: DurableObjectNamespace<PictureStore>;
    STARTS: DurableObjectNamespace<StartCounter>;
    /** Only when you add the report of the guide. */
    WRITE_REPORT: Workflow<{ topic: string }>;
  };
  export type WorkflowEvent<Params> = CloudflareWorkersModule.WorkflowEvent<Params>;
  export type WorkflowStep = CloudflareWorkersModule.WorkflowStep;
  export abstract class DurableObject<Env = unknown> extends CloudflareWorkersModule.DurableObject<Env> {}
  export abstract class WorkflowEntrypoint<Env = unknown, Params = unknown> extends CloudflareWorkersModule.WorkflowEntrypoint<Env, Params> {}
}

/** The widgets, built by compiled-widgets.ts. */
declare module 'virtual:compiled-widgets' {
  const widgets: import('@frontmcp/sdk').BundledFiles['widgets'];
  export default widgets;
}
