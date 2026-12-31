import { isPassword, modeOf } from '@/harbor/access';
import { isWithinLimit } from '@/harbor/limits';
import { MAIN_HARBOR } from '@/harbor/store';

import { PAGE_APP } from './ai-apps';

/** Who stands behind a request. Only the route fills this in, never a form or an address. */
export interface Visitor {
  request: Request;
  /** The harbor this browser holds the key to. */
  harbor?: string;
  /** True when this app itself signs in, for its own page. */
  isThisApp?: boolean;
}

type Answer = { ok: true; sub: string } | { ok: false; message: string };

const refuse = (message: string): Answer => ({ ok: false, message });

/** Decides whose harbor an AI app gets. It is always the one of the browser that presses the button. */
export async function whoSignsIn(visitor: Visitor | undefined, clientId: string | undefined, password = ''): Promise<Answer> {
  if (!visitor) return refuse('Start again from your AI app.');
  const { harbor, request, isThisApp } = visitor;
  // Nobody else may use the page's own client
  if ((clientId === PAGE_APP.clientId) !== Boolean(isThisApp)) return refuse('This app can not sign in here.');
  if (modeOf() === 'private' || isThisApp) return harbor ? { ok: true, sub: harbor } : refuse('This browser has no harbor yet. Open the page of this server once, then try again.');
  if (!(await isWithinLimit('sign-in', request))) return refuse('Too many tries. Wait 15 minutes.');
  return isPassword(password) ? { ok: true, sub: MAIN_HARBOR } : refuse('This is not the password.');
}
