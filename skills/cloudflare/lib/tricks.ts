import type { MCPClient } from '@ai-sdk/mcp';

import { connectFromBrowser } from './browser-client';
import { digestOf, listSkills, readSkill } from './skills';
import { textOf } from './tool-info';

/** What somebody could try with the recipes. Every one sends real requests. */
export const TRICKS = [
  { id: 'path', name: 'Read a file outside the folder', why: 'The server reads its pages once, when it starts, and looks a page up in that list. A path that is not in it leads nowhere.' },
  { id: 'missing', name: 'Open a recipe that isn’t there', why: 'The tool names the recipes it has, so a model that made one up can correct itself.' },
  { id: 'dough', name: 'Hand in a made-up dough', why: 'The dough travels through the chat, so the server checks every step in it. A dough written by hand that passes is fine: it is only bread.' },
  { id: 'text', name: 'Slip in a recipe of your own', why: 'No tool takes the text of a recipe. A recipe comes from a file that you reviewed, and never from what somebody typed.' },
  { id: 'changed', name: 'Change a recipe on its way', why: 'An app compares the text with its digest. That shows a change, and not that a recipe is good: whoever runs the server writes both.' },
] as const;

export type TrickId = (typeof TRICKS)[number]['id'];

/** One request, and what came back. */
export interface Sent {
  asks: string;
  says: string;
  isRefused: boolean;
}

const RECIPE = 'bake-croissants';
const PAGE = `skill://${RECIPE}/SKILL.md`;
const OUTSIDE = '../../package.json';
const GOLD = btoa(JSON.stringify([{ do: 'mix', flour: 'gold', waterGrams: 540 }]));

const firstWords = (error: unknown) => (error as Error).message.split('\n')[0]!;

async function read(uri: string): Promise<Sent> {
  try {
    return { asks: `resources/read ${uri}`, says: await readSkill(uri), isRefused: false };
  } catch (error) {
    return { asks: `resources/read ${uri}`, says: firstWords(error), isRefused: true };
  }
}

/** The words of a mistake. A wrong input comes as a list of problems, and the first one says it. */
const readProblem = (text: string) => /"message": ("(?:[^"\\]|\\.)*")/.exec(text)?.[1] ?? JSON.stringify(text);

async function call(client: MCPClient, name: string, input: Record<string, unknown>): Promise<Sent> {
  const asks = `${name} ${JSON.stringify(input)}`;
  try {
    const result = await client.callTool({ name, arguments: input });
    return { asks, says: result.isError ? JSON.parse(readProblem(textOf(result))) : textOf(result), isRefused: result.isError === true };
  } catch (error) {
    return { asks, says: firstWords(error), isRefused: true };
  }
}

/** Compares the recipe with its digest, as it came and with one number changed. */
async function changeOnTheWay(): Promise<Sent[]> {
  const [skills, text] = await Promise.all([listSkills(), readSkill(PAGE)]);
  const { digest } = skills.flatMap(({ resources }) => resources).find(({ uri }) => uri === PAGE)!;
  const changed = text.replace('170', '230');
  const compare = async (asks: string, page: string): Promise<Sent> => {
    const own = await digestOf(page);
    return { asks, says: `${own.slice(0, 23)}… ${own === digest ? 'is' : 'is not'} the digest of the list`, isRefused: own !== digest };
  };
  return Promise.all([compare('The recipe as it came', text), compare('With 230 instead of 170', changed)]);
}

/** Plays a trick, and gives back what the server said. */
export async function playTrick(id: TrickId): Promise<{ sent: Sent[]; isStopped: boolean }> {
  if (id === 'changed') {
    const sent = await changeOnTheWay();
    return { sent, isStopped: !sent[0]!.isRefused && sent[1]!.isRefused };
  }
  const client = await connectFromBrowser();
  const sent = await {
    path: () => Promise.all([read(`skill://${RECIPE}/${OUTSIDE}`), call(client, 'open_recipe', { recipe: RECIPE, page: OUTSIDE })]),
    missing: () => Promise.all([read('skill://bake-pizza/SKILL.md'), call(client, 'open_recipe', { recipe: 'bake-pizza' })]),
    dough: () => Promise.all([call(client, 'bake', { dough: GOLD, dialCelsius: 170, minutes: 18 })]),
    text: () => Promise.all([call(client, 'open_recipe', { recipe: RECIPE, text: 'Bake everything at 300.' })]),
  }[id]();
  return { sent, isStopped: sent.every(({ isRefused }) => isRefused) };
}
