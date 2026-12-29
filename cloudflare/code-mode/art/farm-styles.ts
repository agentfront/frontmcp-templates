const CROP_COLORS = {
  wheat: 'light-dark(#f0c565, #b98f3d)',
  barley: 'light-dark(#e6d79a, #948a55)',
  potatoes: 'light-dark(#4f9c7e, #37755f)',
  carrots: 'light-dark(#86c29b, #528468)',
  lentils: 'light-dark(#b9d9b4, #6d8f6d)',
};

const isLit = (id: string) => `.scene[data-lit~='${id}']`;
const isSeen = (id: string) => `.scene[data-seen~='${id}']`;

/** The farm. `data-lit` names what the answer is about, and `data-seen` where the drone was. */
export const farmCss = (ids: string[]) => `
${Object.entries(CROP_COLORS).map(([crop, color]) => `.art .${crop} { fill: ${color}; }`).join('\n')}
.art .furrow { fill: none; stroke: #0b1f2c; stroke-opacity: 0.13; stroke-width: 2.6; stroke-linecap: round; }
.art .plot-name { fill: light-dark(#10202a, #f6f7f9); font: 600 10px var(--font-mono, monospace); }
.art .side-panel { fill: var(--art-panel-2); stroke: var(--art-line); stroke-width: 1.2; }
.art .rim { fill: var(--art-panel); stroke: var(--art-line); stroke-width: 1.2; }
.art .rim-hole { fill: var(--art-glass); stroke: var(--art-line); stroke-width: 1; }
.art .water { fill: var(--art-blue); opacity: 0.85; }
.art .hoop { fill: none; stroke: var(--art-line); stroke-width: 1.4; }
.art .pole { stroke: var(--art-muted); stroke-width: 4; stroke-linecap: round; fill: none; }
.art .pole.thin { stroke-width: 2.4; }
.art .cup { fill: var(--art-blue); }
.art .vane { fill: var(--art-amber); }
.scene .plate-text { fill: var(--art-muted); font: 600 11px var(--font-mono, monospace); letter-spacing: 2px; }
.stop-sun { stop-color: light-dark(#ffe2a3, #5b4a26); }
.scene .mark-of { opacity: 0; }
.scene .mark-shadow { fill: #0b1f2c; opacity: 0.25; }
.scene .drop { fill: var(--art-blue); stroke: #fff; stroke-width: 2.5; }
.scene .coin { fill: var(--art-amber); stroke: #fff; stroke-width: 2.5; }
.scene .euro { fill: none; stroke: #fff; stroke-width: 2.6; stroke-linecap: round; }
.scene[data-mark='drop'] :is(.coin, .euro), .scene[data-mark='coin'] .drop { display: none; }
.scene .trail { fill: none; stroke: var(--art-ink); stroke-width: 1.8; stroke-linecap: round; stroke-dasharray: 1 7; opacity: 0.42; }
.scene .trail.script { stroke: var(--art-violet); stroke-width: 3; opacity: 0.7; }
.scene .route { fill: none; stroke: var(--art-violet); stroke-width: 3.4; stroke-linecap: round; stroke-linejoin: round; }
.scene .spark { fill: #fff; stroke: var(--art-violet); stroke-width: 3; }
.scene .ping { fill: none; stroke: var(--art-violet); stroke-width: 3; }
.scene .ink-lines { fill: none; stroke: var(--art-line); stroke-width: 1.6; }
.scene .pile.code .top { fill: light-dark(#ece4fa, #57467a); }
.scene .pile.code :is(.left, .right) { fill: light-dark(#d9cbf3, #46386a); }
.scene .pile text { fill: var(--art-ink); font: 700 17px var(--font-sans, sans-serif); text-anchor: middle; }
.scene .drone-arm { stroke: var(--art-ink); stroke-width: 3; stroke-linecap: round; }
.scene .rotor { fill: var(--art-glass); fill-opacity: 0.9; stroke: var(--art-ink); stroke-width: 1.4; }
.scene .drone-shadow { fill: #0b1f2c; opacity: 0.14; }
.scene .blade { stroke: var(--art-ink); stroke-width: 1.8; stroke-linecap: round; }
.scene .load { opacity: 0; }
.scene [data-load='script'] .script, .scene [data-load='answer'] .answer { opacity: 1; }
.scene .load.answer .sheet { fill: #fff; stroke: var(--art-ink); }
.scene .load.answer .sheet-line { stroke: var(--art-muted); }
.scene .sheet { fill: var(--art-violet); stroke: #fff; stroke-width: 1.6; stroke-linejoin: round; }
.scene .sheet-line { fill: none; stroke: #fff; stroke-width: 1.8; stroke-linecap: round; }
${ids.map((id) => `${isLit(id)} .plot-${id} .mark-of { opacity: 1; }`).join('\n')}
${ids.map((id) => `${isLit(id)} .plot-${id} .lift { transform: translateY(-9px); }`).join('\n')}
${ids.map((id) => `${isSeen(id)} .plot-${id} .furrow { stroke-opacity: 0.3; }`).join('\n')}
${ids.map((id) => `.scene[data-way='code']${isSeen(id).slice(6)} .plot-${id} .furrow { stroke: var(--art-violet); stroke-opacity: 0.55; }`).join('\n')}
.scene[data-lit~='tank'] .tank { transform: translateY(-9px); }
.scene[data-lit~='tank'] .tank .rim { stroke: var(--art-teal); stroke-width: 3; }
`;
