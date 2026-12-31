import type { Baking, Step } from './kitchen';
import data from './measured.json';

/** One chat with a real model, and what it did in the kitchen. */
export interface MeasuredChat extends Baking {
  question: string;
  model: string;
  date: string;
  withRecipe: boolean;
  /** The pages of recipes that the model opened. */
  opened: string[];
  steps: Step[];
  costUsd?: number;
}

export interface Measured {
  /** Only a few chats, until the full measurement is there. */
  isSample: boolean;
  /** The app the model ran in. */
  app: string;
  chats: MeasuredChat[];
}

export const measured = data as Measured;

/** How many different ways these chats baked. */
export const countWays = (chats: MeasuredChat[]) => new Set(chats.map(({ steps, dialCelsius, minutes }) => JSON.stringify([steps, dialCelsius, minutes]))).size;
