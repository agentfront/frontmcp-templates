/** The look of the seat map. A chat says if it is light or dark, and `data-theme` follows it. */
export const styles = `
:root {
  color-scheme: light dark;
  --ink: light-dark(#23272f, #f6f7f9);
  --muted: light-dark(#5e687e, #aab2c2);
  --line: light-dark(#cfd4dc, #4e5769);
  --paper: light-dark(#ffffff, #23272f);
  --velvet: light-dark(#b23a48, #e0747d);
  --on-velvet: light-dark(#ffffff, #2b0d11);
  --curtain: light-dark(#a32f3e, #8f3340);
  --accent: light-dark(#0a7266, #3dbdab);
  --on-accent: light-dark(#ffffff, #0b1f1c);
  --floor: light-dark(#f6f1ee, #2d2a31);
  --cell: min((100vw - 24px) / 10.7, 42px);
}
[data-theme='light'] { color-scheme: light; }
[data-theme='dark'] { color-scheme: dark; }
[data-large] { --cell: min((100vw - 24px) / 10.7, (100vh - 240px) / 8.6, 64px); }

* { box-sizing: border-box; margin: 0; }
body { background: var(--paper); color: var(--ink); font: 15px/1.35 system-ui, sans-serif; }
main { width: calc(var(--cell) * 10.7 + 16px); margin: 0 auto; padding: 4px 0 8px; }
button { border: 0; font: inherit; cursor: pointer; }
button:disabled { cursor: default; opacity: 0.55; }
:focus-visible { outline: 3px solid var(--ink); outline-offset: 2px; }

header { position: relative; padding: 9px 48px 12px; border-radius: 10px 10px 50% 50% / 10px 10px 16px 16px; color: #fff; text-align: center;
  background: linear-gradient(90deg, transparent 44px, #2a2030 44px calc(100% - 44px), transparent calc(100% - 44px)), repeating-linear-gradient(90deg, var(--curtain) 0 5px, color-mix(in srgb, var(--curtain) 74%, #000) 8px 11px); }
h1 { font-size: 17px; line-height: 1.2; letter-spacing: -0.01em; text-wrap: balance; }
header p { font-size: 13px; opacity: 0.86; }
.size { position: absolute; top: 6px; right: 6px; width: 32px; height: 32px; border-radius: 8px; background: rgb(0 0 0 / 45%); }
.size:focus-visible { outline-color: #fff; outline-offset: -3px; }
.size svg { display: block; width: 16px; margin: auto; fill: none; stroke: #fff; stroke-width: 2; }

[role='grid'] { padding: 4px 8px 8px; border-radius: 4px 4px 12px 12px; background: var(--floor); }
[role='row'] { display: grid; grid-template-columns: repeat(5, var(--cell)) calc(var(--cell) * 0.7) repeat(5, var(--cell)); }
[role='rowheader'] { grid-area: 1 / 6; place-self: center; color: var(--muted); font-size: 12px; font-weight: 600; }
.zone { padding: 5px 0 1px; color: var(--muted); font-size: 12px; text-align: center; }
.zone b { color: var(--ink); }

[data-seat] { display: grid; place-items: center; width: var(--cell); height: calc(var(--cell) * 0.94); padding: 0 0 2px; border: 1.5px solid transparent; border-radius: 9px 9px 7px 7px;
  background: var(--velvet) padding-box; box-shadow: inset 0 -4px rgb(0 0 0 / 20%); color: var(--on-velvet); font-size: min(calc(var(--cell) * 0.42), 15px); font-weight: 650; }
[data-seat]:hover { filter: brightness(1.12); }
[data-seat][aria-pressed='true'] { background-color: var(--accent); color: var(--on-accent); }
[data-seat][aria-pressed='true']:focus-visible { outline: 3px solid var(--ink); }
[data-seat][aria-disabled='true'] { background: none; box-shadow: inset 0 0 0 1px var(--line); cursor: default; filter: none; }
[data-seat][aria-disabled='true']::before { width: 38%; aspect-ratio: 1; border-radius: 50%; background: var(--line); content: ''; }

footer { display: flex; gap: 12px; align-items: center; min-height: 58px; padding: 8px 2px 0; }
footer p { flex: 1; }
footer button { min-height: 44px; padding: 0 18px; border: 1px solid var(--line); border-radius: 999px; background: none; color: inherit; font-weight: 650; }
footer .main { border: 0; padding-inline: 28px; background: var(--accent); color: var(--on-accent); }
.ticket span { display: block; color: var(--muted); font-size: 13px; }
code { padding: 1px 5px; border: 1px dashed var(--line); border-radius: 4px; color: var(--ink); font: 600 13px ui-monospace, monospace; }
.note { min-height: 20px; padding: 2px 2px 0; color: var(--muted); font-size: 13px; }

@media (prefers-reduced-motion: no-preference) {
  [data-seat] { transition: background-color 160ms, scale 160ms; }
  [data-seat][aria-pressed='true'] { scale: 1.06; }
}
@media (forced-colors: active) {
  [data-seat] { border-color: ButtonText; }
  [data-seat][aria-pressed='true'] { border-width: 5px; }
}
`;
