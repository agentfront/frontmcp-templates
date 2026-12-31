import { person, type Figure } from '@/art/people';

import { prefersStillness, svg, tween } from './motion';

export type Spot = readonly [left: number, top: number];

/** How large a person is beside the house. */
export const PERSON_SIZE = 0.64;
const SPEED = 150;
const STEP = 15;

/** Somebody who walks around in front of the house. */
export class Walker {
  private readonly element: SVGGElement;
  private walk = 0;

  constructor(
    private readonly layer: SVGGElement,
    who: Figure,
    private spot: Spot,
  ) {
    this.element = svg('walker', `<g class="looks">${person(who)}</g>`);
    layer.append(this.element);
    this.place(spot);
  }

  /** Goes there in a straight line. A new order in the middle of the way starts where the person is. */
  async walkTo(spot: Spot): Promise<void> {
    const walk = ++this.walk;
    const from = this.spot;
    const distance = Math.hypot(spot[0] - from[0], spot[1] - from[1]);
    if (distance < 1) return;
    this.element.classList.toggle('looks-back', spot[0] < from[0]);
    await tween((distance / SPEED) * 1_000, (share) => {
      if (this.walk !== walk) return false;
      const hop = prefersStillness() ? 0 : Math.abs(Math.sin((share * distance * Math.PI) / STEP)) * 2.6;
      this.place([from[0] + (spot[0] - from[0]) * share, from[1] + (spot[1] - from[1]) * share], share === 1 ? 0 : hop);
      return true;
    });
  }

  jumpTo(spot: Spot) {
    this.walk++;
    this.place(spot);
  }

  /** Inside the house, or out here again. */
  set isInside(isInside: boolean) {
    this.element.classList.toggle('is-inside', isInside);
  }

  private place(spot: Spot, hop = 0) {
    this.spot = spot;
    this.element.setAttribute('transform', `translate(${spot[0].toFixed(1)} ${(spot[1] - hop).toFixed(1)}) scale(${PERSON_SIZE})`);
    this.element.dataset.depth = spot[1].toFixed(1);
    this.keepOrder();
  }

  /** Who stands further in front is drawn later. */
  private keepOrder() {
    const depthOf = (element: Element | null) => Number((element as SVGGElement | null)?.dataset.depth ?? NaN);
    const { previousElementSibling: before, nextElementSibling: after } = this.element;
    if (depthOf(before) > depthOf(this.element)) before!.before(this.element);
    else if (depthOf(after) < depthOf(this.element)) after!.after(this.element);
  }
}
