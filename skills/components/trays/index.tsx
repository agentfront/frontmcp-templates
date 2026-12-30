import { bake } from '@/bakery/kitchen';
import { countWays, measured, type MeasuredChat } from '@/bakery/measured';
import { inShort } from '@/lib/in-short';

import { Badge } from '../badge';
import { Bread } from '../bread';
import { CodeFile } from '../code-file';

interface Group {
  id: string;
  question: string;
  model: string;
  chats: MeasuredChat[];
}

/** The chats with one question and one model belong together. */
const groups: Group[] = [...Map.groupBy(measured.chats, ({ question, model }) => `${question}\n${model}`).values()].map((chats, index) => ({ id: `tray-${index}`, question: chats[0]!.question, model: chats[0]!.model, chats }));

/** A question that was asked once or twice gets one tray for both sides. */
const isLarge = ({ chats }: Group) => chats.length > 2;

const dates = [...new Set(measured.chats.map(({ date }) => date))].sort().map((date) => new Date(`${date}T12:00:00Z`).toLocaleDateString('en-US', { dateStyle: 'long', timeZone: 'UTC' }));

const inCents = (dollars: number) => `${(dollars * 100).toFixed(1)} cents`;

function costOf(chats: MeasuredChat[]): string | undefined {
  const costs = chats.flatMap(({ costUsd }) => (costUsd === undefined ? [] : [costUsd]));
  return costs.length ? `${inCents(costs.reduce((sum, cost) => sum + cost, 0) / costs.length)} a chat` : undefined;
}

/** What real models baked, without the recipe and with it. */
export function Trays() {
  return (
    <section id="trays" aria-labelledby="trays-title" className="border-y border-line bg-raised">
      <div className="page py-16 sm:py-24">
        <h2 id="trays-title" className="title">
          The same question,
          <span className="block">asked again and again</span>
        </h2>
        <p className="lead">Every bread here is one chat with a real model. First the server had only its kitchen tools, then also its recipes.</p>
        {measured.isSample && (
          <p className="mx-auto mt-6 flex max-w-2xl flex-wrap items-center justify-center gap-x-3 gap-y-2 text-center">
            <Badge kind="waiting">Small sample</Badge> These are {measured.chats.length} chats. That is too few to prove much, so measure it yourself.
          </p>
        )}
        <div className="mx-auto mt-12 grid max-w-5xl gap-12">
          {groups.filter(isLarge).map((group) => (
            <QuestionTrays key={group.id} group={group} />
          ))}
          <div className="grid gap-4 sm:gap-6 md:grid-cols-2">
            {groups.filter((group) => !isLarge(group)).map(({ id, question, model, chats }) => (
              <Tray key={id} id={id} title={`“${question}”`} chats={chats} note={model} isMixed />
            ))}
          </div>
        </div>
        <p className="mx-auto mt-8 max-w-3xl text-center text-[15px] text-pretty text-muted">
          {dates.join(', ')}, with {measured.app}. The kitchen is made up, and so are its two house facts: the flour is thirsty, and the oven is 25 degrees hotter than its dial. But nothing is rigged: bakery/kitchen.ts only gets the steps, and never knows if a recipe was read.
        </p>
        <div className="card mx-auto mt-10 max-w-3xl overflow-hidden">
          <CodeFile path="Measure it with your own key" code={'npm run measure -- --ask "Bake a rye bread for me, please." --chats 5'} />
          <p className="border-t border-line p-4 text-[15px] sm:px-5">Put ANTHROPIC_API_KEY or the key of another provider in .env.local first. It asks the same question without your skills and with them, and counts how many different ways the model took. It works for a skill of your own too.</p>
        </div>
      </div>
    </section>
  );
}

function QuestionTrays({ group: { id, question, model, chats } }: { group: Group }) {
  const sides = [false, true].map((withRecipe) => chats.filter((chat) => chat.withRecipe === withRecipe));
  return (
    <div>
      <h3 className="text-center text-xl font-bold tracking-tight text-balance">“{question}”</h3>
      <p className="mt-1 text-center text-[15px] text-muted">{model}</p>
      <div className={`mt-5 grid gap-4 sm:gap-6 ${sides.every((side) => side.length > 0) ? 'md:grid-cols-2' : 'mx-auto max-w-lg'}`}>
        {sides.map((side, index) => side.length > 0 && <Tray key={index} id={`${id}-${index}`} title={index ? 'With the recipe' : 'Without the recipe'} chats={side} />)}
      </div>
    </div>
  );
}

const count = (chats: MeasuredChat[]) => {
  const ways = countWays(chats);
  return chats.length === 1 ? '1 chat' : `${chats.length} chats, ${ways === 1 ? 'the same steps each time' : `${ways} different ways`}`;
};

/** A tray of breads. `isMixed` has both sides on it, so each bread says which one it is from. */
function Tray({ id, title, chats, note, isMixed = false }: { id: string; title: string; chats: MeasuredChat[]; note?: string; isMixed?: boolean }) {
  const details = isMixed ? [note, chats.length === 1 ? '1 chat' : `${chats.length} chats`] : [count(chats), costOf(chats)];
  return (
    <figure className="tray">
      <figcaption className="px-1 pb-3">
        <b className="text-[1.05rem] text-pretty">{title}</b>
        <span className="block text-[15px] text-ink-2">{details.filter(Boolean).join(', ')}</span>
      </figcaption>
      <ul className="tray-sheet">
        {chats.map((chat, index) => {
          const baked = bake(chat.steps, chat);
          return (
            <li key={index} className="text-center text-[13px] leading-tight">
              {isMixed && <span className="mb-1.5 block">{chat.withRecipe ? 'With the recipe' : 'Without the recipe'}</span>}
              <Bread baked={baked} id={`${id}-${index}`} />
              <span className="block font-semibold">{inShort(baked)}</span>
              <span className="block opacity-80">
                {chat.dialCelsius}° for {chat.minutes} min
              </span>
            </li>
          );
        })}
      </ul>
    </figure>
  );
}
