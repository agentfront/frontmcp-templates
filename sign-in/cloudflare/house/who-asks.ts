import { demoPeople } from './demo-people';
import { residents, type Resident } from './residents';
import { signInMode } from './setup';

/** What stands in a key. The server checked its seal before anything here reads it. */
export type Claims = Readonly<Record<string, unknown>>;

/** The one place that decides who asks. The tools and the caretaker rule both come here. */
export function whoAsks(claims: Claims): Resident | undefined {
  if (signInMode() === 'demo') return demoPeople.find(({ id }) => claims.sub === `demo:${id}`);

  // The provider did not check this address, so it could be anybody's
  if (claims.email_verified === false || typeof claims.email !== 'string') return undefined;
  const email = claims.email.toLowerCase();
  return residents.find((resident) => resident.email.toLowerCase() === email);
}
