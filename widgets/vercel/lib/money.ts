/** Money is counted in whole cents, so nothing is lost in rounding. */
export const toEuros = (cents: number) => cents / 100;

export const formatEuros = (cents: number) => `€${toEuros(cents).toFixed(cents % 100 ? 2 : 0)}`;
