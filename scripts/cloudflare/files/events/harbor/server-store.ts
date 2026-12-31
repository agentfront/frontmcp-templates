import { DurableObjectStorageAdapter, serveDurableObjectStorageCall } from '@frontmcp/utils';
import { DurableObject } from 'cloudflare:workers';

/** What FrontMCP keeps for every copy of the Worker: the sign-ins, the subscriptions and the letters on their way. */
export class ServerStore extends DurableObject {
  private readonly storage = new DurableObjectStorageAdapter(this.ctx.storage);

  override fetch(request: Request) {
    return serveDurableObjectStorageCall(this.storage, request);
  }

  /** Drops what is over. */
  override alarm() {
    return this.storage.exclusive(() => this.storage.sweepExpired());
  }
}
