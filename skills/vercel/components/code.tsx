const TOKENS =
  /(?<comment>(?<!:)\/\/.*|^#.*)|(?<text>'(?:\\.|[^'\\\n])*'|`(?:\\.|[^`\\])*`)|(?<decorator>@[A-Z]\w*)|\b(?<keyword>import|from|export|class|extends|async|await|return|const|if|for|of|new|type|interface|function)\b/gm;

const COLORS = { comment: 'text-muted', text: 'text-code-text', decorator: 'text-accent-strong font-semibold', keyword: 'text-code-keyword' };

/** In a recipe or a terminal, only headings and comments have a color. */
const HEADINGS = /(?<comment>^#.*)/gm;

/** Code with its comments, strings and keywords in color. */
export function Code({ children, isScript }: { children: string; isScript: boolean }) {
  const parts = [];
  let end = 0;
  for (const match of children.matchAll(isScript ? TOKENS : HEADINGS)) {
    const [kind] = Object.entries(match.groups!).find(([, value]) => value) as [keyof typeof COLORS, string];
    parts.push(children.slice(end, match.index));
    parts.push(
      <span key={match.index} className={COLORS[kind]}>
        {match[0]}
      </span>,
    );
    end = match.index + match[0].length;
  }
  return <code>{[...parts, children.slice(end)]}</code>;
}
