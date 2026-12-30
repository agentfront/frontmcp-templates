/** Every visitor of the page sits in a hall of their own, so nobody takes a seat from them. AI apps share the main one. */
export const HALL_HEADER = 'x-hall';
export const MAIN_HALL = 'main';

const HALL = /^[0-9a-f-]{36}$/;

export function hallOf(headers: Headers): string {
  const hall = headers.get(HALL_HEADER) ?? '';
  return HALL.test(hall) ? hall : MAIN_HALL;
}
