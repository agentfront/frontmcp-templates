/** The railway and its trains. The signal is red, unless `data-signal` is `go`. */
export const railwayCss = `
:root { --art-red: light-dark(#cf3d30, #f0675a); --art-green: light-dark(#12986f, #46d39c); --art-dark: light-dark(#2f3540, #12151a); }
.stop-red { stop-color: var(--art-red); }
.stop-green { stop-color: var(--art-green); }
.stop-violet { stop-color: var(--art-violet); }
.art .dark { fill: var(--art-dark); }
.art .plate-text { fill: var(--art-muted); font: 600 11px var(--font-mono, monospace); letter-spacing: 2px; }
.art .ground-text { fill: var(--art-blue); font: 700 11.5px var(--font-mono, monospace); letter-spacing: 1px; }
.art .ground-text.ask { fill: var(--art-violet); }
.art .sleepers { fill: none; stroke: light-dark(#d3c3ad, #75685a); stroke-width: 4; stroke-linecap: round; }
.art .rail { fill: none; stroke: light-dark(#7d8799, #99a1b3); stroke-width: 2; stroke-linejoin: round; }
.art .arch { fill: light-dark(#2b3440, #0e1115); stroke: var(--art-teal); stroke-width: 3; }
.art .clock { fill: var(--art-panel); stroke: var(--art-line); stroke-width: 1.4; }
.art .hands { fill: none; stroke: var(--art-ink); stroke-width: 1.8; stroke-linecap: round; }
.art .sign-back { fill: #0b1f2c; opacity: 0.28; }
.art .sign { fill: var(--art-amber); stroke: var(--art-panel); stroke-width: 3; }
.art .sign-euro { fill: none; stroke: #fff; stroke-width: 4; stroke-linecap: round; }
.art .pole { fill: none; stroke: var(--art-muted); stroke-width: 4; stroke-linecap: round; }
.art .post { fill: none; stroke: var(--art-ink); stroke-width: 5; stroke-linecap: round; }
.art .grip { fill: var(--art-red); stroke: var(--art-panel); stroke-width: 1.5; }
.art .handle { fill: none; stroke: var(--art-ink); stroke-width: 2; }
.art .you .body { fill: url(#art-you); }
.art .window-bar { fill: var(--art-bg-2); }
.art .said.teal { fill: var(--art-teal); }
.art .said.grey { fill: var(--art-line); }

.art .arm-red { fill: var(--art-red); }
.art .arm-white { fill: #fff; }
.art .lamps { fill: var(--art-dark); stroke: var(--art-panel); stroke-width: 1.5; }
.art .light-red { fill: var(--art-red); }
.art .light-green { fill: var(--art-green); }
.art .halo.red { fill: url(#light-red); }
.art .halo.green { fill: url(#light-green); }
.art:not([data-signal='go']) .light-green, .art[data-signal='go'] .light-red { opacity: 0.14; }
.art:not([data-signal='go']) .halo.green, .art[data-signal='go'] .halo.red { opacity: 0; }
.art[data-signal='go'] .signal-arm { transform: rotate(52deg); }
.art .lever { transform: rotate(-24deg); }
.art[data-signal='go'] .lever { transform: rotate(24deg); }

.trains .shadow { fill: #0b1f2c; }
.trains .cast { fill: #0b1f2c; opacity: 0.13; mix-blend-mode: normal; }
.trains .band { fill: #fff; opacity: 0.85; }
.trains .lamp { fill: var(--art-amber); }
.trains .top { stroke: none; }
.trains .glass { stroke: none; }
.art .coin-side { fill: var(--art-amber); }
.art .coin-side .lid { fill: light-dark(#f3b757, #f0c37a); stroke: light-dark(#b9711a, #b97f35); stroke-width: 0.8; }
.art .rings { fill: none; stroke: light-dark(#a9640f, #9a662a); stroke-width: 0.9; }
.trains .dark .lid { fill: light-dark(#4a5260, #2b303b); }
.art .steam { fill: light-dark(#aeb7c6, #7d8799); }
.art .tag rect { fill: var(--art-panel); stroke: var(--art-line); stroke-width: 1.4; }
.art .tag text { fill: var(--art-ink); font: 700 17px var(--font-sans, sans-serif); text-anchor: middle; }
.art .ring { fill: none; stroke: var(--art-teal); stroke-width: 3; }
`;
