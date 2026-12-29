/** The harbour, its ships and its birds. `data-chat` says whether the chat sleeps, and `data-phone` whether a letter came. */
export const harbourCss = `
:root {
  --art-water: light-dark(#d5e8f5, #22384a);
  --art-red: light-dark(#cf3d30, #f0675a);
  --art-green: light-dark(#12986f, #46d39c);
  --art-dark: light-dark(#2f3540, #12151a);
  --art-lit: light-dark(#ffc04d, #ffce6b);
}
.stop-water { stop-color: var(--art-water); }
.stop-violet { stop-color: var(--art-violet); }
.stop-light { stop-color: var(--art-lit); }
.art .dark { fill: var(--art-dark); }
.art .plate-text { fill: var(--art-muted); font: 600 11px var(--font-mono, monospace); letter-spacing: 2px; }
.art .wave { fill: none; stroke: light-dark(#fff, #4d6d85); stroke-width: 2.4; stroke-linecap: round; opacity: 0.9; }
.art .foam { fill: light-dark(#fff, #3a566b); opacity: 0.55; }
.art .foam.wide { opacity: 0.4; }
.art .on-water { fill: #0b2f45; opacity: 0.13; }
.art .tower { fill: var(--art-panel); stroke: var(--art-line); stroke-width: 1; }
.art .lamp-room { fill: var(--art-lit); stroke: var(--art-line); stroke-width: 1; }
.art .lamp-halo { fill: url(#art-light); opacity: 0.35; }
.art .railing { fill: none; stroke: var(--art-ink); stroke-width: 1.3; opacity: 0.75; }
.art .beam { fill: url(#art-beam); }
.art .planks { fill: light-dark(#d9b48c, #8f6d4c); }
.art .plank { stroke: light-dark(#b98a5e, #6d5239); stroke-width: 1.2; }
.art .post { fill: none; stroke: light-dark(#a57a51, #745840); stroke-width: 6; stroke-linecap: round; }
.art .pole { fill: none; stroke: var(--art-muted); stroke-width: 3; stroke-linecap: round; }
.art .lit-ball { fill: var(--art-lit); stroke: var(--art-panel); stroke-width: 1.5; }
.art .palm-trunk { fill: none; stroke: light-dark(#b98a5e, #a67c55); stroke-width: 7; stroke-linecap: round; }
.art .rope { fill: none; stroke: var(--art-muted); stroke-width: 1.8; }
.art .hammock { fill: var(--art-amber); }
.art .hammock-back { fill: light-dark(#b9711a, #9a662a); }
.art .hammock-stripe { fill: none; stroke: #fff; stroke-width: 3; opacity: 0.75; }
.art .sleeper-body { fill: none; stroke: url(#art-sleeper); stroke-width: 19; stroke-linecap: round; }
.art .hat { fill: light-dark(#e9cf9f, #cbb07c); stroke: light-dark(#b98a5e, #8f6d4c); stroke-width: 1; }
.art .window-bar { fill: var(--art-bg-2); }
.art .said { transition: opacity 500ms; }
.art .said.teal { fill: var(--art-teal); }
.art .said.grey { fill: var(--art-line); }
.art .said.news { fill: var(--art-amber); }
.scene:not([data-phone='lit']) .said.news { opacity: 0; }
.scene[data-chat='asleep'] .said.first { opacity: 0.28; }
.art .zzz text { fill: var(--art-violet); font: 700 15px var(--font-sans, sans-serif); }
.art .zzz text:nth-child(2) { font-size: 19px; }
.art .zzz text:nth-child(3) { font-size: 24px; }
.scene:not([data-chat='asleep']) .zzz { opacity: 0; }
.art .phone-back { fill: var(--art-dark); stroke: var(--art-panel); stroke-width: 1.4; }
.art .phone-screen { fill: light-dark(#4a5260, #2b303b); transition: fill 300ms; }
.art .phone-halo { fill: url(#art-light); opacity: 0; transition: opacity 300ms; }
.art .phone-news rect { fill: var(--art-teal); }
.scene:not([data-phone='lit']) .phone-news { opacity: 0; }
.scene[data-phone='lit'] .phone-screen { fill: light-dark(#fff, #e9fff9); }
.scene[data-phone='lit'] .phone-halo { opacity: 0.8; }
.art .buoy { fill: var(--art-red); }
.art .crab { fill: light-dark(#d9654b, #e2836c); }
.art .crab path { fill: none; stroke: light-dark(#d9654b, #e2836c); stroke-width: 1.8; stroke-linecap: round; }
.art .crab .eye { fill: var(--art-ink); }

.ship .shadow { fill: #0b1f2c; }
.ship .top { stroke: none; }
.ship path { stroke-linejoin: round; }
.ship .deck { fill: light-dark(#e6c9a4, #9a7855); }
.ship .crate { fill: var(--art-amber); stroke: light-dark(#a9640f, #9a662a); stroke-width: 0.7; }
.ship .windows { fill: light-dark(#7fb4d8, #5b7f9b); }
.ship .barrel { fill: light-dark(#8a5a2e, #9a6b3e); }
.ship .barrel .lid { fill: light-dark(#c08a52, #c79a66); }
.ship .lid { fill: var(--art-dark); }
.ship .timber { fill: light-dark(#6b4a35, #7d5a42); }
.ship .mast { fill: none; stroke: light-dark(#4a3325, #a67c55); stroke-width: 3; stroke-linecap: round; }
.ship .black-sail { fill: light-dark(#23272f, #0d0f13); stroke: light-dark(#23272f, #4e5769); stroke-width: 1.5; }
.ship .skull { fill: #fff; }
.ship .skull .eye { fill: #23272f; }
.art .wake { fill: none; stroke: light-dark(#fff, #7ba0bb); stroke-width: 2.2; }

.art .paper { fill: light-dark(#fff, #f6f7f9); stroke: light-dark(#8a94a6, #aab2c2); stroke-width: 1.4; }
.art .fold { fill: none; stroke: light-dark(#aab2c2, #8a94a6); stroke-width: 1.4; stroke-linejoin: round; }
.art .seal circle { fill: light-dark(#0a7266, #0a7266); stroke: #fff; stroke-width: 1.2; }
.art .seal path { fill: none; stroke: #fff; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
.art .is-forged .seal circle { fill: #cf3d30; }
.art .is-forged .seal path { d: path('M-2.6 -.6l5.2 5.2M2.6 -.6l-5.2 5.2'); }
.art .bird-body { fill: light-dark(#fff, #f6f7f9); stroke: light-dark(#7d8799, #aab2c2); stroke-width: 1.3; stroke-linejoin: round; }
.art .wing { fill: light-dark(#eef1f5, #dfe4ec); stroke: light-dark(#7d8799, #8a94a6); stroke-width: 1.3; stroke-linejoin: round; transform-origin: 0 -2px; }
.art .wing.far { fill: light-dark(#cfd6e0, #b6bfcd); }
.art .wing-tip { fill: light-dark(#5e687e, #7d8799); }
.art .beak { fill: var(--art-amber); }
.art .bird .eye { fill: #23272f; }
.art .legs { fill: none; stroke: var(--art-amber); stroke-width: 1.8; stroke-linecap: round; }
.art .parrot .bird-body { fill: light-dark(#cf3d30, #f0675a); stroke: light-dark(#8f2419, #b8473b); }
.art .parrot .wing { fill: light-dark(#1d64a0, #6bade2); stroke: light-dark(#134a78, #4d8cbd); }
.art .parrot .wing.far, .art .parrot .wing-tip { fill: light-dark(#d98a1f, #e2a74f); }
.art .bird[data-pose='sits'] .flying, .art .bird:not([data-pose='sits']) .sitting { display: none; }
.art .bird:not(.has-letter) .letter { display: none; }

.art .tag rect { fill: var(--art-panel); stroke: var(--art-line); stroke-width: 1.4; }
.art .tag text { fill: var(--art-ink); font: 700 16px var(--font-sans, sans-serif); text-anchor: middle; }
.art .tag.good rect { fill: var(--art-teal); stroke: var(--art-panel); }
.art .tag.bad rect { fill: light-dark(#cf3d30, #b8372b); stroke: var(--art-panel); }
.art .tag:is(.good, .bad) text { fill: light-dark(#fff, #0b1f1c); }
.art .tag.bad text { fill: #fff; }
.art .ring { fill: none; stroke: var(--art-teal); stroke-width: 3; }
.art .splash { fill: none; stroke: light-dark(#fff, #9cc3de); stroke-width: 3; }
`;
