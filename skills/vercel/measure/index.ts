import { writeFileSync } from 'node:fs';
import { parseArgs } from 'node:util';

import { describe } from '@/art/baked';
import { bake } from '@/bakery/kitchen';
import type { Measured } from '@/bakery/measured';
import { createModel } from '@/lib/models';
import { PROVIDERS, type ProviderId } from '@/lib/providers';
import { connectInProcess } from '@/lib/server-tools';

import { askOnce, countDifferent, type Chat } from './ask';

const KEYS: Record<ProviderId, string> = {
  anthropic: 'ANTHROPIC_API_KEY',
  openai: 'OPENAI_API_KEY',
  google: 'GOOGLE_GENERATIVE_AI_API_KEY',
  openrouter: 'OPENROUTER_API_KEY',
};
const QUESTION = 'Bake a batch of croissants for me, please.';
const MOST_CHATS = 20;
const HELP = `Usage: npm run measure -- [--ask "a question"] [--chats 5] [--provider anthropic|openai|google|openrouter] [--save]
Put the key of one provider in .env.local first: ${Object.values(KEYS).join(', ')}.`;

function readCommand(args: string[]) {
  const { values } = parseArgs({ args, options: { ask: { type: 'string', default: QUESTION }, chats: { type: 'string', default: '5' }, provider: { type: 'string' }, save: { type: 'boolean', default: false } } });
  const chats = Number(values.chats);
  const provider = (values.provider ?? Object.keys(KEYS).find((id) => process.env[KEYS[id as ProviderId]])) as ProviderId | undefined;
  const apiKey = provider && KEYS[provider] && process.env[KEYS[provider]];
  if (!apiKey || !Number.isInteger(chats) || chats < 1 || chats > MOST_CHATS || !values.ask.trim()) throw new Error(HELP);
  return { question: values.ask.trim(), chats, provider, apiKey, save: values.save };
}

const howMany = (count: number) => `${count} ${count === 1 ? 'chat' : 'chats'}`;
const resultOf = ({ baked, says }: Chat) => (baked ? describe(bake(baked.steps, baked)) : says.split('\n')[0]);

/** Asks the same question again and again, without the recipes and with them, through the code of the chat. */
export async function measure(args: string[]) {
  const { question, chats, provider, apiKey, save } = readCommand(args);
  const model = await createModel(provider, apiKey);
  const { model: modelName } = PROVIDERS.find(({ id }) => id === provider)!;
  const client = await connectInProcess();
  console.log(`“${question}”\n${howMany(chats)} without the recipes and ${chats} with them, with ${modelName}, on your key.`);

  const all: Chat[] = [];
  for (const withRecipe of [false, true]) {
    console.log(withRecipe ? '\nWith the recipes' : '\nWithout the recipes');
    for (let number = 1; number <= chats; number++) {
      const chat = await askOnce(model, client, question, withRecipe);
      all.push(chat);
      console.log(`${String(number).padStart(3)}. ${[...chat.opened.map((page) => `read ${page}`), ...chat.calls].join(' → ') || 'no calls'}\n     ${resultOf(chat)} (${chat.tokens.toLocaleString('en-US')} tokens)`);
    }
    const side = all.filter((chat) => chat.withRecipe === withRecipe);
    console.log(`     ${howMany(chats)}, ${countDifferent(side)} different ${countDifferent(side) === 1 ? 'way' : 'ways'}`);
  }
  await client.close();
  if (save) saveChats(question, modelName, all);
}

function saveChats(question: string, model: string, all: Chat[]) {
  const date = new Date().toISOString().slice(0, 10);
  const chats = all.flatMap(({ baked, withRecipe, opened }) => (baked ? [{ question, model, date, withRecipe, opened, ...baked }] : []));
  if (new Set(chats.map(({ withRecipe }) => withRecipe)).size < 2) return console.log('\nNothing saved. The page needs a bread from both sides.');
  const measured: Measured = { isSample: chats.length < 10, app: 'the chat of this template', chats };
  writeFileSync('bakery/measured.json', `${JSON.stringify(measured, null, 2)}\n`);
  console.log(`\nSaved ${chats.length} breads in bakery/measured.json. Build again, and the page shows them.`);
}
