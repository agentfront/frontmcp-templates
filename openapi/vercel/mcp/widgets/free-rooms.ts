import type { ToolTransform } from '@frontmcp/adapter-openapi';

import { hotelCss } from '../../art/harbor-styles';
import { hotel } from '../../art/hotel';
import { artCss } from '../../art/styles';

/** One HTML string, so it needs no build step. The host sends each call's result to it as a `tool:result` event. */
const page = /* html */ `
<style>
  ${artCss}
  ${hotelCss}
  :root { color-scheme: light dark; }
  [data-theme='light'] { color-scheme: light; }
  [data-theme='dark'] { color-scheme: dark; }
  body { box-sizing: border-box; margin: 0; padding: 18px 20px; font: 16px/1.4 system-ui, sans-serif; color: var(--art-ink); }
  main { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.05fr); gap: 4px 24px; align-items: center; }
  main[hidden] { display: none; }
  h1 { grid-column: 1 / -1; margin: 0; font-size: clamp(24px, 6vw, 30px); line-height: 1.15; letter-spacing: -0.03em; }
  svg { display: block; width: 100%; height: auto; }
  ul { margin: 0; padding: 0; list-style: none; }
  li { display: grid; grid-template-columns: 1fr auto; gap: 0 12px; padding: 9px 0; border-top: 1px solid var(--art-line); }
  li:first-child { border: 0; }
  b { font-weight: 650; }
  small { grid-column: 1 / -1; font-size: 14px; color: var(--art-muted); }
  @media (max-width: 440px) {
    main { grid-template-columns: minmax(0, 1fr); }
    svg { max-width: 270px; margin: auto; }
  }
  @media (prefers-reduced-motion: no-preference) {
    .room, .halo-of { transition: fill 600ms, opacity 600ms; }
  }
</style>
<main hidden>
  <h1></h1>
  <svg class="art" viewBox="-106 -140 372 320" aria-hidden="true">${hotel()}</svg>
  <ul></ul>
</main>
<script>
  const main = document.querySelector('main');
  const add = (parent, name, text) => {
    const element = parent.appendChild(document.createElement(name));
    element.textContent = text;
    return element;
  };

  addEventListener('tool:result', ({ detail }) => {
    const answer = detail && detail.structuredContent && detail.structuredContent.data;
    if (!answer || !answer.rooms) return;
    const { night, rooms } = answer;
    const count = rooms.length === 1 ? '1 room is' : (rooms.length || 'No') + ' rooms are';
    main.querySelector('h1').textContent = count + ' free on ' + night;
    const list = main.querySelector('ul');
    list.replaceChildren();
    for (const room of rooms) {
      const row = add(list, 'li', '');
      add(row, 'b', room.name);
      add(row, 'span', '€' + room.price);
      add(row, 'small', 'Sleeps ' + room.sleeps + ', ' + room.has.join(', '));
    }
    main.hidden = false;
    setTimeout(() => { main.querySelector('svg').dataset.lit = rooms.map((room) => room.id).join(' '); }, 250);
  });
</script>`;

/** What Claude, ChatGPT and this page show for `find_free_rooms`: the hotel, with light in the free rooms. */
export const freeRoomsWidget: ToolTransform['ui'] = {
  template: page,
  servingMode: 'static',
  autoResize: true,
  minHeight: 240,
  widgetDescription: 'A drawing of the hotel with light in the free rooms, and a list of them with prices',
};
