import { SPOTS } from '@/art/house';
import { letter as drawLetter } from '@/art/letter';
import { person as drawPerson, type Figure } from '@/art/people';

import { pause, prefersStillness, svg, tween } from './motion';
import { PERSON_SIZE, Walker, type Spot } from './walker';

type Resident = Exclude<Figure, 'stranger'>;

const HOME: Record<Figure, Spot> = { ...SPOTS.waiting, me: SPOTS.waiting.mia, stranger: SPOTS.away };
const LETTER_FLIES = 760;
const NEXT_LETTER = 190;

/** The house, who is in it, and what flies through it. Every method shows something the server really said. */
export class HouseScene {
  private readonly walkers = new Map<Figure, Walker>();
  private readonly flying = new Set<SVGGElement>();
  private inside?: { who: Resident; apartment?: number };

  constructor(
    private readonly scene: SVGSVGElement,
    people: Figure[],
  ) {
    for (const who of people) this.walkers.set(who, new Walker(this.layer('people'), who, HOME[who]));
  }

  private layer = (name: string) => this.scene.querySelector<SVGGElement>(`.${name}`)!;
  private mailbox = (apartment: number) => this.scene.querySelector<SVGGElement>(`[data-mailbox="${apartment}"]`);

  private walker(who: Figure): Walker {
    if (!this.walkers.has(who)) this.walkers.set(who, new Walker(this.layer('people'), who, HOME[who]));
    return this.walkers.get(who)!;
  }

  /** Lights out: who was at home comes out, and everybody else goes back to where they wait. */
  empty(next?: Figure) {
    for (const element of this.scene.querySelectorAll('.is-lit, .is-pressed, .is-shown')) element.classList.remove('is-lit', 'is-pressed', 'is-shown');
    for (const mailbox of this.scene.querySelectorAll('.mailbox')) mailbox.setAttribute('class', 'mailbox');
    for (const tenant of this.scene.querySelectorAll('.tenant')) tenant.replaceChildren();
    for (const element of this.flying) element.remove();
    this.flying.clear();
    this.scene.dataset.door = 'closed';
    delete this.scene.dataset.extraDoor;
    if (this.inside) {
      const walker = this.walker(this.inside.who);
      walker.jumpTo(SPOTS.door);
      walker.isInside = false;
      this.inside = undefined;
    }
    for (const [who, walker] of this.walkers) if (who !== next) void walker.walkTo(HOME[who]);
  }

  goToDoor = (who: Figure) => this.walker(who).walkTo(SPOTS.door);

  ring(apartment = 1) {
    this.scene.querySelector(`[data-bell="${apartment}"]`)?.classList.add('is-pressed');
  }

  /** The key fits. The door opens, and the person goes in and up to their own room. */
  async letIn(who: Resident, apartment?: number): Promise<void> {
    this.scene.dataset.door = 'open';
    this.light('hall');
    await pause(420);
    this.walker(who).isInside = true;
    this.inside = { who, apartment };
    await pause(320);
    const room = this.scene.querySelector(`[data-room="${apartment ?? 'hall'}"]`)!;
    room.querySelector('.tenant')!.innerHTML = `<g class="appear-inside" transform="scale(${PERSON_SIZE})">${drawPerson(who)}</g>`;
    if (apartment) this.light(String(apartment));
    this.scene.dataset.door = 'closed';
    await pause(260);
  }

  /** The door stays shut, and its lamp says no. */
  async refuse(who: Figure): Promise<void> {
    this.scene.dataset.door = 'refused';
    await pause(1_100);
    void this.walker(who).walkTo(HOME[who]);
  }

  /** Opens one mailbox, and brings what is in it to the room of the person. */
  async bringMail(who: Resident, apartment: number, count: number): Promise<void> {
    const mailbox = this.mailbox(apartment);
    mailbox?.classList.add('is-open', `of-${who}`);
    await pause(380);
    const flights = Array.from({ length: Math.min(count, 5) }, async (_, index) => {
      await pause(index * NEXT_LETTER);
      await this.fly(who, SPOTS.mailbox(apartment), SPOTS.room(apartment));
    });
    await Promise.all(flights);
    mailbox?.classList.add('is-empty');
  }

  /** One more door, and little signs on the mailboxes that are full. */
  showCaretaker(full: { apartment: number; letters: number }[]) {
    this.scene.dataset.extraDoor = 'shown';
    for (const { apartment, letters } of full) {
      const sign = this.scene.querySelector(`[data-full="${apartment}"]`);
      sign?.classList.add('is-shown');
      sign?.querySelector('text')?.replaceChildren(String(letters));
    }
  }

  stop() {
    this.empty();
    for (const layer of ['people', 'sky']) this.layer(layer).replaceChildren();
    this.walkers.clear();
  }

  private light(room: string) {
    for (const element of this.scene.querySelectorAll(`[data-room="${room}"], [data-window="${room}"]`)) element.classList.add('is-lit');
  }

  private async fly(who: Figure, [fromX, fromY]: Spot, [toX, toY]: Spot): Promise<void> {
    if (prefersStillness()) return;
    const element = svg(`of-${who}`, drawLetter());
    this.flying.add(element);
    this.layer('sky').append(element);
    await tween(LETTER_FLIES, (share, soft) => {
      if (!this.flying.has(element)) return false;
      const rise = 4 * 74 * share * (1 - share);
      const size = 0.7 + Math.min(1, share * 4) * 0.4 - Math.max(0, share - 0.8) * 2.6;
      element.setAttribute('transform', `translate(${fromX + (toX - fromX) * soft} ${fromY + (toY - fromY) * soft - rise}) rotate(${-14 + 28 * share}) scale(${size})`);
      element.style.opacity = String(Math.min(1, (1 - share) * 6));
      return true;
    });
    element.remove();
    this.flying.delete(element);
  }
}
