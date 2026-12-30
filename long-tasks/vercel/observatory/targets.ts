export const TARGETS = {
  whirlpool: { name: 'Whirlpool Galaxy', short: 'Whirlpool', about: 'two galaxies that touch', stars: 34, colors: ['#05070f', '#141a3c', '#35397a', '#7a6bb8', '#d9a9c0', '#ffe6c4', '#ffffff'] },
  sombrero: { name: 'Sombrero Galaxy', short: 'Sombrero', about: 'a galaxy seen from its side', stars: 26, colors: ['#070609', '#241a2b', '#5a3a42', '#a8694c', '#e8a964', '#ffe3ad', '#ffffff'] },
  ring: { name: 'Ring Nebula', short: 'Ring', about: 'the shell of a dying star', stars: 40, colors: ['#04080d', '#0c2236', '#14506b', '#1f938f', '#7fd0a2', '#ffd9a0', '#ffffff'] },
} as const;

export type TargetId = keyof typeof TARGETS;
export const TARGET_IDS = Object.keys(TARGETS) as [TargetId, ...TargetId[]];
