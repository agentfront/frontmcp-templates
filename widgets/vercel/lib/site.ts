export const REPOSITORY = 'https://github.com/agentfront/frontmcp-templates/tree/main/widgets/vercel';
/** Held seats need a store, so the Deploy button adds Upstash Redis to the new project. */
const STORES = [{ type: 'integration', protocol: 'storage', integrationSlug: 'upstash', productSlug: 'upstash-kv' }];
export const DEPLOY = `https://vercel.com/new/clone?project-name=frontmcp-widgets&repository-name=frontmcp-widgets&repository-url=${encodeURIComponent(REPOSITORY)}&stores=${encodeURIComponent(JSON.stringify(STORES))}`;
export const DOCS = 'https://frontmcp.dev/learn';
