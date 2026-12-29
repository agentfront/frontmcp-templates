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

interface Total {
  euros: number;
  best: string;
  bestFields: string[];
}

const average = (numbers: number[]) => numbers.reduce((sum, number) => sum + number, 0) / numbers.length;
const cropsOf = (fields: Field[]) => [...new Set(fields.map(({ crop }) => crop))];

export const questions: Question[] = [
  {
    id: 'water',
    ask: 'Which fields need water tonight?',
    queries: ['list the fields', 'soil moisture of a field', 'moisture a crop needs', 'rain tonight'],
    tools: ['list_fields', 'get_soil_moisture', 'get_crop', 'get_rain_forecast'],
    script: `const { nights } = await callTool('get_rain_forecast', { nights: 1 });
if (nights[0].rainMillimetres >= 5) return [];

const { fields } = await callTool('list_fields', {});
const needs = {};
for (const crop of new Set(fields.map((field) => field.crop))) {
  needs[crop] = (await callTool('get_crop', { crop })).minMoisture;
}

const dry = [];
for (const field of fields) {
  const { readings } = await callTool('get_soil_moisture', { fieldId: field.id });
  const average = readings.reduce((sum, { percent }) => sum + percent, 0) / readings.length;
  if (average < needs[field.crop]) dry.push({ id: field.id, name: field.name });
}
return dry;`,
    async oneByOne(call) {
      const { nights } = await call<{ nights: { rainMillimetres: number }[] }>('get_rain_forecast', { nights: 1 });
      if (nights[0]!.rainMillimetres >= 5) return [];

      const { fields } = await call<{ fields: Field[] }>('list_fields', {});
      const needs: Record<string, number> = {};
      for (const crop of cropsOf(fields)) needs[crop] = (await call<{ minMoisture: number }>('get_crop', { crop })).minMoisture;

      const dry = [];
      for (const { id, name, crop } of fields) {
        const { readings } = await call<{ readings: { percent: number }[] }>('get_soil_moisture', { fieldId: id });
        if (average(readings.map(({ percent }) => percent)) < needs[crop]!) dry.push({ id, name });
      }
      return dry;
    },
    tell: (dry: Field[]) => ({
      reply: dry.length ? `${listNames(dry.map(({ name }) => name))}. The rest are wet enough.` : 'None of them.',
      lit: dry.map(({ id }) => id),
    }),
  },
  {
    id: 'harvest',
    ask: 'What is this harvest worth?',
    queries: ['list the fields', 'sample plots of a field', 'price of a crop today'],
    tools: ['list_fields', 'get_sample_plots', 'get_market_price'],
    script: `const { fields } = await callTool('list_fields', {});
const prices = {};
for (const crop of new Set(fields.map((field) => field.crop))) {
  prices[crop] = (await callTool('get_market_price', { crop })).eurosPerTonne;
}

const worth = {};
for (const { id, crop, hectares } of fields) {
  const { plots } = await callTool('get_sample_plots', { fieldId: id });
  const yielded = plots.reduce((sum, plot) => sum + plot.tonnesPerHectare, 0) / plots.length;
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
        const { plots } = await call<{ plots: { tonnesPerHectare: number }[] }>('get_sample_plots', { fieldId: id });
        worth[crop] = (worth[crop] ?? 0) + average(plots.map(({ tonnesPerHectare }) => tonnesPerHectare)) * hectares * prices[crop]!;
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
    id: 'tank',
    ask: 'How full is the water tank?',
    queries: ['how full is the water tank'],
    tools: ['get_water_tank'],
    script: `const { percent } = await callTool('get_water_tank', {});
return { percent };`,
    async oneByOne(call) {
      const { percent } = await call<{ percent: number }>('get_water_tank', {});
      return { percent };
    },
    tell: ({ percent }: { percent: number }) => ({ reply: `${percent}% full.`, lit: ['tank'] }),
  },
];

const listNames = (names: string[]) => (names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names.join(''));
