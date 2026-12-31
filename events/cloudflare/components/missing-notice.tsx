import type { Missing } from '@/harbor/setup';

const WORDS: Record<Missing, { title: string; text: string; steps: string[] }> = {
  store: {
    title: 'This Worker has no store',
    text: 'Without one, it would forget who asked. So it promises nothing until it has one again.',
    steps: ['Put the Durable Objects HARBORS and SERVER back into wrangler.jsonc.', 'Deploy again.'],
  },
  address: {
    title: 'This Worker does not know its address yet',
    text: 'Without it, no AI app can tell that a sign-in is for this server.',
    steps: ['Copy the address of this page, without a path. It starts with https://.', 'Write it into wrangler.jsonc, as SITE_URL in vars.', 'Deploy again.'],
  },
  secret: {
    title: 'This Worker has no secret yet',
    text: 'Without one, nobody can sign in and no letter can be sealed.',
    steps: ['Make one with openssl rand -hex 32.', 'Save it with npx wrangler secret put JWT_SECRET. The Worker has it a moment later.'],
  },
};

/** The same in short, with the way to the steps. */
export const MissingHint = ({ missing }: { missing: Missing }) => (
  <div role="alert" className="card border-ask p-4 sm:p-5 wide:p-4">
    <p className="text-lg leading-snug font-bold tracking-tight">{WORDS[missing].title}</p>
    <p className="mt-0.5 text-[15px] leading-snug text-ink-2">So nobody can ask it anything yet.</p>
    <a className="button-primary mt-3 w-full" href="#letters">
      See what to do
    </a>
  </div>
);

/** What to do about a deployment that can't keep its word. */
export function MissingNotice({ missing }: { missing: Missing }) {
  const { title, text, steps } = WORDS[missing];
  return (
    <div role="alert" className="grid gap-2 p-5 sm:p-6">
      <p className="text-xl font-bold tracking-tight text-danger">{title}</p>
      <p className="max-w-prose">{text}</p>
      <ol className="mt-1 grid max-w-prose list-decimal gap-1.5 pl-5 marker:text-muted">
        {steps.map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ol>
    </div>
  );
}
