/** The theater. `data-curtain` is `closed`, `text` or `open`, and `data-show` says which set is on the stage. */
export const theaterCss = `
:root {
  --art-velvet: light-dark(#b23a48, #d4606c);
  --art-velvet-deep: light-dark(#8e2b38, #8f3340);
  --art-gold: light-dark(#e0a63a, #d9a548);
  --art-dark: light-dark(#2f3540, #12151a);
  --art-lit: light-dark(#ffd36e, #ffdc8a);
}
.stop-velvet { stop-color: light-dark(#f3cfd0, #4a2733); }
.stop-gold { stop-color: light-dark(#ffe3ab, #55421f); }
.stop-light { stop-color: light-dark(#ffcf5c, #ffe6a3); }
.of-guest { --who: var(--art-teal); }
.of-clerk { --who: var(--art-velvet); }
.art .coat { fill: var(--who); }
.art .coat-shade { fill: #0b1f2c; opacity: 0.16; }
.art .cap { fill: var(--art-velvet); }
.art .cap-band { fill: var(--art-gold); }
.art .coat-violet { fill: var(--art-violet); }
.art .coat-blue { fill: var(--art-blue); }
.art .coat-amber { fill: var(--art-amber); }
.art .coat-teal { fill: var(--art-teal); }
.art .coat-clay { fill: var(--art-clay); }
.art .coat-grey { fill: light-dark(#7d8799, #7d8799); }
.art .hat { fill: light-dark(#4e5769, #aab2c2); }
.art .scarf { fill: var(--art-violet); }

.art :is(.velvet, .gold, .cut-wall, .roof) { stroke: none; }
.art .roof { fill: light-dark(#93303d, #7c2f3b); }
.art .roof-seam { fill: none; stroke: #fff; stroke-width: 1; opacity: 0.16; }
.art .skylight { fill: light-dark(#ffe3a6, #8a6d35); }
.art .velvet { fill: var(--art-velvet); }
.art .gold { fill: var(--art-gold); }
.art .cut-wall { fill: light-dark(#93303d, #7c2f3b); }
.art .cut { fill: light-dark(#93303d, #7c2f3b); }
.art .hall-floor { fill: light-dark(#f4e9dc, #3a3440); }
.art .carpet { fill: light-dark(#ebc9c4, #55303a); }
.art .row-letter { fill: light-dark(#8e2b38, #e9b7bb); font: 700 10px var(--font-mono, monospace); text-anchor: middle; }
.art .hall-wall { fill: light-dark(#fbeee6, #40343f); }
.art .wall-stripe { fill: light-dark(#f5dcd3, #4b3a46); }
.art .wainscot { fill: light-dark(#e2b9a4, #5a3f45); }
.art .loge-inside { fill: light-dark(#7d2e3b, #241a22); }
.art .exit { fill: light-dark(#7d2e3b, #241a22); }
.art .exit-sign { fill: light-dark(#12986f, #46d39c); }
.art .wall-front { fill: light-dark(#f3ddd2, #52404a); stroke: var(--art-line); stroke-width: 1; }
.art .gold-frame { fill: none; stroke: var(--art-gold); stroke-width: 5; }
.art .apron { fill: light-dark(#a87146, #6d4a3a); }
.art .bulb { fill: var(--art-lit); }
.art .marquee-board { fill: light-dark(#2a2030, #17121c); stroke: var(--art-gold); stroke-width: 1.6; }
.art .marquee-text { fill: var(--art-lit); font: 700 11px var(--font-sans, sans-serif); letter-spacing: 0.6px; text-anchor: middle; }
.art .bill { fill: var(--art-panel); stroke: var(--art-line); stroke-width: 1; }
.art .bill-star { fill: var(--art-velvet); }
.art .pole { fill: none; stroke: var(--art-muted); stroke-width: 2.4; stroke-linecap: round; }
.art .roof-flag { fill: var(--art-velvet); }

.art .stage-back { fill: light-dark(#2a2030, #17121c); }
.art .stage-floor { fill: light-dark(#c99a68, #77563d); }
.art .set { opacity: 0; transition: opacity 400ms; }
.art[data-show='tempest'] [data-set='tempest'], .art[data-show='dream'] [data-set='dream'], .art[data-show='hamlet'] [data-set='hamlet'] { opacity: 1; }
.art .sky.storm { fill: light-dark(#7f93bb, #2c3a5c); }
.art .sky.night { fill: light-dark(#3d3a75, #211f47); }
.art .sky.dusk { fill: light-dark(#e6a98c, #54364a); }
.art .cloud { fill: light-dark(#e8ecf5, #6b7894); }
.art .bolt { fill: var(--art-lit); }
.art .wave-far { fill: light-dark(#3f79b5, #2f5f95); }
.art .wave-near { fill: light-dark(#1d5f9a, #4a8bc6); }
.art .set-pole { fill: none; stroke: light-dark(#5a3d22, #c9a27a); stroke-width: 2.4; stroke-linecap: round; }
.art .sail { fill: light-dark(#fff8ea, #f0e6d2); }
.art .hull { fill: light-dark(#7a4a26, #a8693c); }
.art .hull-line { fill: none; stroke: var(--art-gold); stroke-width: 2; }
.art .porthole { fill: var(--art-lit); }
.art .set-flag { fill: var(--art-velvet); }
.art .moon { fill: light-dark(#fff1c4, #fbe7ac); }
.art .moon-spot { fill: light-dark(#f0d993, #e3c97f); }
.art .set-star { fill: #fff; }
.art .set-trunk { fill: light-dark(#5a4632, #6d5640); }
.art .leaf-far { fill: light-dark(#2f7a70, #23594f); }
.art .leaf-near { fill: light-dark(#12998a, #2f9686); }
.art .donkey-skin { fill: light-dark(#a59aa8, #a097a5); }
.art .donkey-nose { fill: light-dark(#e6dde6, #d8cfd8); }
.art .donkey-eye { fill: #23272f; }
.art .wreath { fill: none; stroke: var(--art-lit); stroke-width: 4; stroke-linecap: round; stroke-dasharray: 0.1 5.5; }
.art .fairy-string { fill: none; stroke: light-dark(#6f6bb0, #5a56a0); stroke-width: 1; }
.art .fairy { fill: var(--art-lit); }
.art .castle { fill: light-dark(#7f7590, #6b617c); }
.art .castle-window { fill: var(--art-lit); }
.art .castle-gate { fill: light-dark(#3d3448, #2a2333); }
.art .ghost path { fill: #fff; opacity: 0.92; }
.art .ghost circle { fill: #3d3448; }
.art .set-stool { fill: light-dark(#5a3d22, #8a5f3d); }
.art .skull { fill: light-dark(#fff8ea, #f0e6d2); }
.art .socket { fill: #3d3448; }

.art .velvet-cloth { fill: var(--art-velvet); }
.art .fold { fill: none; stroke: var(--art-velvet-deep); stroke-width: 3.4; opacity: 0.55; }
.art .hem { fill: var(--art-gold); }
.art .valance { fill: var(--art-velvet-deep); stroke: var(--art-gold); stroke-width: 1.6; }
.art .curtain { transform-box: fill-box; transition: transform 1100ms cubic-bezier(0.5, 0, 0.2, 1); }
.art .curtain.left { transform-origin: 0 0; }
.art .curtain.right { transform-origin: 100% 0; }
.art[data-curtain='open'] .curtain { transform: scaleX(0.13); }
.art .iron { transform: translateY(-104px); transition: transform 700ms cubic-bezier(0.5, 0, 0.2, 1); }
.art[data-curtain='text'] .iron { transform: none; }
.art .iron-sheet { fill: light-dark(#fbfaf7, #e5e2dc); }
.art .iron-text text { fill: #23272f; font: 600 11.5px var(--font-mono, monospace); }

.art .seat { transition: opacity 300ms; }
.art .seat .velvet, .art .piping { transition: fill 260ms; }
.art .piping { fill: none; stroke: #fff; stroke-width: 0.9; opacity: 0.35; }
.art .sitter { transition: opacity 400ms, transform 400ms; }
.art .audience .seat:not(.is-taken, .is-held) .sitter { opacity: 0; transform: translateY(-5px); }
.art .is-picked .velvet, .art .is-held .velvet { fill: var(--art-teal); }
.art .is-picked .piping, .art .is-held .piping { opacity: 0.9; }
.art .reserved { fill: #fff; opacity: 0; }
.art .reserved-line { fill: none; stroke: #23272f; stroke-width: 1; opacity: 0; }
.art .is-held :is(.reserved, .reserved-line) { opacity: 1; }
.art .beam { fill: url(#art-beam); opacity: 0.6; }
.art .pool-of-light { fill: var(--art-lit); opacity: 0.5; }
.art .lamp-body { fill: var(--art-dark); }
.art .lamp-arm { fill: none; stroke: var(--art-dark); stroke-width: 4; stroke-linecap: round; }

.art :is(.awning, .awning-light) { stroke: var(--art-line); stroke-width: 0.8; stroke-linejoin: round; }
.art .awning { fill: var(--art-velvet); }
.art .awning-light { fill: light-dark(#fff, #f3e4e2); }
.art .window-frame { fill: var(--art-panel); stroke: var(--art-line); stroke-width: 1; }
.art .window-light { fill: light-dark(#ffe9b5, #8a6d35); }
.art .grille { fill: none; stroke: var(--art-line); stroke-width: 1.2; }
.art .plate-sign { fill: var(--art-dark); }
.art .sign-text { fill: var(--art-lit); font: 700 7px var(--font-mono, monospace); letter-spacing: 1px; text-anchor: middle; }
.art .plate-text { fill: var(--art-muted); font: 600 11px var(--font-mono, monospace); letter-spacing: 2px; }
.art .rope-post { fill: none; stroke: var(--art-gold); stroke-width: 2.6; }
.art .post-foot, .art .post-top { fill: var(--art-gold); }
.art .rope { fill: none; stroke: var(--art-velvet); stroke-width: 3; stroke-linecap: round; }
.art .bubble { fill: var(--art-teal); stroke: var(--art-panel); stroke-width: 1.5; }
.art .bubble-line { fill: none; stroke: light-dark(#fff, #0b1f1c); stroke-width: 2.4; stroke-linecap: round; }
.art .sheet { fill: light-dark(#fff, #f6f7f9); stroke: light-dark(#8a94a6, #aab2c2); stroke-width: 1.4; }
.art .sheet-stage { fill: var(--art-velvet); }
.art .dot { fill: light-dark(#d9a0a6, #d9a0a6); }
.art .dot-picked { fill: #0a7266; }
.art .ticket { fill: var(--art-gold); stroke: var(--art-panel); stroke-width: 1.5; }
.art .ticket-line { fill: none; stroke: #fff; stroke-width: 1.6; stroke-dasharray: 2 2.6; }
.art .ticket-star { fill: #fff; }
.art .lamp-foot { fill: var(--art-dark); }
.art .lamp-light { fill: light-dark(#cfd4dc, #4e5769); transition: fill 200ms; }
.art .lamp-halo { fill: none; }
.art[data-lamp='red'] .lamp-light { fill: light-dark(#cf3d30, #f0675a); }
.art[data-lamp='red'] .lamp-halo { fill: light-dark(#cf3d30, #f0675a); opacity: 0.24; }
`;
