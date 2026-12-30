import type { SourceFile } from '@/lib/source';

import { Code } from './code';
import { CopyButton } from './copy-button';

/** A file, or what to type in a terminal, with a button that copies it. */
export function CodeFile({ path, code }: SourceFile) {
  return (
    <figure className="min-w-0">
      <figcaption className="flex items-center justify-between gap-3 border-b border-line bg-raised py-1.5 pr-2 pl-5">
        <span className="min-w-0 font-mono text-sm font-semibold break-words">{path}</span>
        <CopyButton label={`Copy ${path}`} text={code} />
      </figcaption>
      <pre tabIndex={0} aria-label={path} className={`overflow-auto p-5 font-mono text-sm leading-relaxed ${path.endsWith('.md') ? 'break-words whitespace-pre-wrap' : ''}`}>
        <Code isScript={/\.tsx?$/.test(path)}>{code}</Code>
      </pre>
    </figure>
  );
}
