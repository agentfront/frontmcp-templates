/** The look of the picture. A chat says if it is light or dark, and `data-theme` follows it. */
export const styles = `
:root {
  color-scheme: light dark;
  --ink: light-dark(#23272f, #f6f7f9);
  --muted: light-dark(#5e687e, #aab2c2);
  --line: light-dark(#7d8799, #7d8799);
  --paper: light-dark(#ffffff, #23272f);
  --rest: light-dark(#dfe3ea, #434b5b);
  --accent: light-dark(#0a7266, #3dbdab);
  --on-accent: light-dark(#ffffff, #0b1f1c);
  --ask: light-dark(#f0eafb, #3b3353);
  --night: #0b1022;
  --side: min(100vw - 16px, 420px);
}
[data-theme='light'] { color-scheme: light; }
[data-theme='dark'] { color-scheme: dark; }
[data-large] { --side: min(100vw - 16px, 100vh - 220px); }

* { box-sizing: border-box; margin: 0; }
body { background: var(--paper); color: var(--ink); font: 15px/1.4 system-ui, sans-serif; }
main { width: var(--side); min-width: min(100vw - 16px, 304px); margin: 0 auto; padding: 8px 0; }
button { min-height: 44px; padding: 0 20px; border: 1px solid var(--line); border-radius: 999px; background: none; color: inherit; font: 650 15px system-ui, sans-serif; cursor: pointer; }
button:disabled { cursor: default; opacity: 0.55; }
button.main { border-color: transparent; background: var(--accent); color: var(--on-accent); }
:focus-visible { outline: 3px solid var(--ink); outline-offset: 2px; }

figure { position: relative; overflow: hidden; width: var(--side); aspect-ratio: 1; margin: 0 auto; border-radius: 14px; background: var(--night) center / cover; color: #cfd6ea; }
figure img { display: block; width: 100%; height: 100%; }
figure p { display: grid; height: 100%; place-items: center; }
.size { position: absolute; top: 8px; right: 8px; min-height: 0; width: 36px; height: 36px; padding: 0; border: 0; border-radius: 10px; background: rgb(0 0 0 / 55%); }
.size:focus-visible { outline-color: #fff; outline-offset: -3px; }
.size svg { display: block; width: 16px; margin: auto; fill: none; stroke: #fff; stroke-width: 2; }

.progress { display: flex; gap: 4px; align-items: center; padding: 12px 0 8px; font-variant-numeric: tabular-nums; }
.progress i { flex: 1; height: 7px; border-radius: 4px; background: var(--rest); }
.progress i.done { background: var(--accent); }
.progress span { padding-left: 8px; color: var(--muted); font-size: 14px; white-space: nowrap; }
h1 { font-size: 17px; line-height: 1.25; }
footer { display: flex; flex-wrap: wrap; gap: 8px 14px; align-items: center; min-height: 62px; }
footer p { flex: 1 1 180px; }
footer [role='alert'] { flex-basis: 100%; }
.question { margin-top: 8px; padding: 12px 14px; border-radius: 14px; background: var(--ask); }
.question p { flex-basis: 100%; }
.question button { flex: 1; white-space: nowrap; }

@media (prefers-reduced-motion: no-preference) {
  figure img { animation: clearer 900ms ease-out; }
  .progress i { transition: background-color 400ms; }
}
@keyframes clearer { from { opacity: 0; } }
@media (forced-colors: active) {
  .progress i { border: 1px solid CanvasText; }
  .progress i.done { background: Highlight; forced-color-adjust: none; }
}
`;
