import { DurableObject } from 'cloudflare:workers';

type Holds = Record<string, { code: string; endsAt: number }>;

/** The held seats of one show in one hall. Cloudflare runs one of it, wherever the requests come from. */
export class SeatStore extends DurableObject {
  // Nothing here waits between looking and writing, so two people can never both get a seat
  async hold(seats: string[], code: string, milliseconds: number): Promise<string[]> {
    const holds = this.read();
    const taken = seats.filter((seat) => Object.hasOwn(holds, seat));
    if (taken.length > 0) return taken;
    for (const seat of seats) holds[seat] = { code, endsAt: Date.now() + milliseconds };
    this.write(holds);
    return [];
  }

  async held(): Promise<string[]> {
    return Object.keys(this.read());
  }

  async release(code: string): Promise<string[]> {
    const holds = this.read();
    const seats = Object.keys(holds).filter((seat) => holds[seat]!.code === code);
    for (const seat of seats) delete holds[seat];
    if (seats.length > 0) this.write(holds);
    return seats;
  }

  /** When the last hold is over, nothing of this show stays behind. */
  override async alarm() {
    const holds = this.read();
    if (Object.keys(holds).length > 0) this.write(holds);
    else await this.ctx.storage.deleteAll();
  }

  private read(): Holds {
    const holds = this.ctx.storage.kv.get<Holds>('holds') ?? {};
    return Object.fromEntries(Object.entries(holds).filter(([, { endsAt }]) => endsAt > Date.now()));
  }

  private write(holds: Holds) {
    this.ctx.storage.kv.put('holds', holds);
    void this.ctx.storage.setAlarm(Math.max(Date.now(), ...Object.values(holds).map(({ endsAt }) => endsAt)));
  }
}
