/** Money is counted in whole cents, so nothing is lost in rounding. */
export function toCents(euros: number): number | undefined {
  const cents = Math.round(euros * 100);
  const isWhole = Math.abs(euros * 100 - cents) < 1e-6;
  return isWhole && Number.isSafeInteger(cents) ? cents : undefined;
}

export const toEuros = (cents: number) => cents / 100;

export const formatEuros = (cents: number) => `€${toEuros(cents).toFixed(cents % 100 ? 2 : 0)}`;
