import { isPassword, modeOf } from '@/harbour/access';
import { isWithinLimit } from '@/harbour/limits';
import { MAIN_HARBOUR } from '@/harbour/store';

import { PAGE_APP } from './ai-apps';

/** Who stands behind a request. Only the route fills this in, never a form or an address. */
export interface Visitor {
  request: Request;
  /** The harbour this browser holds the key to. */
  harbour?: string;
  /** True when this app itself signs in, for its own page. */
  isThisApp?: boolean;
}

type Answer = { ok: true; sub: string } | { ok: false; message: string };

const refuse = (message: string): Answer => ({ ok: false, message });

/** Decides whose harbour an AI app gets. It is always the one of the browser that presses the button. */
export async function whoSignsIn(visitor: Visitor | undefined, clientId: string | undefined, password = ''): Promise<Answer> {
  if (!visitor) return refuse('Start again from your AI app.');
  const { harbour, request, isThisApp } = visitor;
  // Nobody else may use the page's own client
  if ((clientId === PAGE_APP.clientId) !== Boolean(isThisApp)) return refuse('This app can not sign in here.');
  if (modeOf() === 'private' || isThisApp) return harbour ? { ok: true, sub: harbour } : refuse('This browser has no harbour yet. Open the page of this server once, then try again.');
  if (!(await isWithinLimit('sign-in', request))) return refuse('Too many tries. Wait 15 minutes.');
  return isPassword(password) ? { ok: true, sub: MAIN_HARBOUR } : refuse('This is not the password.');
}
