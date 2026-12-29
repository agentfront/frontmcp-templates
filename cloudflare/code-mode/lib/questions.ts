/** Calls a tool and returns its answer. */
export type Call = <Answer>(tool: string, input: Record<string, unknown>) => Promise<Answer>;

export interface Question {
  id: string;
  ask: string;
  /** What a model searches for, and the tools it then reads about. */
  queries: string[];
  tools: string[];
  /** The script that answers it. */
  script: string;
  /** The same calls, made one by one. */
  oneByOne: (call: Call) => Promise<unknown>;
  /** How an AI would put the answer, and what lights up in the drawing. */
  tell: (answer: never) => { reply: string; lit: string[] };
}

interface Field {
  id: string;
  name: string;
  crop: string;
  hectares: number;
}

interface Supply {
  needed: number;
  litres: number;
  dry: string[];
}

interface Total {
  euros: number;
  best: string;
  bestFields: string[];
}

const average = (numbers: number[]) => numbers.reduce((sum, number) => sum + number, 0) / numbers.length;
const cropsOf = (fields: Field[]) => [...new Set(fields.map(({ crop }) => crop))];

/** The dry fields, found by a script and then by the same calls one by one. Two questions start with them. */
const FIND_DRY = `const { nights } = await callTool('get_rain_forecast', { nights: 1 });
const isRainy = nights[0].rainMillimetres >= 5;

const { fields } = await callTool('list_fields', {});
const needs = {};
for (const crop of new Set(fields.map((field) => field.crop))) {
  needs[crop] = (await callTool('get_crop', { crop })).minMoisture;
}

const dry = [];
for (const field of fields) {
  const { readings } = await callTool('get_soil_moisture', { fieldId: field.id });
  const average = readings.reduce((sum, { percent }) => sum + percent, 0) / readings.length;
  if (!isRainy && average < needs[field.crop]) dry.push({ id: field.id, name: field.name });
}`;

async function findDry(call: Call): Promise<Pick<Field, 'id' | 'name'>[]> {
  const { nights } = await call<{ nights: { rainMillimetres: number }[] }>('get_rain_forecast', { nights: 1 });
  const isRainy = nights[0]!.rainMillimetres >= 5;

  const { fields } = await call<{ fields: Field[] }>('list_fields', {});
  const needs: Record<string, number> = {};
  for (const crop of cropsOf(fields)) needs[crop] = (await call<{ minMoisture: number }>('get_crop', { crop })).minMoisture;

  const dry = [];
  for (const { id, name, crop } of fields) {
    const { readings } = await call<{ readings: { percent: number }[] }>('get_soil_moisture', { fieldId: id });
    if (!isRainy && average(readings.map(({ percent }) => percent)) < needs[crop]!) dry.push({ id, name });
  }
  return dry;
}

const DRY_QUERIES = ['list the fields', 'soil moisture of a field', 'moisture a crop needs', 'rain tonight'];
const DRY_TOOLS = ['list_fields', 'get_soil_moisture', 'get_crop', 'get_rain_forecast'];

export const questions: Question[] = [
  {
    id: 'water',
    ask: 'Which fields need water tonight?',
    queries: DRY_QUERIES,
    tools: DRY_TOOLS,
    script: `${FIND_DRY}\nreturn dry;`,
    oneByOne: findDry,
    tell: (dry: Field[]) => ({
      reply: dry.length ? `${listNames(dry.map(({ name }) => name))}. The rest are wet enough.` : 'None of them.',
      lit: dry.map(({ id }) => id),
    }),
  },
  {
    id: 'harvest',
    ask: 'What is this harvest worth?',
    queries: ['list the fields', 'yield measured on a field', 'price of a crop today'],
    tools: ['list_fields', 'get_yield_map', 'get_market_price'],
    script: `const { fields } = await callTool('list_fields', {});
const prices = {};
for (const crop of new Set(fields.map((field) => field.crop))) {
  prices[crop] = (await callTool('get_market_price', { crop })).eurosPerTonne;
}

const worth = {};
for (const { id, crop, hectares } of fields) {
  const { spots } = await callTool('get_yield_map', { fieldId: id });
  const yielded = spots.reduce((sum, spot) => sum + spot.tonnesPerHectare, 0) / spots.length;
  worth[crop] = (worth[crop] ?? 0) + yielded * hectares * prices[crop];
}

const [best] = Object.keys(worth).sort((one, other) => worth[other] - worth[one]);
const euros = Math.round(Object.values(worth).reduce((sum, value) => sum + value, 0));
return { euros, best, bestFields: fields.filter((field) => field.crop === best).map((field) => field.id) };`,
    async oneByOne(call) {
      const { fields } = await call<{ fields: Field[] }>('list_fields', {});
      const prices: Record<string, number> = {};
      for (const crop of cropsOf(fields)) prices[crop] = (await call<{ eurosPerTonne: number }>('get_market_price', { crop })).eurosPerTonne;

      const worth: Record<string, number> = {};
      for (const { id, crop, hectares } of fields) {
        const { spots } = await call<{ spots: { tonnesPerHectare: number }[] }>('get_yield_map', { fieldId: id });
        worth[crop] = (worth[crop] ?? 0) + average(spots.map(({ tonnesPerHectare }) => tonnesPerHectare)) * hectares * prices[crop]!;
      }

      const [best] = Object.keys(worth).sort((one, other) => worth[other]! - worth[one]!);
      const euros = Math.round(Object.values(worth).reduce((sum, value) => sum + value, 0));
      return { euros, best, bestFields: fields.filter(({ crop }) => crop === best).map(({ id }) => id) };
    },
    tell: ({ euros, best, bestFields }: Total) => ({
      reply: `About €${(Math.round(euros / 1_000) * 1_000).toLocaleString('en-US')}. The ${best} bring in the most.`,
      lit: bestFields,
    }),
  },
  {
    id: 'supply',
    ask: 'Is there enough water for tonight?',
    queries: [...DRY_QUERIES, 'litres a field got', 'how full is the water tank'],
    tools: [...DRY_TOOLS, 'get_watering_log', 'get_water_tank'],
    script: `${FIND_DRY}

let needed = 0;
for (const { id } of dry) {
  const { log } = await callTool('get_watering_log', { fieldId: id });
  needed += log[0].litres;
}
const { litres } = await callTool('get_water_tank', {});
return { needed, litres, dry: dry.map(({ id }) => id) };`,
    async oneByOne(call) {
      const dry = await findDry(call);
      let needed = 0;
      for (const { id } of dry) {
        const { log } = await call<{ log: { litres: number }[] }>('get_watering_log', { fieldId: id });
        needed += log[0]!.litres;
      }
      const { litres } = await call<{ litres: number }>('get_water_tank', {});
      return { needed, litres, dry: dry.map(({ id }) => id) };
    },
    tell: ({ needed, litres, dry }: Supply) => ({
      reply: `${needed <= litres ? 'Yes' : 'No'}. The dry fields take ${needed.toLocaleString('en-US')} litres, and the tank holds ${litres.toLocaleString('en-US')}.`,
      lit: ['tank', ...dry],
    }),
  },
];

const listNames = (names: string[]) => (names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names.join(''));
