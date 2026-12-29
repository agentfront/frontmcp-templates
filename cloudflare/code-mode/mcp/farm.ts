/** A made-up farm. Swap it for your own database or API. */

export const CROPS = ['wheat', 'barley', 'potatoes', 'carrots', 'lentils'] as const;
export type CropName = (typeof CROPS)[number];

export const crops: Record<CropName, { minMoisture: number; tonnesPerHectare: number; pricePerTonne: number; sown: string; harvest: string }> = {
  wheat: { minMoisture: 22, tonnesPerHectare: 7.2, pricePerTonne: 214, sown: 'October', harvest: 'July' },
  barley: { minMoisture: 20, tonnesPerHectare: 6.1, pricePerTonne: 187, sown: 'March', harvest: 'July' },
  potatoes: { minMoisture: 34, tonnesPerHectare: 41, pricePerTonne: 265, sown: 'April', harvest: 'September' },
  carrots: { minMoisture: 31, tonnesPerHectare: 52, pricePerTonne: 178, sown: 'May', harvest: 'October' },
  lentils: { minMoisture: 18, tonnesPerHectare: 1.9, pricePerTonne: 690, sown: 'April', harvest: 'August' },
};

export interface Field {
  id: string;
  name: string;
  crop: CropName;
  hectares: number;
  /** The middle of what its moisture sensor reads, in percent. */
  moisture: number;
  soil: 'clay' | 'loam' | 'sand';
}

export const fields: Field[] = [
  { id: 'F-1', name: 'Hilltop', crop: 'wheat', hectares: 12, moisture: 18, soil: 'sand' },
  { id: 'F-2', name: 'Long Acre', crop: 'wheat', hectares: 18, moisture: 27, soil: 'loam' },
  { id: 'F-3', name: 'Mill', crop: 'barley', hectares: 9, moisture: 24, soil: 'loam' },
  { id: 'F-4', name: 'Chapel', crop: 'lentils', hectares: 6, moisture: 23, soil: 'clay' },
  { id: 'F-5', name: 'Brook', crop: 'potatoes', hectares: 7, moisture: 41, soil: 'loam' },
  { id: 'F-6', name: 'Stony', crop: 'potatoes', hectares: 8, moisture: 29, soil: 'sand' },
  { id: 'F-7', name: 'Oak', crop: 'carrots', hectares: 5, moisture: 36, soil: 'loam' },
  { id: 'F-8', name: 'Fox', crop: 'carrots', hectares: 6, moisture: 26, soil: 'sand' },
  { id: 'F-9', name: 'Marsh', crop: 'barley', hectares: 11, moisture: 33, soil: 'clay' },
  { id: 'F-10', name: 'Station', crop: 'wheat', hectares: 14, moisture: 25, soil: 'loam' },
  { id: 'F-11', name: 'Lower', crop: 'potatoes', hectares: 9, moisture: 38, soil: 'clay' },
  { id: 'F-12', name: 'Orchard', crop: 'lentils', hectares: 4, moisture: 15, soil: 'sand' },
];

const round = (value: number) => Math.round(value * 100) / 100;
const clock = (minutes: number) => `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;

/** What the probe of a field sent in the last day: one reading every 15 minutes, a little wetter before dawn. */
export const moistureOf = (field: Field) =>
  Array.from({ length: 96 }, (_, index) => {
    const swing = 1.5 * Math.cos(((index - 16) / 96) * 2 * Math.PI);
    return { time: clock(index * 15), percent: round(field.moisture + swing) };
  });

/** What the harvester weighed at 80 spots of a field, in tonnes for each hectare. */
export const yieldOf = (field: Field) =>
  Array.from({ length: 80 }, (_, index) => {
    const share = 1 + (((index * 7) % 80) - 39.5) / 400;
    return { spot: index + 1, tonnesPerHectare: round(crops[field.crop].tonnesPerHectare * share) };
  });

export const nights = [
  { night: 'tonight', rainMillimetres: 0, lowest: 9, wind: 11 },
  { night: 'tomorrow', rainMillimetres: 1, lowest: 7, wind: 18 },
  { night: 'in two days', rainMillimetres: 14, lowest: 6, wind: 31 },
];

export const tank = { capacityLitres: 900_000, litres: 558_000 };

export const pumps = [
  { id: 'P-1', name: 'River pump', litresPerMinute: 1_400, isRunning: false },
  { id: 'P-2', name: 'Well pump', litresPerMinute: 600, isRunning: true },
];

export const machines = [
  { id: 'M-1', name: 'Blue tractor', kind: 'tractor', fuelPercent: 74, busyOn: ['Monday', 'Thursday'] },
  { id: 'M-2', name: 'Old tractor', kind: 'tractor', fuelPercent: 31, busyOn: ['Tuesday'] },
  { id: 'M-3', name: 'Harvester', kind: 'harvester', fuelPercent: 88, busyOn: ['Friday', 'Saturday'] },
  { id: 'M-4', name: 'Sprayer', kind: 'sprayer', fuelPercent: 52, busyOn: ['Wednesday'] },
];

export const repairs = [
  { id: 'R-1', machineId: 'M-2', problem: 'Worn brake pads', isDone: false },
  { id: 'R-2', machineId: 'M-4', problem: 'Blocked nozzle', isDone: true },
];

export const silos = [
  { id: 'S-1', name: 'North silo', crop: 'wheat', tonnes: 140, capacityTonnes: 300 },
  { id: 'S-2', name: 'South silo', crop: 'barley', tonnes: 95, capacityTonnes: 180 },
];

export const buyers = [
  { id: 'B-1', name: 'Hearth Bakery', buys: 'wheat', city: 'Ghent' },
  { id: 'B-2', name: 'Copper Brewery', buys: 'barley', city: 'Leuven' },
  { id: 'B-3', name: 'Market Hall', buys: 'potatoes', city: 'Antwerp' },
];

export const contracts = [
  { id: 'C-1', buyerId: 'B-1', crop: 'wheat', tonnes: 120, dueIn: 'August' },
  { id: 'C-2', buyerId: 'B-2', crop: 'barley', tonnes: 60, dueIn: 'July' },
  { id: 'C-3', buyerId: 'B-3', crop: 'potatoes', tonnes: 400, dueIn: 'October' },
];

export const people = [
  { id: 'E-1', name: 'Maya', role: 'Farm manager', worksOn: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'] },
  { id: 'E-2', name: 'Tomas', role: 'Machines', worksOn: ['Monday', 'Wednesday', 'Friday'] },
  { id: 'E-3', name: 'Ines', role: 'Water and soil', worksOn: ['Tuesday', 'Thursday', 'Saturday'] },
];

export const tasks = [
  { id: 'T-1', title: 'Clean the river pump filter', personId: 'E-3', isDone: false },
  { id: 'T-2', title: 'Order new brake pads', personId: 'E-2', isDone: false },
  { id: 'T-3', title: 'Walk the Chapel fence', personId: 'E-1', isDone: true },
];
