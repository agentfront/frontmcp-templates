import { DEPLOY, DOCS, REPOSITORY } from '@/lib/site';

import { Logo } from './logo';

export function SiteHeader() {
  return (
    <header className="flex flex-wrap items-center gap-x-6 gap-y-1 border-b border-line px-4 py-2 sm:px-6">
      <a href="/" className="mr-auto flex min-h-11 items-center gap-2.5 text-lg font-bold tracking-tight">
        <Logo className="size-7" />
        MCP Long Tasks
      </a>
      <nav aria-label="Project" className="flex items-center gap-5 font-medium">
        <a className="py-2.5 hover:text-accent max-sm:hidden" href={DOCS}>
          Docs
        </a>
        <a className="py-2.5 hover:text-accent max-sm:hidden" href={REPOSITORY}>
          GitHub
        </a>
        <a className="button-plain" href={DEPLOY}>
          Deploy
        </a>
      </nav>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="flex flex-wrap gap-x-6 border-t border-line px-4 py-3 text-[15px] text-muted sm:px-6">
      <a className="py-2.5 hover:text-accent" href={DOCS}>
        FrontMCP docs
      </a>
      <a className="py-2.5 hover:text-accent" href={REPOSITORY}>
        Code on GitHub
      </a>
      <a className="py-2.5 hover:text-accent" href="https://modelcontextprotocol.io">
        What MCP is
      </a>
    </footer>
  );
}
