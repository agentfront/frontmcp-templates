import { SPOTS } from '@/art/observatory';

import { tween } from './motion';

type Spot = readonly [left: number, top: number];

const STEP = 7;

/** Moves the drawing. It only shows what the server said, and what the visitor did. */
export class NightScene {
  private walk = 0;

  constructor(private readonly drawing: SVGSVGElement) {}

  /** The person walks into the tent when the chat is closed, and comes back when it opens. */
  async showChat(isOpen: boolean) {
    const walk = ++this.walk;
    const walker = this.drawing.querySelector<SVGGElement>('.walker')!;
    const isInside = walker.style.opacity === '0';
    if (isOpen === !isInside) return void (this.drawing.dataset.chat = isOpen ? 'open' : 'closed');
    const way = isOpen ? [SPOTS.tent, SPOTS.way, SPOTS.chat] : [SPOTS.chat, SPOTS.way, SPOTS.tent];
    if (isOpen) this.drawing.dataset.chat = 'open';
    walker.style.opacity = '1';
    await tween(1500, (share, soft) => {
      if (this.walk !== walk) return false;
      const [left, top] = along(way, soft);
      const hop = Math.abs(Math.sin(share * Math.PI * STEP)) * 5;
      walker.setAttribute('transform', `translate(${left.toFixed(1)} ${(top - hop).toFixed(1)})`);
      walker.style.opacity = String(isOpen ? Math.min(1, share * 6) : Math.min(1, (1 - share) * 6));
      return true;
    });
    if (this.walk === walk && !isOpen) this.drawing.dataset.chat = 'closed';
  }

  showSky(isCloudy: boolean) {
    this.drawing.dataset.sky = isCloudy ? 'cloudy' : 'clear';
  }

  showNews(isThere: boolean) {
    this.drawing.toggleAttribute('data-news', isThere);
  }

  /** One exposure arrived: light falls into the telescope. */
  flash() {
    this.drawing.classList.remove('is-exposing');
    void this.drawing.getBoundingClientRect();
    this.drawing.classList.add('is-exposing');
    setTimeout(() => this.drawing.classList.remove('is-exposing'), 900);
  }
}

/** A place on a way of straight lines, from 0 to 1. */
function along(way: Spot[], share: number): Spot {
  const place = share * (way.length - 1);
  const index = Math.min(Math.floor(place), way.length - 2);
  const [from, to] = [way[index]!, way[index + 1]!];
  return [from[0] + (to[0] - from[0]) * (place - index), from[1] + (to[1] - from[1]) * (place - index)];
}
