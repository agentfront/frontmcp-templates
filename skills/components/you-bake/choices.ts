import type { Step } from '@/bakery/kitchen';

const mix = (waterGrams: number): Step[] => [{ do: 'mix', flour: 'wheat', waterGrams }];
const fridge = (minutes: number): Step => ({ do: 'rest', place: 'fridge', minutes });
const fold = (times: number): Step => ({ do: 'fold', times });
const rise = (minutes: number): Step[] => [{ do: 'rest', place: 'counter', minutes }];

export interface Choice<Value> {
  label: string;
  value: Value;
}

interface DoughStation {
  title: string;
  tool: string;
  choices: Choice<Step[]>[];
}

/** One press is one or more calls of a tool. No choice says if it is right for this kitchen. */
export const STATIONS: DoughStation[] = [
  { title: 'How much water for 1 kg of flour?', tool: 'mix_dough', choices: [500, 540, 600].map((grams) => ({ label: `${grams} g`, value: mix(grams) })) },
  {
    title: 'How do you fold in the butter?',
    tool: 'rest_dough, fold_dough',
    choices: [
      { label: 'Fold 3 times', value: [fold(3)] },
      { label: 'Fridge, then fold 3 times', value: [fridge(30), fold(3)] },
      { label: 'Fridge before and after each fold', value: [fridge(30), fold(1), fridge(20), fold(1), fridge(20), fold(1), fridge(20)] },
    ],
  },
  { title: 'How long does it rise?', tool: 'rest_dough', choices: [30, 90, 270].map((minutes) => ({ label: minutes < 60 ? `${minutes} min` : `${minutes / 60} h`, value: rise(minutes) })) },
];

export const MINUTES = 18;
export const DIALS: Choice<number>[] = [150, 170, 200, 230].map((dial) => ({ label: String(dial), value: dial }));
