import { drawCroissant } from '@/art/croissant';
import { SPOTS, type Spot } from '@/art/bakery';
import type { Baked, Step } from '@/bakery/kitchen';

import { tween } from './motion';

const DIAL = { from: 50, to: 300, turn: 270 };

/** Moves the drawing. It only shows what was asked, and what the server answered. */
export class BakeryScene {
  private at: Spot = 'table';

  constructor(private readonly drawing: SVGSVGElement) {}

  private find = (selector: string) => this.drawing.querySelector<SVGGElement>(selector)!;

  private mark(name: string, isOn: boolean) {
    this.find('.traveller').toggleAttribute(`data-${name}`, isOn);
  }

  clear() {
    this.drawing.dataset.recipe = 'closed';
    this.drawing.dataset.oven = 'off';
    this.find('.out').replaceChildren();
    for (const name of ['folded', 'risen']) this.mark(name, false);
    this.mark('hidden', true);
    this.put('table');
  }

  openBook() {
    this.drawing.dataset.recipe = 'open';
  }

  async show(step: Step) {
    if (step.do === 'mix') return this.mark('hidden', false);
    if (step.do === 'fold') {
      await this.move('table');
      return this.mark('folded', true);
    }
    await this.move(step.place);
    if (step.place === 'counter') this.mark('risen', true);
  }

  async heat(dialCelsius: number) {
    const share = (dialCelsius - DIAL.from) / (DIAL.to - DIAL.from);
    this.find('.needle').style.rotate = `${Math.round(share * DIAL.turn - DIAL.turn / 2)}deg`;
    await this.move('oven');
    this.mark('hidden', true);
    this.drawing.dataset.oven = 'on';
  }

  /** The bread as the server described it. */
  takeOut(baked: Baked) {
    this.drawing.dataset.oven = 'off';
    const [left, top] = SPOTS.tray;
    this.find('.out').innerHTML = `<g transform="translate(${left} ${top - 22}) scale(.24)">${drawCroissant(baked, 'scene-out')}</g>`;
  }

  private put(spot: Spot) {
    this.at = spot;
    this.find('.traveller').setAttribute('transform', `translate(${SPOTS[spot].join(' ')})`);
  }

  private async move(to: Spot) {
    if (to === this.at) return;
    const [from, next] = [SPOTS[this.at], SPOTS[to]];
    this.at = to;
    const traveller = this.find('.traveller');
    await tween(420, (_share, soft) => {
      if (this.at !== to) return false;
      const [left, top] = [from[0] + (next[0] - from[0]) * soft, from[1] + (next[1] - from[1]) * soft - Math.sin(soft * Math.PI) * 34];
      traveller.setAttribute('transform', `translate(${left.toFixed(1)} ${top.toFixed(1)})`);
      return true;
    });
  }
}
