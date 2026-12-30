/** The night scene. `data-sky` is `clear` or `cloudy`, and `data-chat` is `open` or `closed`. */
export const observatoryCss = `
:root {
  --art-dark: light-dark(#2f3540, #12151a);
  --art-lit: light-dark(#ffcf6b, #ffd98a);
  --art-meadow: light-dark(#a9cdb4, #2f5148);
  --art-meadow-high: light-dark(#bcdcc3, #3a6156);
  --art-meadow-side: light-dark(#7fa98f, #223d37);
}
.stop-light { stop-color: var(--art-lit); }
.stop-milky { stop-color: #8f9be6; }
.stop-night-high { stop-color: light-dark(#131a3f, #10163a); }
.stop-night-low { stop-color: light-dark(#3d4a8f, #2f3a78); }
.stop-dome-dark { stop-color: light-dark(#c9d2e6, #7b87a5); }
.stop-dome-light { stop-color: light-dark(#ffffff, #c4cde0); }

.art .night { fill: url(#art-night); }
.art .milky { fill: url(#art-milky); }
.art .star { fill: #fff; }
.art .moon { fill: #fff1c4; }
.art .moon-halo { fill: url(#art-light); opacity: 0.35; }
.art .cloud { fill: light-dark(#dfe5f3, #8b97b8); transition: transform 1800ms cubic-bezier(0.3, 0, 0.2, 1), opacity 1800ms; }
.art .cloud.far { fill: light-dark(#b9c4de, #6d7a9e); }
.scene[data-sky='clear'] .cloud { opacity: 0; }
.scene[data-sky='clear'] .cloud.from-left { transform: translateX(-420px); }
.scene[data-sky='clear'] .cloud.from-right { transform: translateX(420px); }

.art .hill .top { fill: var(--art-meadow); stroke: none; }
.art .hill.high .top { fill: var(--art-meadow-high); }
.art .hill .side, .art .hill .edge { fill: var(--art-meadow-side); stroke: none; }
.art .plate-text { fill: light-dark(#1f4a37, #b9d8c8); font: 600 11px var(--font-mono, monospace); letter-spacing: 2px; }
.art .wall { fill: var(--art-panel); stroke: var(--art-line); stroke-width: 1; }
.art .wall-foot { fill: none; stroke: var(--art-line); stroke-width: 2; }
.art .lit { fill: var(--art-lit); stroke: var(--art-dark); stroke-width: 1.4; stroke-linejoin: round; }
.art .door-frame { fill: var(--art-teal); stroke: var(--art-line); stroke-width: 1; }
.art .dome { fill: url(#art-dome); stroke: var(--art-line); stroke-width: 1; }
.art .dome-shade { fill: #0b1f2c; opacity: 0.08; }
.art .dome-ring { fill: var(--art-teal); }
.art .rib { fill: none; stroke: #0b1f2c; stroke-width: 1.2; opacity: 0.18; }
.art .slit { fill: light-dark(#262d4d, #0f1330); }
.art .slit-light { fill: var(--art-lit); opacity: 0.28; transition: opacity 300ms; }
.art .slit-edge { fill: none; stroke: var(--art-teal); stroke-width: 4; stroke-linecap: round; }
.art .tube { fill: light-dark(#ffffff, #dbe1ee); stroke: light-dark(#8a94a6, #6b7690); stroke-width: 1.2; }
.art .tube-shade { fill: #0b1f2c; opacity: 0.14; }
.art .tube-dark { fill: light-dark(#3b4358, #20263a); }
.art .lens { fill: light-dark(#9fd8ff, #9fd8ff); }

.art .tent-back { fill: light-dark(#c0672a, #9a5526); }
.art .tent-side { fill: light-dark(#d9772f, #b3652d); }
.art .tent-front { fill: light-dark(#f0923f, #cf7a38); }
.art .tent-door { fill: light-dark(#5b3322, #3a2219); transition: fill 600ms; }
.art .tent-flap { fill: light-dark(#ffb36b, #e2925a); }
.art .tent-pole { stroke: var(--art-dark); stroke-width: 2.4; stroke-linecap: round; }
.art .zzz text { fill: light-dark(#6b3fb5, #c3adf5); font: 700 15px var(--font-sans, sans-serif); }
.art .zzz text:nth-child(2) { font-size: 19px; }
.art .zzz text:nth-child(3) { font-size: 24px; }
.scene:not([data-chat='closed']) .zzz { opacity: 0; }
.scene[data-chat='closed'] .tent-door { fill: var(--art-lit); }
.art .chat-screen { fill: light-dark(#ffffff, #f6f7f9); transition: fill 500ms; }
.art .said { transition: opacity 400ms; }
.art .said.teal { fill: #0a7266; }
.art .said.grey { fill: #cfd4dc; }
.art .said.news { fill: #d98a1f; }
.scene:not([data-news]) .said.news { opacity: 0; }
.scene[data-chat='closed'] .chat-screen { fill: light-dark(#39415a, #1a1f2b); }
.scene[data-chat='closed'] .said { opacity: 0; }
.art .pole { fill: none; stroke: var(--art-dark); stroke-width: 3; stroke-linecap: round; }
.art .lit-ball { fill: var(--art-lit); }
.art .lantern-pool { fill: url(#art-light); opacity: 0.55; }
.art .coat { fill: url(#art-body); }
.art .coat-shade { fill: #0b1f2c; opacity: 0.16; }
.art .light-in { fill: url(#art-light); opacity: 0; }
.scene.is-exposing .slit-light { opacity: 0.85; }

.art .bubble { fill: var(--art-teal); stroke: var(--art-panel); stroke-width: 1.5; }
.art .bubble-line { fill: none; stroke: light-dark(#fff, #0b1f1c); stroke-width: 2.6; stroke-linecap: round; stroke-linejoin: round; }
.art .photo-paper { fill: #fff; stroke: #aab2c2; stroke-width: 0.6; }
.art .photo-sky { fill: #141a3c; }
.art .photo-arm { fill: none; stroke: #d9a9c0; stroke-width: 2; stroke-linecap: round; }
.art .photo-core { fill: #ffe6c4; }

@media (prefers-reduced-motion: no-preference) {
  .scene.is-exposing .light-in { animation: light-in 900ms ease-out; }
  .art .star-1 { animation: twinkle 3.4s ease-in-out infinite alternate; }
  .art .star-3 { animation: twinkle 4.6s ease-in-out -2s infinite alternate; }
}
@keyframes light-in { 30% { opacity: 1; } }
@keyframes twinkle { to { opacity: 0.3; } }
`;
