const ROOMS = ['attic', 'garden', 'harbor', 'library', 'studio', 'tower'];
const lit = ROOMS.map((room) => `[data-lit~='${room}'] .room.${room} { fill: var(--art-lit); }\n[data-lit~='${room}'] .halo-of.${room} { opacity: 1; }`).join('\n');

/** The hotel, for the page and the widget. `data-lit` names the rooms with light. */
export const hotelCss = `
:root {
  --art-water: light-dark(#d5e8f5, #22384a);
  --art-lit: light-dark(#ffc04d, #ffce6b);
  --art-dark-room: light-dark(#a9bccd, #35485c);
}
.art .room { fill: var(--art-dark-room); stroke: var(--art-line); stroke-width: 1; }
.art .halo-of { fill: url(#art-lamp); opacity: 0; }
.art .sign { fill: var(--art-muted); font: 700 8px var(--font-mono, monospace); letter-spacing: 3px; }
.art .rail { fill: var(--art-panel); fill-opacity: 0.55; stroke: var(--art-line); stroke-width: 1.2; }
.art .mast { stroke: var(--art-muted); stroke-width: 2; }
.art .flag { fill: var(--art-amber); }
${lit}
.stop-lit { stop-color: var(--art-lit); }
`;

const COLUMNS = [0, 1, 2, 3, 4, 5];

/** The harbor. `data-tools` names the columns whose crate is on the quay. */
export const harborCss = `
.art .rust { fill: light-dark(#a8472a, #e39470); }
.art .rib { stroke: #0b1f2c; stroke-opacity: 0.22; stroke-width: 1.6; fill: none; }
.art .stencil { fill: light-dark(#fff, #10202a); font: 700 14px var(--font-mono, monospace); letter-spacing: 0.5px; }
.art .stencil.small { font-size: 9.5px; font-weight: 600; letter-spacing: 0; }
.scene .plate-text { fill: var(--art-muted); font: 600 11px var(--font-mono, monospace); letter-spacing: 2px; }
.scene .wave { fill: none; stroke: var(--art-panel); stroke-width: 2.4; stroke-linecap: round; opacity: 0.9; }
.scene .cable { stroke: var(--art-ink); stroke-width: 1.8; }
.scene .cable { transform-origin: 0 -112px; }
.scene .hook { stroke: var(--art-amber); stroke-width: 5; stroke-linecap: round; }
.stop-water { stop-color: var(--art-water); }
.stop-violet { stop-color: var(--art-violet); }
.scene .arc { fill: none; stroke: var(--art-teal); stroke-width: 2.4; stroke-linecap: round; stroke-dasharray: 1 8; opacity: 0.6; }
.scene .mover { opacity: 0; }
.scene .halo { fill: var(--art-teal); opacity: 0.22; }
.scene .dot { fill: var(--art-teal); stroke: var(--art-panel); stroke-width: 2; }
${COLUMNS.map((index) => `.scene[data-tools~='${index}'] .home-${index}, .scene:not([data-tools~='${index}']) .tool-${index} { opacity: 0; }`).join('\n')}
${COLUMNS.map((index) => `.scene[data-active='${index}'] .tool-${index} .lift { transform: translateY(-12px); }`).join('\n')}
`;
