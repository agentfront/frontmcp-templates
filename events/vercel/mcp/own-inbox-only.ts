import { EventSubscribeHook, InvalidInputError, Plugin, type FlowCtxOf } from '@frontmcp/sdk';
import { validateOutboundUrl } from '@frontmcp/utils';

import { originOf } from '@/lib/origin';

/** Whether an address is the inbox of this very server, as the request before it names it. */
function isOwnInbox(address: string, request: Request | undefined): boolean {
  return request !== undefined && address.startsWith(`${originOf(request)}/api/app/letters/`) && new URL(address).port === process.env.PORT;
}

/** On your own computer letters may go to localhost. This keeps them out of everything else that runs there. */
export function ownInboxOnly(currentRequest: () => Request | undefined) {
  @Plugin({ name: 'own-inbox-only', description: 'Letters stay out of the other programs of this computer' })
  class OwnInboxOnly {
    @EventSubscribeHook.Will('validateDelivery')
    refuseOtherLocalAddresses(flow: FlowCtxOf<'events:subscribe'>) {
      const { url } = flow.rawInput.request.params.delivery;
      if (!validateOutboundUrl(url).ok && !isOwnInbox(url, currentRequest())) {
        throw new InvalidInputError('Invalid delivery.url: a letter needs a public https address');
      }
    }
  }
  return OwnInboxOnly;
}
