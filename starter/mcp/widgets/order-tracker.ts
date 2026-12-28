import { ORDER_STEPS } from '../orders';

/**
 * The page Claude, ChatGPT and this app show for `track_order`. It is one HTML string, so it needs no build step.
 * The host sends each call's result to it as a `tool:result` event.
 */
export const orderTrackerWidget = /* html */ `
<style>
  :root { color-scheme: light dark; --ink: #23272f; --muted: #5e687e; --line: #cfd4dc; --done: #0a7266; --late: #a3312a; }
  [data-theme='dark'] { --ink: #f6f7f9; --muted: #9ca4b5; --line: #4e5769; --done: #3dbdab; --late: #f08e84; }
  body { box-sizing: border-box; margin: 0; padding: 20px; font: 16px/1.5 system-ui, sans-serif; color: var(--ink); }
  h1 { margin: 0; font-size: 20px; line-height: 1.3; }
  p { margin: 2px 0 0; color: var(--muted); }
  #arrives { margin-top: 14px; font-size: 30px; font-weight: 700; line-height: 1.2; color: var(--ink); letter-spacing: -0.02em; }
  #arrives.late { color: var(--late); }
  ol { display: grid; grid-template-columns: repeat(3, 1fr) auto; margin: 24px 0 0; padding: 0; list-style: none; }
  li { position: relative; padding-top: 24px; font-size: 14px; color: var(--muted); }
  li:not(:last-child)::before { content: ''; position: absolute; top: 6px; left: 0; right: 0; height: 4px; }
  li::before { background: linear-gradient(var(--done), var(--done)) 0 / 0 100% no-repeat var(--line); }
  li::after { content: ''; position: absolute; top: 0; left: 0; width: 16px; height: 16px; border-radius: 50%; background: var(--line); }
  li.passed::before { background-size: 100% 100%; }
  li.done::after { background: var(--done); }
  li.done { color: var(--ink); }
  li[aria-current] { font-weight: 700; }
  @media (prefers-reduced-motion: no-preference) {
    li::before { transition: background-size 260ms linear calc(var(--index) * 260ms); }
    li::after { transition: background 120ms linear calc(var(--index) * 260ms); }
  }
</style>
<main hidden>
  <h1 id="title"></h1>
  <p id="item"></p>
  <p id="arrives"></p>
  <ol>${ORDER_STEPS.map((step, index) => `<li style="--index: ${index}">${step}</li>`).join('')}</ol>
</main>
<script>
  const steps = ${JSON.stringify(ORDER_STEPS)};
  const show = (id, text) => (document.getElementById(id).textContent = text);
  addEventListener('tool:result', ({ detail }) => {
    const order = detail && detail.structuredContent;
    if (!order) return;
    const reached = steps.indexOf(order.step);
    const isDelivered = reached === steps.length - 1;
    show('title', 'Order ' + order.id);
    show('item', order.item + ' for ' + order.customer);
    show('arrives', isDelivered ? 'Delivered' : (order.late ? 'Late, now ' : 'Arrives ') + order.arrives);
    document.getElementById('arrives').className = order.late ? 'late' : '';
    document.querySelector('main').hidden = false;
    requestAnimationFrame(() =>
      document.querySelectorAll('li').forEach((item, index) => {
        item.className = (index <= reached ? 'done ' : '') + (index < reached ? 'passed' : '');
        if (index === reached) item.setAttribute('aria-current', 'step');
        else item.removeAttribute('aria-current');
      }),
    );
  });
</script>`;
