/** The bakery. `data-recipe` is `open` or `closed`, `data-oven` is `on` while it bakes, and `data-folds` counts the layers. */
export const bakeryCss = `
:root {
  --art-cream: light-dark(#fff6e6, #54473c);
  --art-cream-2: light-dark(#f6e4c8, #463a31);
  --art-brick: light-dark(#d3764f, #a9583a);
  --art-stone: light-dark(#e8d6bd, #6d5b4b);
  --art-steel: light-dark(#dfe6ec, #6f7b8c);
  --art-lit: light-dark(#ffd98a, #e7b661);
}
.stop-warmth { stop-color: light-dark(#ffe2b0, #57401f); }
.of-guest { --who: var(--art-teal); }
.of-baker { --who: light-dark(#ffffff, #dfe3ea); }
.art .coat { fill: var(--who); }
.art .of-baker .coat { stroke: light-dark(#c9b79c, #8b7a66); stroke-width: 1.2; }
.art .coat-shade { fill: #0b1f2c; opacity: 0.1; }
.art .apron { fill: var(--art-brick); }
.art .apron-string { fill: none; stroke: var(--art-brick); stroke-width: 2; stroke-linecap: round; }
.art .of-baker .head { fill: light-dark(#23272f, #8b93a5); }
.art .baker-hat { fill: light-dark(#ffffff, #f0f2f6); stroke: light-dark(#c9b79c, #8b7a66); stroke-width: 1.2; stroke-linejoin: round; }

.art .tile-light { fill: light-dark(#fbe6cf, #4b3d35); }
.art .tile-dark { fill: light-dark(#f0c7a4, #5e4a3d); }
.art .wall-right { fill: var(--art-cream); }
.art .wall-left { fill: var(--art-cream-2); }
.art .wall-base { fill: light-dark(#8fc3b7, #36625a); }
.art .wall-rail { fill: var(--art-teal); }
.art .wall-cut { fill: light-dark(#b98a5e, #8a6646); }
.art .window-frame { fill: var(--art-wood); }
.art .window-light { fill: light-dark(#cfeaf6, #34516a); }
.art .window-bars { fill: none; stroke: var(--art-wood); stroke-width: 3; }

.art .wood { fill: var(--art-wood); }
.art .cream { fill: var(--art-cream); }
.art .panel { fill: light-dark(#f4dcba, #64554a); }
.art .brick { fill: var(--art-brick); }
.art .stone { fill: var(--art-stone); }
.art .steel { fill: var(--art-steel); }
.art .mortar { fill: none; stroke: light-dark(#fff1dd, #e7c3a8); stroke-width: 1; opacity: 0.32; }
.art .oven-arch { fill: var(--art-stone); }
.art .oven-mouth { fill: light-dark(#4a2a1c, #241510); }
.art .oven-fire { fill: url(#art-fire); opacity: 0.72; transition: opacity 400ms; }
.scene[data-oven='on'] .oven-fire { opacity: 1; }
.art .oven-sill { fill: light-dark(#8a6b52, #3d2f27); }
.art .dial { fill: light-dark(#fffaf0, #f0e6d6); stroke: light-dark(#8a4a2e, #5e2f1c); stroke-width: 2; }
.art .dial-marks { fill: none; stroke: #8a6b52; stroke-width: 1.4; }
.art .needle { fill: none; stroke: #a3312a; stroke-width: 2.6; stroke-linecap: round; transform-origin: 136px 48px; transition: transform 500ms; }
.art .smoke circle { fill: light-dark(#e9dfd2, #6a625c); opacity: 0; }
.scene[data-oven='on'] .smoke circle { opacity: 0.85; transition: opacity 500ms; }
.art .steel-door { fill: light-dark(#f2f6f9, #8693a5); stroke: light-dark(#b9c4ce, #566173); stroke-width: 1.2; }
.art .handle { fill: light-dark(#8896a5, #3f4858); }
.art .flake { fill: none; stroke: var(--art-blue); stroke-width: 2; stroke-linecap: round; }
.art .flour-dust { fill: #fff; opacity: 0.5; }
.art .pin { fill: light-dark(#e8c79c, #d8b184); stroke: light-dark(#b98a5e, #6d4e34); stroke-width: 1; }
.art .pin-grip { fill: none; stroke: light-dark(#a3312a, #c4574d); stroke-width: 5; stroke-linecap: round; }
.art .tray { fill: light-dark(#e9eef2, #a5b0bf); stroke: light-dark(#9fb0bd, #5c6879); stroke-width: 1; }
.art .sack { fill: light-dark(#f3e2c4, #c9b48f); stroke: light-dark(#c7a878, #83694a); stroke-width: 1.2; }
.art .sack-tie { fill: none; stroke: light-dark(#a37a48, #6d5236); stroke-width: 2.4; stroke-linecap: round; }
.art .ear { fill: none; stroke: light-dark(#c4873a, #e2a74f); stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
.art .jar { fill: light-dark(#ffffff, #dfe3ea); stroke: light-dark(#c9b79c, #6a5a4b); stroke-width: 1; }
.art .jar.grain { fill: light-dark(#ecc58a, #c89a5c); }
.art .jar.jam { fill: light-dark(#c2475a, #a63c4d); }
.art .jar-lid { fill: var(--art-wood); }
.art .cover { fill: var(--art-teal); }
.art .cover-line { fill: none; stroke: #ffe3a6; stroke-width: 1.6; }
.art .cover-text { fill: #ffe3a6; font: 700 7.5px var(--font-mono, monospace); text-anchor: middle; }
.art .book .ear { stroke: #ffe3a6; stroke-width: 2.2; }
.art .book { transition: opacity 300ms; }
.scene[data-recipe='open'] .book { opacity: 0; }
.art .open-book { transition: opacity 300ms; }
.scene:not([data-recipe='open']) .open-book { opacity: 0; }
.art .book-back { fill: var(--art-teal); }
.art .book-page { fill: #fffdf6; stroke: #d9c7a4; stroke-width: 0.8; }
.art .book-text { fill: none; stroke: #8a7a5e; stroke-width: 1.3; stroke-linecap: round; }

.art .plate-text { fill: var(--art-muted); font: 600 11px var(--font-mono, monospace); letter-spacing: 2px; }
.art .dough-body { fill: light-dark(#f7e3bd, #f0d9b0); stroke: light-dark(#cda56a, #a8824f); stroke-width: 1.4; }
.art .dough-light { fill: none; stroke: #fff; stroke-width: 3; stroke-linecap: round; opacity: 0.8; }
.art .dough-layers { fill: none; stroke: #cda56a; stroke-width: 1.4; opacity: 0; transition: opacity 250ms; }
.traveller[data-folded] .dough-layers { opacity: 1; }
.traveller .dough { transition: transform 500ms, opacity 200ms; }
.traveller[data-risen] .dough { transform: scale(1.28); }
.traveller[data-hidden] .dough { opacity: 0; }

.art .sheet { fill: light-dark(#fff, #f6f7f9); stroke: light-dark(#8a94a6, #aab2c2); stroke-width: 1.4; }
.art .sheet-line { fill: none; stroke: #aab2c2; stroke-width: 3; stroke-linecap: round; }
.art .sheet-line.marked { stroke: #0a7266; stroke-width: 4; }

.art .pages { fill: light-dark(#fffdf6, #e8e0d0); }
.art .ear.large { stroke: #ffe3a6; stroke-width: 4; }
.art .chain { fill: none; stroke: light-dark(#8896a5, #aab2c2); stroke-width: 2.6; }
.art .shackle { fill: none; stroke: light-dark(#8896a5, #aab2c2); stroke-width: 5; }
.art .lock { fill: var(--art-amber); stroke: light-dark(#8a5300, #5c3c0c); stroke-width: 1.2; }
.art .lock-light { fill: light-dark(#fff3d6, #3d2f17); transition: fill 200ms; }
.art[data-lamp='red'] .lock-light { fill: #cf3d30; }

@media (prefers-reduced-motion: no-preference) {
  .art .oven-fire { transform-origin: 66px 84px; animation: flicker 900ms ease-in-out infinite alternate; }
  .scene[data-oven='on'] .smoke { animation: rise 1500ms ease-out infinite; }
}
@keyframes flicker { to { transform: scaleY(0.9) scaleX(1.03); } }
@keyframes rise { from { opacity: 0.2; translate: 0 10px; } to { opacity: 1; translate: 0 -6px; } }
`;
