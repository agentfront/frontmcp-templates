import { DurableObjectStorageAdapter, serveDurableObjectStorageCall } from '@frontmcp/utils';
import { DurableObject } from 'cloudflare:workers';

import { countInObject, type Counter } from '@/lib/count-tries';

/** What has to be the same for every copy of the Worker. One object of it keeps the sign-ins, and another one counts the tries. */
export class HouseStore extends DurableObject {
  private readonly signIns = new DurableObjectStorageAdapter(this.ctx.storage);

  /** FrontMCP reads and writes its sign-ins here. */
  override fetch(request: Request) {
    return serveDurableObjectStorageCall(this.signIns, request);
  }

  /** Drops the sign-ins that are over. */
  override alarm() {
    return this.signIns.exclusive(() => this.signIns.sweepExpired());
  }

  async count(counters: Counter[]): Promise<number> {
    return countInObject(this.ctx.storage.sql, counters);
  }
}
