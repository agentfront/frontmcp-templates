import { measured } from '@/bakery/measured';
import { pages, recipes } from '@/mcp/recipes';

import { Badge } from '../badge';

const count = (text: string) => text.length;
const inNumbers = (characters: number) => characters.toLocaleString('en-US');

const RECIPE = 'bake-croissants';
const lines = recipes.map(({ metadata: { name, description } }) => `${name}: ${description}`).join('\n');

/** Counted from the files, so the numbers are right after every change. */
const READS = [
  { when: 'When it connects', what: 'One line about each recipe', path: 'description in SKILL.md', text: lines },
  { when: 'When it bakes', what: 'The recipe', path: `${RECIPE}/SKILL.md`, text: pages.get(`${RECIPE}/SKILL.md`)! },
  { when: 'When it wants more', what: 'The page about the oven', path: `${RECIPE}/references/oven.md`, text: pages.get(`${RECIPE}/references/oven.md`)! },
];

const withRecipe = measured.chats.filter((chat) => chat.withRecipe);
const share = (chats: typeof withRecipe, page: string) => `${chats.filter(({ opened }) => opened.some((path) => path.endsWith(page))).length} of ${chats.length}`;
const nobodyAsked = withRecipe.filter(({ question }) => question === measured.chats[0]!.question);

type Proof = 'tried' | 'docs' | 'open';

const PROOFS: Record<Proof, { kind: 'good' | 'waiting' | 'quiet'; label: string }> = {
  tried: { kind: 'good', label: 'We tried it' },
  docs: { kind: 'waiting', label: 'Its makers say so' },
  open: { kind: 'quiet', label: 'Not tried yet' },
};

const WAYS: { way: string; code: string; text: string; who: { app: string; says: string; proof: Proof; source?: string }[] }[] = [
  {
    way: 'A tool',
    code: 'open_recipe',
    text: 'For every app and model that can call tools. Its description has the line about each recipe.',
    who: [{ app: measured.app.split(',')[0]!, says: `the model opened the recipe in ${share(withRecipe, 'SKILL.md')} chats, the ones on this page`, proof: 'tried' }],
  },
  {
    way: 'An address',
    code: 'skill://bake-croissants/SKILL.md',
    text: 'For apps that let the model read resources. The instructions of the server say that it has skills.',
    who: [
      { app: 'Claude Code with Sonnet 5.6', says: 'read it there in 3 of 3 chats, before there was a tool for it', proof: 'tried' },
      { app: 'Claude Code with Haiku 5.5', says: 'never looked there in our test, so there is a tool too', proof: 'tried' },
    ],
  },
  {
    way: 'The Skills extension of MCP',
    code: 'skills/list',
    text: 'The app itself lists the recipes, checks their digests, and can ask the person before it loads one.',
    who: [
      { app: 'Claude Code 2.1.331 or later', says: 'not with claude -p. On Team and Enterprise plans off by default until January 21, 2027', proof: 'docs', source: 'https://code.claude.com/docs/en/mcp#use-skills-from-mcp-servers' },
      { app: 'VS Code 1.147 or later', says: 'with the setting chat.agentHost.mcpSkills.enabled', proof: 'docs', source: 'https://techcommunity.microsoft.com/blog/azuredevcommunityblog/skills-over-mcp-are-now-available-in-vs-code/4574580' },
      { app: 'ChatGPT', says: 'we don’t know yet', proof: 'open' },
    ],
  },
];

/** How much an app reads, when, and by which way. */
export function Reads() {
  const all = READS.reduce((sum, { text }) => sum + count(text), 0);
  return (
    <section id="reads" aria-labelledby="reads-title" className="page py-16 sm:py-24">
      <h2 id="reads-title" className="title">
        A line first,
        <span className="block">the rest when it is needed</span>
      </h2>
      <p className="lead">A hundred recipes would cost a model a hundred lines, not a hundred pages. For croissants a model reads these three parts, {inNumbers(all)} characters in all.</p>
      <ol className="mt-12 grid items-start gap-5 lg:grid-cols-3">
        {READS.map(({ when, what, path, text }, index) => (
          <li key={when} className="min-w-0">
            <p className="font-semibold text-accent">
              {index + 1}. {when}
            </p>
            <h3 className="text-xl font-bold tracking-tight">{what}</h3>
            <p className="mt-0.5 text-[15px] text-ink-2">{inNumbers(count(text))} characters</p>
            <div className="paper-page mt-3">
              <p className="mb-2.5 font-mono text-[13px] font-semibold break-words">{path}</p>
              <pre aria-label={what} className="font-mono text-[13px] leading-relaxed break-words whitespace-pre-wrap">
                {text}
              </pre>
            </div>
          </li>
        ))}
      </ol>
      <p className="mx-auto mt-6 max-w-3xl text-center text-[15px] text-pretty text-muted">A model decides by itself when it wants more. When nobody asked for a lighter or a darker crust, our chats still opened the page about the oven in {share(nobodyAsked, 'oven.md')}.</p>

      <h3 className="mt-16 text-center text-[clamp(1.5rem,2.6vw,2rem)] font-bold tracking-tight">One folder, three ways to it</h3>
      <ul className="mt-8 grid gap-4 lg:grid-cols-3">
        {WAYS.map(({ way, code, text, who }) => (
          <li key={way} className="card min-w-0 p-5">
            <h4 className="text-lg font-bold tracking-tight">{way}</h4>
            <code className="font-mono text-[13px] break-words text-accent">{code}</code>
            <p className="mt-2 text-[15px] leading-snug text-ink-2">{text}</p>
            <ul className="mt-4 grid gap-4 border-t border-line pt-4">
              {who.map(({ app, says, proof, source }) => (
                <li key={app} className="text-[15px] leading-snug">
                  <Badge kind={PROOFS[proof].kind}>{PROOFS[proof].label}</Badge>
                  <p className="mt-1.5">
                    <b>{app}</b>: {says}.{' '}
                    {source && (
                      <a className="link" href={source}>
                        Source<span className="sr-only"> for {app}</span>
                      </a>
                    )}
                  </p>
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
      <p className="mt-5 text-center text-[15px] text-muted">Tried and read on December 30, 2026. The folder also works without a server: it is the open <a className="link" href="https://agentskills.io">Agent Skills</a> format.</p>
    </section>
  );
}
