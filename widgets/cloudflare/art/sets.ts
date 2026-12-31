import type { ShowId } from '@/theater/shows';

/** The opening of the stage. A set is a few painted boards behind it, and `y` says how far back each one stands. */
export const OPENING = { width: 260, height: 96 };

export interface Board {
  y: number;
  draw: string;
}

const wave = (top: number, length: number, height: number) => {
  const swell = Array.from({ length: Math.ceil(340 / length) }, () => `q${length / 4} ${-height} ${length / 2} 0t${length / 2} 0`).join('');
  return `M-40 ${top}${swell}V110H-40Z`;
};

const tree = (x: number, foot: number, size: number, className: string) =>
  `<g transform="translate(${x} ${foot}) scale(${size})"><path class="set-trunk" d="M-3 0l1 -26h4l1 26z"/><path class="${className}" d="M-22 -20C-32 -30 -24 -44 -15 -44C-17 -60 10 -64 13 -48C27 -48 31 -30 21 -21C12 -13 -14 -13 -22 -20Z"/></g>`;

const tower = (x: number, width: number, top: number) => {
  const teeth = Array.from({ length: 3 }, (_, index) => `M${x + (index * width) / 2.6} ${top}v-6h${width / 5}v6z`).join('');
  return `<path class="castle" d="M${x} 100V${top}h${width}V100Z${teeth}"/><rect class="castle-window" x="${x + width / 2 - 3}" y="${top + 11}" width="6" height="11" rx="3"/>`;
};

const flag = (x: number, top: number) => `<path class="set-pole" d="M${x} ${top}v-17"/><path class="set-flag" d="M${x} ${top - 17}l15 4l-15 5z"/>`;

export const SETS: Record<ShowId, Board[]> = {
  tempest: [
    { y: 50, draw: '<rect class="sky storm" x="-40" y="-20" width="340" height="130"/><path class="cloud" d="M28 22c-12 0 -14 -14 -2 -16c2 -11 20 -12 23 -2c12 -4 21 10 9 18zM168 16c-10 0 -12 -12 -1 -13c3 -11 21 -9 23 0c14 -4 20 13 6 13z"/><path class="bolt" d="M190 18l-11 19h9l-7 17l19 -23h-10l8 -13z"/>' },
    { y: 60, draw: `<path class="wave-far" d="${wave(66, 40, 9)}"/>` },
    {
      y: 67,
      draw: '<g class="ship"><path class="set-pole" d="M126 72V6M97 72V24M160 72V25"/><path class="sail" d="M108 18q18 -5 36 0q-5 9 0 17q-18 5 -36 0q-5 -8 0 -17zM105 39q21 -5 42 0q-5 9 0 17q-21 5 -42 0q-5 -8 0 -17zM84 32q13 -4 24 0q-4 8 0 18q-13 4 -26 0q-3 -9 2 -18zM150 33q10 -3 20 0q-3 8 1 17q-11 4 -22 0q-3 -8 1 -17z"/><path class="set-flag" d="M126 6l15 4l-15 4z"/><path class="hull" d="M74 62h106q-3 22 -20 26h-64q-16 -5 -22 -26z"/><path class="hull-line" d="M78 70h99"/><circle class="porthole" cx="106" cy="78" r="2.600"/><circle class="porthole" cx="126" cy="78" r="2.600"/><circle class="porthole" cx="146" cy="78" r="2.600"/></g>',
    },
    { y: 76, draw: `<path class="wave-near" d="${wave(83, 52, 11)}"/>` },
  ],
  dream: [
    { y: 50, draw: `<rect class="sky night" x="-40" y="-20" width="340" height="130"/><circle class="moon" cx="180" cy="30" r="19"/><circle class="moon-spot" cx="174" cy="25" r="4"/><circle class="moon-spot" cx="186" cy="35" r="3"/>${[[40, 16], [78, 30], [112, 12], [226, 20], [140, 34], [246, 44]].map(([x, y]) => `<circle class="set-star" cx="${x}" cy="${y}" r="1.500"/>`).join('')}` },
    { y: 60, draw: [tree(24, 92, 1.2, 'leaf-far'), tree(84, 88, 1, 'leaf-far'), tree(150, 90, 1.15, 'leaf-far'), tree(226, 92, 1.3, 'leaf-far')].join('') },
    {
      y: 67,
      draw: '<g class="donkey"><path class="donkey-skin" d="M118 96c-3 -20 1 -30 8 -34l-6 -24q0 -6 5 -4l9 24h6l8 -24q5 -2 5 4l-5 24c7 5 10 16 7 34z"/><ellipse class="donkey-nose" cx="137" cy="86" rx="12" ry="9"/><circle class="donkey-eye" cx="129" cy="70" r="2"/><circle class="donkey-eye" cx="145" cy="70" r="2"/><circle class="donkey-eye" cx="133" cy="86" r="1.300"/><circle class="donkey-eye" cx="141" cy="86" r="1.300"/><path class="wreath" d="M122 60q15 -9 30 0"/></g>',
    },
    { y: 76, draw: `${tree(20, 100, 1.35, 'leaf-near')}${tree(242, 100, 1.45, 'leaf-near')}<path class="fairy-string" d="M8 12Q70 40 128 16T252 14"/>${[[30, 21], [56, 27], [84, 27], [110, 21], [146, 11], [172, 8], [200, 9], [228, 13]].map(([x, y]) => `<circle class="fairy" cx="${x}" cy="${y}" r="2.600"/>`).join('')}` },
  ],
  hamlet: [
    { y: 50, draw: '<rect class="sky dusk" x="-40" y="-20" width="340" height="130"/><circle class="moon" cx="62" cy="24" r="12"/><path class="cloud" d="M150 24c-12 0 -13 -13 -1 -14c3 -11 20 -10 22 0c13 -4 19 14 5 14z"/>' },
    { y: 60, draw: `<path class="castle" d="M20 100V54h220v46z"/>${tower(30, 34, 30)}${tower(112, 46, 14)}${tower(200, 34, 34)}${flag(47, 25)}${flag(135, 9)}${flag(217, 29)}<path class="castle-gate" d="M122 100v-20a13 13 0 0 1 26 0v20z"/>` },
    { y: 67, draw: '<g class="ghost"><path d="M176 92c-3 -8 -2 -42 14 -42s17 34 14 42q-4 -7 -7 0q-4 -7 -7 0q-4 -7 -7 0q-4 -7 -7 0z"/><circle cx="185" cy="65" r="2.200"/><circle cx="195" cy="65" r="2.200"/></g>' },
    { y: 76, draw: '<path class="set-stool" d="M66 100v-16h30v16h-6v-10h-18v10z"/><path class="skull" d="M71 73a10 10 0 1 1 20 0c0 4 -2 5 -3 7v4h-14v-4c-1 -2 -3 -3 -3 -7z"/><circle class="socket" cx="77" cy="74" r="2.300"/><circle class="socket" cx="85" cy="74" r="2.300"/>' },
  ],
};
