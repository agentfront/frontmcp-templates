import { block, type Glyph } from '@/art/blocks';

const SITE = 'https://frontmcp.dev';

const PARTS: { glyph: Glyph; kind: string; name: string; text: string; path: string }[] = [
  { glyph: 'cache', kind: 'Plugin', name: 'Cache', text: 'Answers a repeated question without running the tool again.', path: '/reference/plugins/cache' },
  { glyph: 'approval', kind: 'Plugin', name: 'Approval', text: 'Makes a tool wait until a person says yes.', path: '/reference/plugins/approval' },
  { glyph: 'remember', kind: 'Plugin', name: 'Remember', text: 'Keeps a preference or a draft from one call to the next.', path: '/reference/plugins/remember' },
  { glyph: 'codecall', kind: 'Plugin', name: 'CodeCall', text: 'Puts dozens of tools behind one script the model writes.', path: '/reference/plugins/codecall' },
  { glyph: 'flags', kind: 'Plugin', name: 'Feature flags', text: 'Gives a new tool to some users first.', path: '/reference/plugins/feature-flags' },
  { glyph: 'handles', kind: 'Plugin', name: 'Result handles', text: 'Folds a huge answer, so the model reads only the part it needs.', path: '/reference/plugins/result-handles' },
  { glyph: 'openapi', kind: 'Adapter', name: 'OpenAPI', text: 'Turns the operations of an API into tools.', path: '/reference/adapters/openapi' },
  { glyph: 'skills', kind: 'Plugin', name: 'Skilled OpenAPI', text: 'Serves a very large API as skills instead of one tool each.', path: '/reference/plugins/skilled-openapi' },
  { glyph: 'own', kind: 'Yours', name: 'Write your own', text: 'A plugin can add options to tools and run code around every call.', path: '/learn/extending-with-plugins' },
];

const LESSONS = [
  ['How clients sign in', '/learn/authenticating-clients'],
  ['Who may call what', '/learn/authorizing-calls'],
  ['Events', '/learn/telling-clients-something-happened'],
  ['Widgets in React', '/learn/building-widgets-with-react'],
  ['Asking the user', '/learn/asking-the-user'],
  ['Skills', '/learn/teaching-the-model-skills'],
  ['Background jobs', '/learn/running-jobs-in-the-background'],
  ['Tests', '/learn/testing-your-server'],
  ['Docs for your coding agent', '/learn/docs-for-your-agent'],
] as const;

/** The plugins and the adapter there are, and where to read about the rest. */
export function Catalog() {
  return (
    <div className="mt-16 sm:mt-20">
      <h3 className="text-center text-[clamp(1.5rem,2.6vw,2rem)] font-bold tracking-tight">More to add to it</h3>
      <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {PARTS.map(({ glyph, kind, name, text, path }) => (
          <li key={name} className="grid">
            <a href={SITE + path} className="part-card card grid grid-cols-[92px_minmax(0,1fr)] items-center gap-3 p-4 hover:border-accent">
              <svg className="art h-20 w-full" viewBox="-56 -54 112 98" aria-hidden="true" dangerouslySetInnerHTML={{ __html: block(glyph) }} />
              <span>
                <span className="block text-sm font-semibold text-accent">{kind}</span>
                <span className="block text-lg font-bold tracking-tight">{name}</span>
                <span className="mt-0.5 block text-[15px] leading-snug text-ink-2">{text}</span>
              </span>
            </a>
          </li>
        ))}
      </ul>
      <p className="mt-10 text-center font-semibold">Also in FrontMCP</p>
      <ul className="mt-3 flex flex-wrap justify-center gap-2">
        {LESSONS.map(([name, path]) => (
          <li key={path}>
            <a href={SITE + path} className="inline-flex min-h-11 items-center rounded-full border border-line-strong bg-surface px-4 font-medium hover:border-accent">
              {name}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
