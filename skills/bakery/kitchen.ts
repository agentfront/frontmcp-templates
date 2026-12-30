export type Flour = 'wheat' | 'rye';

/** One thing a baker did. The dough remembers all of them, and nothing else. */
export type Step =
  | { do: 'mix'; flour: Flour; waterGrams: number }
  | { do: 'fold'; times: number }
  | { do: 'rest'; place: 'fridge' | 'counter'; minutes: number };

export interface Baking {
  dialCelsius: number;
  minutes: number;
}

export type Crust = 'pale' | 'golden' | 'dark' | 'burned';

/** What came out of the oven, as anybody can see it. Numbers go from 0 to 1. */
export interface Baked {
  /** Dough with layers makes croissants, and dough without them a loaf. */
  kind: 'croissants' | 'loaf';
  crust: Crust;
  /** 0 is raw dough, 0.5 is golden, 1 is coal. */
  brown: number;
  /** 1 is light and high, 0 is flat and heavy. */
  height: number;
  layers: number;
  /** How much of the butter ran out. */
  butterLost: number;
  /** A dry dough tears. */
  cracks: number;
}

/** This oven is hotter than its dial says. */
const HOTTER_BY = 25;
/** Our flour drinks more than others: grams of water for 1 kg. */
const THIRST = { wheat: 540, rye: 780 };

/** Minutes on the counter until it is as high as it gets, and the heat that makes it golden. */
const NEEDS = { croissants: { rise: 90, heat: 1710 }, loaf: { rise: 120, heat: 5850 } };
const MOST_LAYERS = 81;

const between = (low: number, value: number, high: number) => Math.min(high, Math.max(low, value));

interface Butter {
  /** 0 is from the fridge, and from 1 on it is soft. */
  warmth: number;
  folds: number;
  softFolds: number;
}

/** Folding warms the butter, and the fridge cools it. Soft butter runs out of the layers. */
function followButter(steps: Step[]): Butter {
  const butter: Butter = { warmth: 2, folds: 0, softFolds: 0 };
  for (const step of steps) {
    if (step.do === 'rest') butter.warmth += step.place === 'fridge' ? -step.minutes / 15 : step.minutes / 60;
    butter.warmth = Math.max(0, butter.warmth);
    if (step.do !== 'fold') continue;
    for (let fold = 0; fold < step.times; fold++) {
      if (butter.warmth > 1) butter.softFolds++;
      butter.folds++;
      butter.warmth++;
    }
  }
  return butter;
}

const minutesOnCounter = (steps: Step[]) => steps.reduce((sum, step) => sum + (step.do === 'rest' && step.place === 'counter' ? step.minutes : 0), 0);
/** The dough so far, in the words of a baker who looks at it. */
export function lookAt(steps: Step[]): string {
  const { warmth, folds, softFolds } = followButter(steps);
  const layers = folds ? `${Math.min(MOST_LAYERS * 9, 3 ** folds)} layers` : 'no layers yet';
  const butter = softFolds ? 'some butter ran out' : warmth > 1 ? 'the butter is soft' : 'the butter is firm';
  return `${layers}, ${butter}, ${minutesOnCounter(steps)} minutes risen`;
}

/** The bread follows from the steps alone. This file knows nothing about recipes, and never says what is right. */
export function bake(steps: Step[], { dialCelsius, minutes }: Baking): Baked {
  const { folds, softFolds } = followButter(steps);
  const kind = folds ? 'croissants' : 'loaf';
  const { rise, heat } = NEEDS[kind];
  const mixed = steps.find((step) => step.do === 'mix');
  const extraWater = mixed ? mixed.waterGrams - THIRST[mixed.flour] : 0;

  const brown = between(0, ((dialCelsius + HOTTER_BY - 100) * minutes) / heat / 2, 1);
  const crust: Crust = brown < 0.4 ? 'pale' : brown < 0.58 ? 'golden' : brown < 0.78 ? 'dark' : 'burned';

  const butterLost = folds ? softFolds / folds : 0;
  const risen = minutesOnCounter(steps) / rise;
  const collapsed = Math.max(0, risen - 2) / 2;
  const height = between(0, Math.min(1, risen) - collapsed - butterLost * 0.35 - Math.max(0, extraWater - 20) / 200, 1);
  const layers = 3 ** folds > MOST_LAYERS ? 1 : Math.round(3 ** folds * (1 - butterLost * 0.7));
  return { kind, crust, brown, height, layers, butterLost, cracks: between(0, (-15 - extraWater) / 60, 1) };
}
