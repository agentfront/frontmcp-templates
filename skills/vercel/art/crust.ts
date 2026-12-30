const CRUSTS = [
  { at: 0, light: '#fbf1dc', middle: '#f3e0ba', deep: '#dcbf8c', line: '#c9a870' },
  { at: 0.38, light: '#fbe2ad', middle: '#f0c27a', deep: '#cf9145', line: '#b87a34' },
  { at: 0.5, light: '#ffd58a', middle: '#e59a3c', deep: '#b1601c', line: '#8f4a14' },
  { at: 0.66, light: '#c98042', middle: '#95501f', deep: '#5c2c10', line: '#42200c' },
  { at: 0.85, light: '#6b4a35', middle: '#3c271b', deep: '#1f1410', line: '#120b08' },
  { at: 1, light: '#4a4441', middle: '#272321', deep: '#12100f', line: '#080707' },
];

const mix = (from: string, to: string, share: number) =>
  `#${[1, 3, 5].map((at) => Math.round(parseInt(from.slice(at, at + 2), 16) * (1 - share) + parseInt(to.slice(at, at + 2), 16) * share).toString(16).padStart(2, '0')).join('')}`;

/** The colors of a crust, from raw dough at 0 to coal at 1. */
export function crustOf(brown: number) {
  const next = Math.max(1, CRUSTS.findIndex(({ at }) => at >= brown));
  const [from, to] = [CRUSTS[next - 1]!, CRUSTS[next]!];
  const share = (brown - from.at) / (to.at - from.at);
  return { light: mix(from.light, to.light, share), middle: mix(from.middle, to.middle, share), deep: mix(from.deep, to.deep, share), line: mix(from.line, to.line, share) };
}

export const round = (value: number) => Math.round(value * 10) / 10;
