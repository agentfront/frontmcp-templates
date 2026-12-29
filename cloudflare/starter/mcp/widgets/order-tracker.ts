import { products } from '../../art/objects';
import { ROUTE, route, routeCss } from '../../art/route';
import { artCss } from '../../art/styles';
import { ORDER_STEPS } from '../orders';

/**
 * The page Claude, ChatGPT and this app show for `track_order`. It is one HTML string, so it needs no build step.
 * The host sends each call's result to it as a `tool:result` event.
 */
export const orderTrackerWidget = /* html */ `
<style>
  ${artCss}
  ${routeCss}
  :root { color-scheme: light dark; --danger: light-dark(#a3312a, #f08e84); }
  [data-theme='light'] { color-scheme: light; }
  [data-theme='dark'] { color-scheme: dark; }
  body { box-sizing: border-box; margin: 0; padding: 20px 20px 16px; font: 16px/1.45 system-ui, sans-serif; color: var(--art-ink); }
  header { display: grid; grid-template-columns: minmax(0, 1fr) 84px; align-items: center; }
  h1 { margin: 0; font-size: clamp(26px, 7vw, 34px); line-height: 1.1; letter-spacing: -0.03em; }
  .late h1 { color: var(--danger); }
  p { margin: 6px 0 0; color: var(--art-muted); }
  .product { width: 84px; height: 72px; }
  [hidden] { display: none; }
  .route { display: block; width: 100%; height: auto; overflow: visible; }
  .ground { fill: var(--art-line); opacity: 0.35; }
  .lane { fill: none; stroke: var(--art-line); stroke-width: 3; stroke-linecap: round; stroke-dasharray: 0.1 9; }
  .building { opacity: 0.38; }
  .reached .building { opacity: 1; }
  .passed.lane { stroke: var(--art-teal); stroke-dasharray: none; }
  .load { opacity: 0; }
  [data-at='2'] .load { opacity: 1; }
  [data-at='2'] .parcel-at { opacity: 0; }
  ol { display: grid; grid-template-columns: repeat(4, 1fr); margin: 0; padding: 0; list-style: none; text-align: center; font-size: clamp(12px, 3.9vw, 14px); color: var(--art-muted); }
  li.reached { color: var(--art-ink); }
  li[aria-current] { font-weight: 700; }
  @media (max-width: 420px) {
    body { padding-inline: 12px; }
    .route { width: calc(100% + 16px); margin-inline: -8px; }
  }
  @media (prefers-reduced-motion: no-preference) {
    .building { transition: opacity 400ms; }
    .parcel-at { transition: transform 500ms cubic-bezier(0.4, 0, 0.2, 1); }
  }
</style>
<main hidden>
  <header>
    <div><h1></h1><p></p></div>
    ${Object.entries(products).map(([name, draw]) => `<svg class="art product" data-picture="${name}" viewBox="-50 -62 100 92" aria-hidden="true" hidden>${draw()}</svg>`).join('')}
  </header>
  <svg class="art route" data-at="0" viewBox="0 0 ${ROUTE.width} ${ROUTE.height}" aria-hidden="true">${route()}</svg>
  <ol>${ORDER_STEPS.map((step) => `<li>${step}</li>`).join('')}</ol>
</main>
<script>
  const steps = ${JSON.stringify(ORDER_STEPS)};
  const main = document.querySelector('main');
  const map = main.querySelector('.route');
  let walk;

  function moveTo(at) {
    map.dataset.at = at;
    map.querySelectorAll('.island').forEach((island, index) => island.classList.toggle('reached', index <= at));
    map.querySelectorAll('.lane').forEach((lane, index) => lane.classList.toggle('passed', index < at));
  }

  addEventListener('tool:result', ({ detail }) => {
    const order = detail && detail.structuredContent;
    if (!order) return;
    const reached = steps.indexOf(order.step);
    main.classList.toggle('late', order.late);
    main.querySelector('h1').textContent = order.summary;
    main.querySelector('p').textContent = 'Order ' + order.id + ': ' + order.item + ' for ' + order.customer;
    main.querySelectorAll('.product').forEach((picture) => picture.toggleAttribute('hidden', picture.dataset.picture !== order.picture));
    main.querySelectorAll('li').forEach((step, index) => {
      step.classList.toggle('reached', index <= reached);
      if (index === reached) step.setAttribute('aria-current', 'step');
      else step.removeAttribute('aria-current');
    });
    main.hidden = false;
    clearInterval(walk);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return moveTo(reached);
    let at = 0;
    moveTo(at);
    walk = setInterval(() => (at < reached ? moveTo(++at) : clearInterval(walk)), 560);
  });
</script>`;
