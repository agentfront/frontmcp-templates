export interface Resident {
  apartment: number;
  isCaretaker?: boolean;
}

/** Who lives where, once you use a real provider. Only an address the provider has checked opens a door. */
export const residents: (Resident & { email: string })[] = [
  { email: 'you@example.com', apartment: 2 },
  { email: 'neighbor@example.com', apartment: 4 },
  { email: 'caretaker@example.com', apartment: 1, isCaretaker: true },
];
