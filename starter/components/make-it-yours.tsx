import { addTool, ship, swapOrders } from '@/art/steps';

const STEPS = [
  { draw: swapOrders, title: 'Bring your data', text: 'Replace the sample orders with your database or API.', code: 'mcp/orders.ts' },
  { draw: addTool, title: 'Add a tool', text: 'One file for each tool. It shows up on this page and in every chat.', code: 'mcp/tools/' },
  { draw: ship, title: 'Push', text: 'Vercel builds every push, and your tools are live in a minute or two.', code: 'git push' },
];

export function MakeItYours() {
  return (
    <section aria-labelledby="yours-title" className="border-y border-line bg-raised">
      <div className="page py-16 sm:py-24">
        <h2 id="yours-title" className="title">
          Three steps, <span className="sm:block">and it is yours</span>
        </h2>
        <ol className="mt-12 grid gap-5 lg:grid-cols-3">
          {STEPS.map(({ draw, title, text, code }, index) => (
            <li key={title} className="card step-card overflow-hidden">
              <svg className="art steps block h-auto w-full" viewBox="-160 -128 320 236" aria-hidden="true" dangerouslySetInnerHTML={{ __html: draw() }} />
              <div className="px-6 pb-6">
                <h3 className="text-xl font-bold tracking-tight">
                  {index + 1}. {title}
                </h3>
                <p className="mt-1.5 text-ink-2">{text}</p>
                <code className="mt-3 inline-block rounded-full bg-accent-soft px-3 py-1 font-mono text-sm font-semibold text-accent-strong">{code}</code>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
