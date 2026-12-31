/** The house in the evening. A room or a window with `is-lit` has its light on. */
export const houseCss = `
:root {
  --art-dusk: light-dark(#e3def3, #2b2a45);
  --art-sunset: light-dark(#ffe0b0, #5c4526);
  --art-evening: light-dark(#43598f, #0a0e1c);
  --art-red: light-dark(#cf3d30, #f0675a);
  --art-dark: light-dark(#2f3540, #12151a);
  --art-lit: light-dark(#ffc04d, #ffce6b);
}
.stop-dusk { stop-color: var(--art-dusk); }
.stop-sunset { stop-color: var(--art-sunset); }
.stop-light { stop-color: var(--art-lit); }
.of-mia { --who: var(--art-violet); }
.of-theo { --who: var(--art-blue); }
.of-olive { --who: var(--art-amber); }
.of-me { --who: var(--art-teal); }
.of-stranger { --who: light-dark(#7d8799, #6b7488); }
.art .coat { fill: var(--who); }
.art .coat-shade { fill: #0b1f2c; opacity: 0.16; }
.art .band { fill: none; stroke: var(--who); stroke-width: 3; }
.art .cap { fill: var(--art-red); }
.art .scarf { fill: var(--art-teal); }
.art .hat { fill: light-dark(#4e5769, #aab2c2); }
.art .collar { fill: light-dark(#4e5769, #4e5769); }
.art .key-ring { fill: none; stroke: var(--art-ink); stroke-width: 2; stroke-linecap: round; }
.art .portrait-back { fill: color-mix(in srgb, var(--who) 24%, var(--art-panel)); }

.art .dark { fill: var(--art-dark); }
.art .red { fill: var(--art-red); }
.art .plate-text { fill: var(--art-muted); font: 600 11px var(--font-mono, monospace); letter-spacing: 2px; }
.art .star { fill: light-dark(#a893d8, #cfc4ef); }
.art .pole { fill: none; stroke: var(--art-muted); stroke-width: 3; stroke-linecap: round; }
.art .lit-ball { fill: var(--art-lit); stroke: var(--art-panel); stroke-width: 1.5; }
.art .post-halo { fill: url(#art-light); opacity: 0.6; }
.art .hedge { fill: light-dark(#8fc9bd, #2f6d63); }
.art .stone { fill: light-dark(#e3e6ec, #454d5d); }
.art .bicycle { fill: none; stroke: var(--art-red); stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
.art .bicycle circle { stroke: var(--art-dark); }
.art .cat { fill: light-dark(#2f3540, #8a94a6); }
.art .cat-tail { fill: none; stroke: light-dark(#2f3540, #8a94a6); stroke-width: 3; stroke-linecap: round; }
.art .smoke { fill: light-dark(#cfd4dc, #59627a); opacity: 0.5; }

.art .cut { fill: var(--art-teal); }
.art :is(.room-wall, .room-side) { transition: fill 700ms; }
.art .room-wall { fill: light-dark(#fdf6ea, #4a4d5c); }
.art .room-side { fill: light-dark(#f1e6d3, #3f4250); }
.art .room-floor { fill: light-dark(#e4c79f, #7a6048); }
.art .floor-line { fill: none; stroke: light-dark(#cda877, #64503d); stroke-width: 0.8; }
.art .evening { fill: var(--art-evening); opacity: 0.46; transition: opacity 700ms; }
.art .warm-light { fill: url(#art-warm); opacity: 0; transition: opacity 700ms; }
.art .is-lit .evening { opacity: 0; }
.art .is-lit .room-wall { fill: light-dark(#fff3d9, #a07f4d); }
.art .is-lit .room-side { fill: light-dark(#fbe3b8, #86683c); }
.art .is-lit .warm-light { opacity: 1; }
.art .rug { opacity: 0.85; }
.art .rug-violet { fill: light-dark(#cdbbf0, #6b569c); }
.art .rug-blue { fill: light-dark(#a9cdea, #3f6387); }
.art .rug-soft { fill: light-dark(#bfe3dc, #2f5e57); }
.art .rug-line { fill: none; stroke: #fff; stroke-width: 1; opacity: 0.6; }
.art .shelf { fill: var(--art-wood); }
.art .picture { fill: light-dark(#fff, #cfd4dc); stroke: var(--art-wood); stroke-width: 1.6; }
.art .picture-hill { fill: var(--art-teal); }
.art .board { fill: light-dark(#cfa675, #8a6a4b); }
.art .hook-key { fill: none; stroke: light-dark(#5b3d14, #ffe2a8); stroke-width: 1.5; stroke-linecap: round; }
.art .tool { fill: var(--art-muted); }
.art .tool.red { fill: var(--art-red); }
.art .lamp-pole { fill: none; stroke: var(--art-dark); stroke-width: 2; }
.art .dark-foot { fill: var(--art-dark); }
.art .lamp-shade { fill: var(--art-lit); }
.art .cone { fill: light-dark(#5e687e, #4e5769); }
.art .record circle { fill: var(--art-dark); }
.art .record .record-label { fill: var(--art-red); }
.art .disc { fill: var(--art-dark); }
.art .sheet { fill: light-dark(#eef1f5, #b6bfcd); }
.art .sheet-fold { fill: none; stroke: light-dark(#cfd4dc, #8a94a6); stroke-width: 1.2; }

.art .story-line { fill: none; stroke: var(--art-line); stroke-width: 1.2; }
.art .pane { fill: light-dark(#9fb0cc, #232a3a); stroke: var(--art-line); stroke-width: 1; transition: fill 700ms; }
.art .window-halo { fill: var(--art-lit); opacity: 0; filter: blur(7px); transition: opacity 700ms; }
.art .sill { fill: var(--art-panel); stroke: var(--art-line); stroke-width: 0.8; }
.art .window.is-lit .pane { fill: var(--art-lit); }
.art .window.is-lit .window-halo { opacity: 0.6; }
.art .door-frame { fill: var(--art-panel); stroke: var(--art-line); stroke-width: 1; }
.art .doorway { fill: light-dark(#ffd98f, #ffce6b); }
.art .leaf-front { fill: var(--art-teal); }
.art .leaf-pane { fill: var(--art-glass); }
.art :is(.door-leaf, .near-leaf) { transform-box: fill-box; transform-origin: 0 50%; transition: transform 520ms cubic-bezier(0.4, 0, 0.2, 1); }
.art [data-door='open'] .door-leaf, .art[data-door='open'] .door-leaf, [data-door='open'] .near-leaf { transform: scaleX(0.2); }
.art .bell-panel { fill: var(--art-dark); }
.art .bell { fill: light-dark(#aab2c2, #7d8799); transition: fill 200ms; }
.art .bell.is-pressed { fill: var(--art-lit); }
.art .bell-name { fill: light-dark(#e5e7eb, #aab2c2); }
.art .door-light { fill: light-dark(#cfd4dc, #4e5769); transition: fill 200ms; }
.art[data-door='open'] .door-light { fill: light-dark(#12b886, #46d39c); }
.art[data-door='refused'] .door-light { fill: var(--art-red); }

.art .extra-door { opacity: 0; transition: opacity 500ms; }
.art[data-extra-door='shown'] .extra-door { opacity: 1; }
.art .extra-halo { fill: var(--art-amber); opacity: 0.5; filter: blur(5px); }
.art .extra-frame { fill: var(--art-panel); }
.art .extra-leaf { fill: var(--art-amber); }
.art .extra-light { fill: var(--art-lit); opacity: 0.45; }
.art .keyhole { fill: var(--art-dark); }

.art .mailbox-inside { fill: var(--art-dark); }
.art .mailbox-front { fill: light-dark(#eef1f5, #3d4452); stroke: var(--art-line); stroke-width: 1; transition: fill 300ms; }
.art .mailbox-slot { fill: var(--art-dark); }
.art .mailbox-number { fill: var(--art-ink); font: 700 13px var(--font-sans, sans-serif); text-anchor: middle; }
.art .mailbox-letters { fill: #fff; stroke: light-dark(#8a94a6, #8a94a6); stroke-width: 1; }
.art .mailbox-door { transform-box: fill-box; transform-origin: 50% 100%; transition: transform 380ms cubic-bezier(0.3, 1.3, 0.6, 1); }
.art .mailbox.is-open .mailbox-door { transform: scaleY(0.16); }
.art .mailbox.is-open .mailbox-front { fill: var(--who, var(--art-teal)); }
.art .mailbox.is-empty .mailbox-letters { opacity: 0; }
.art .full-sign { opacity: 0; transition: opacity 300ms; }
.art .full-sign.is-shown { opacity: 1; }
.art .full-sign :is(circle, path) { fill: light-dark(#cf3d30, #d24a3e); }
.art .full-sign text { fill: #fff; font: 700 12px var(--font-sans, sans-serif); text-anchor: middle; }

.art .paper { fill: light-dark(#fff, #f6f7f9); stroke: light-dark(#8a94a6, #aab2c2); stroke-width: 1.4; }
.art .fold { fill: none; stroke: light-dark(#aab2c2, #8a94a6); stroke-width: 1.4; stroke-linejoin: round; }
.art .stamp { fill: var(--who, var(--art-teal)); }

.art .door-key .key-edge { fill: color-mix(in srgb, var(--who, var(--art-teal)) 62%, #0b1f2c); }
.art .door-key .key-bow, .art .door-key .key-bit { fill: var(--who, var(--art-teal)); }

.art .tag rect { fill: var(--art-panel); stroke: var(--art-line); stroke-width: 1.4; }
.art .tag text { fill: var(--art-ink); font: 700 15px var(--font-sans, sans-serif); text-anchor: middle; }
.art .tag.bad rect { fill: light-dark(#cf3d30, #b8372b); stroke: var(--art-panel); }
.art .tag.bad text { fill: #fff; }
.art .tag.good rect { fill: var(--art-teal); stroke: var(--art-panel); }
.art .tag.good text { fill: light-dark(#fff, #0b1f1c); }

.art .no-key { opacity: 0.32; --who: var(--art-muted); }
.art .cross { fill: none; stroke: var(--art-red); stroke-width: 5; stroke-linecap: round; }
.art .tag-paper { fill: var(--art-panel); stroke: var(--art-line); stroke-width: 1.4; }
.art .struck { fill: none; stroke: var(--art-violet); stroke-width: 3; stroke-linecap: round; opacity: 0.4; }
.art .tag-word { fill: light-dark(#b06a0c, #e2a74f); font: 700 13px var(--font-sans, sans-serif); }
.art .quill { fill: none; stroke: var(--art-ink); stroke-width: 2.4; stroke-linecap: round; }
.art .other-house { fill: var(--art-panel); stroke: var(--art-muted); stroke-width: 2.4; stroke-linejoin: round; }
.art .other-door { fill: var(--art-muted); }
.art .rusty { --who: light-dark(#a5714c, #b98a5e); }
.art .clock { fill: var(--art-panel); stroke: var(--art-muted); stroke-width: 2.6; }
.art .clock-hands { fill: none; stroke: var(--art-ink); stroke-width: 2.4; stroke-linecap: round; stroke-linejoin: round; }
.art .box-front { fill: var(--art-panel); stroke: var(--art-line); stroke-width: 2; }
.art .box-front.wanted { stroke: var(--art-blue); stroke-dasharray: 4 3; }
.art .box-slot { fill: none; stroke: var(--art-ink); stroke-width: 2.6; stroke-linecap: round; }
.art .box-number { fill: var(--art-ink); font: 700 16px var(--font-sans, sans-serif); text-anchor: middle; }
.art .ghost-door { fill: none; stroke: var(--art-amber); stroke-width: 2.6; stroke-dasharray: 4 4; stroke-linecap: round; }
.art .ghost-knob { fill: var(--art-amber); }
.art .ghost-floor { fill: none; stroke: var(--art-line); stroke-width: 2.4; stroke-linecap: round; }

.art .door-lamp { fill: light-dark(#cfd4dc, #4e5769); transition: fill 200ms; }
.art .lamp-halo { fill: none; }
.art[data-lamp='red'] .door-lamp { fill: var(--art-red); }
.art[data-lamp='red'] .lamp-halo { fill: var(--art-red); opacity: 0.24; }
.art .mailbox-front.mine { fill: color-mix(in srgb, var(--art-violet) 26%, var(--art-panel)); }
.art .box-number.large { font-size: 22px; }
.art .ghost-question { fill: var(--art-amber); font: 700 40px var(--font-sans, sans-serif); text-anchor: middle; }
.art .thought { fill: var(--art-panel); stroke: var(--art-line); stroke-width: 1.4; }
.art path.thought { stroke: none; }
`;
