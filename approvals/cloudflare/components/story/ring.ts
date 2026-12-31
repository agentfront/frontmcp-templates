import { SERVER_SPOT } from '@/art/railway';

/** The server answered: a ring spreads from it. */
export function ringServer(scene: SVGSVGElement | null) {
  const ring = document.createElementNS('http://www.w3.org/2000/svg', 'ellipse');
  ring.setAttribute('class', 'ring');
  ring.setAttribute('transform', `translate(${SERVER_SPOT.join(' ')})`);
  ring.setAttribute('rx', '96');
  ring.setAttribute('ry', '48');
  ring.addEventListener('animationend', () => ring.remove());
  if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) scene?.querySelector('.pings')?.append(ring);
}
