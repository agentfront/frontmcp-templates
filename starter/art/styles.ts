/** The colors and lines of every drawing. They are the drawing colors of frontmcp.dev. */
export const artCss = `
/* The drawing colors of frontmcp.dev. */
:root {
  --art-bg: light-dark(#f6f7f9, #1c2027);
  --art-bg-2: light-dark(#eceef2, #20242c);
  --art-panel: light-dark(#ffffff, #2b303b);
  --art-panel-2: light-dark(#f6f7f9, #343a46);
  --art-line: light-dark(#cfd4dc, #4e5769);
  --art-grid: light-dark(rgb(35 39 47 / 6%), rgb(246 247 249 / 5%));
  --art-ink: light-dark(#23272f, #f6f7f9);
  --art-muted: light-dark(#5e687e, #99a1b3);
  --art-teal: light-dark(#0a7266, #3dbdab);
  --art-blue: light-dark(#1d64a0, #6bade2);
  --art-violet: light-dark(#7a4fc4, #b69cf0);
  --art-soft: light-dark(#dff2ee, #234541);
  --art-amber: light-dark(#d98a1f, #e2a74f);
  --art-glass: light-dark(#d9ebf7, #3b4d63);
  --art-wood: light-dark(#b98a5e, #a67c55);
  --art-clay: light-dark(#d9825b, #c4714b);
  --art-warm: light-dark(#fbe3b8, #7d6437);
}

.art :is(.top, .left, .right, .side, .edge, .door, .glass, .shutter) { stroke: var(--art-line); stroke-width: 1.2; stroke-linejoin: round; vector-effect: non-scaling-stroke; }
.art .top { fill: var(--art-panel); }
.art .right { fill: var(--art-panel-2); }
.art .left { fill: var(--art-bg-2); }
.art .side { fill: var(--art-bg-2); stroke: none; }
.art .edge { fill: var(--art-bg-2); }
.art .teal { fill: var(--art-teal); }
.art .blue { fill: var(--art-blue); }
.art .violet { fill: var(--art-violet); }
.art .amber { fill: var(--art-amber); }
.art .ridge { fill: var(--art-teal); filter: brightness(0.82); }
.art .tile { fill: none; stroke: var(--art-panel); stroke-width: 1.2; opacity: 0.28; }
.art .shade-left { fill: #0b1f2c; opacity: 0.26; }
.art .shade-right { fill: #0b1f2c; opacity: 0.12; }
.art .cast { fill: var(--art-line); opacity: 0.55; mix-blend-mode: multiply; }
.art .glass { fill: var(--art-glass); }
.art .glass.warm { fill: var(--art-warm); }
.art .frame { fill: none; stroke: var(--art-panel); stroke-width: 1.6; }
.art .door { fill: var(--art-panel-2); }
.art .door.teal { fill: var(--art-teal); }
.art .shutter { fill: var(--art-panel); }
.art .slat { fill: none; stroke: var(--art-line); stroke-width: 1.4; }
.art .knob { fill: var(--art-amber); }
.art .tape { fill: #fff; opacity: 0.75; }
.art .label { fill: #fff; opacity: 0.9; }
.art .tire { fill: light-dark(#23272f, #12151a); }
.art .hub { fill: var(--art-line); }
.art .lamp { fill: var(--art-amber); }
.art .trunk { stroke: var(--art-muted); stroke-width: 3.5; stroke-linecap: round; }
.art .leaf { fill: var(--art-soft); stroke: var(--art-teal); stroke-width: 1.3; }
.art .leaf-shade { fill: var(--art-teal); opacity: 0.28; }
.art .body { fill: url(#art-body); }
.art .head { fill: var(--art-ink); }
.art .phone { fill: var(--art-panel); stroke: var(--art-ink); stroke-width: 2; }
.art .pin { fill: var(--art-teal); stroke: var(--art-panel); stroke-width: 2.5; }
.art .pin-eye { fill: var(--art-panel); }
.art .slot { fill: var(--art-bg); stroke: var(--art-line); stroke-width: 1; }
.art .led { fill: var(--art-teal); }
.art .led.blue { fill: var(--art-blue); }
.art .led.violet { fill: var(--art-violet); }
.art .glow { fill: url(#art-glow); }
.art .mark-top { fill: url(#art-mark); }
.art .soft { fill: var(--art-soft); }
.art .wood { fill: var(--art-wood); }
.art .clay { fill: var(--art-clay); }
.art .arm { fill: none; stroke: var(--art-ink); stroke-width: 3; stroke-linecap: round; stroke-linejoin: round; }
.art .shade { fill: var(--art-teal); }
.art .shade-rim { fill: var(--art-warm); }
.art .light { fill: var(--art-warm); opacity: 0.7; }
.art .ground { fill: var(--art-line); opacity: 0.4; }
.art .slot-ring { fill: none; stroke: var(--art-teal); stroke-width: 1.6; stroke-dasharray: 4 4; }
.art .glyph { fill: none; stroke: #fff; stroke-width: 4; stroke-linecap: round; stroke-linejoin: round; }
.art .glyph.dark { stroke: var(--art-ink); }
.art .plus { fill: none; stroke: #fff; stroke-width: 2.6; stroke-linecap: round; }
.art .screen { fill: light-dark(#23272f, #14171c); stroke: var(--art-line); stroke-width: 1.2; stroke-linejoin: round; }
.art .code-line { fill: none; stroke: light-dark(#3dbdab, #3dbdab); stroke-width: 3; stroke-linecap: round; }
.art :is(.up, .up-head) { fill: none; stroke: var(--art-teal); stroke-width: 3; stroke-linecap: round; stroke-linejoin: round; }
.art .up { stroke-dasharray: 0.1 8; }
.stop-teal { stop-color: var(--art-teal); }
.stop-blue { stop-color: var(--art-blue); }
`;
