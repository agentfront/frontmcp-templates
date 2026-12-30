import { createHmac } from 'node:crypto';

import { askServer, type Exchange } from '@/lib/mcp-request';
import { handleServerRequest } from '@/mcp/server';

import { claimsOf } from './page-keys';
import { residents } from './residents';
import { mainSecret } from './secrets';
import { siteAddress } from './site-address';
import { whoAsks } from './who-asks';

export const ATTACKS = ['no-key', 'changed-name', 'other-server', 'old-key', 'neighbor', 'hidden-tool'] as const;
export type Attack = (typeof ATTACKS)[number];

/** What happened, with the key left out. `isStopped` is read from the answer, never assumed. */
export interface AttackResult extends Exchange {
  attack: Attack;
  isStopped: boolean;
  /** What was changed in the key. */
  changed?: { what: string; from: string; to: string };
}

const SEPARATOR = '.';
const encode = (value: unknown) => Buffer.from(JSON.stringify(value)).toString('base64url');

/** The same key with other words in it. The old seal stays on it, because nobody outside can make a new one. */
function changeWords(token: string, change: object): string {
  const [head, , signature] = token.split(SEPARATOR);
  return [head, encode({ ...claimsOf(token), ...change }), signature].join(SEPARATOR);
}

/** A key with a good seal that must not work: too old, or for another server. It is never good for this one. */
function sealUselessKey(token: string, change: { exp: number } | { aud: string }): string {
  const words = [encode({ alg: 'HS256', typ: 'JWT' }), encode({ ...claimsOf(token), ...change })].join(SEPARATOR);
  return [words, createHmac('sha256', mainSecret()).update(words).digest('base64url')].join(SEPARATOR);
}

const send = (_url: string, init: RequestInit) => handleServerRequest(new Request(`${siteAddress()}/mcp`, init));
const call = (name: string, token?: string, input: object = {}) => askServer(`${siteAddress()}/mcp`, 'tools/call', { name, arguments: input }, token, send);

const isRefused = ({ status, answer }: Exchange) => status === 401 || Boolean(answer.error) || answer.result?.isError === true;

const DAY = 24 * 60 * 60;

/** Tries to get in, with fixed requests to this very server. `token` is the key of the person the attacker is. */
export async function tryToGetIn(attack: Attack, token: string): Promise<AttackResult> {
  const { sub, aud, exp } = claimsOf(token);
  const report = (exchange: Exchange, changed?: AttackResult['changed']): AttackResult => ({ ...exchange, attack, changed, isStopped: isRefused(exchange) });

  switch (attack) {
    case 'no-key':
      return report(await call('get_my_mail'));
    case 'changed-name': {
      const other = sub === 'demo:olive' ? { sub: 'demo:mia' } : { sub: 'demo:olive', email: residents.find(({ isCaretaker }) => isCaretaker)?.email };
      return report(await call('get_my_mail', changeWords(token, other)), { what: 'sub', from: String(sub), to: other.sub });
    }
    case 'other-server': {
      const elsewhere = 'https://another-house.example/mcp';
      return report(await call('get_my_mail', sealUselessKey(token, { aud: elsewhere })), { what: 'aud', from: String([aud].flat()[0]), to: elsewhere });
    }
    case 'old-key': {
      const yesterday = Math.floor(Date.now() / 1000) - DAY;
      return report(await call('get_my_mail', sealUselessKey(token, { exp: yesterday })), { what: 'exp', from: new Date(Number(exp) * 1000).toISOString(), to: new Date(yesterday * 1000).toISOString() });
    }
    case 'neighbor': {
      const neighbor = whoAsks(claimsOf(token))?.apartment === 4 ? 2 : 4;
      return report(await call('get_my_mail', token, { apartment: neighbor }));
    }
    case 'hidden-tool':
      return report(await call('find_full_mailboxes', token));
  }
}
