import { box, cast, onLeft, onRight, onTop, place, rect, shape } from './iso';

/** The FrontMCP mark, lying flat. */
const MARK = 'M-73.3 .4l-1-.4l1.4-.4l-1.4 .4l-5.9-2.2l-3.8-2l-.9-1.1l.8-1l50-25.1l4.2-2l3.2-1.5l1.4-.5l7.4-2.2l7.2-1.2c5.9-.8 12.5-.9 18.4-.4l3 .3l3.2 .5l5.6 1.2l7.6 2.5l4.7 2.2l50.1 25l2 1.1l1 1.1l-.8 1.1l-2.3 1.2l-7.5 3l-1.4-.4l1.4 .4l-.7 .3l.8-.3l2.9 1.1l3.5 1.5l3.1 1.5c.4 .3 1 .8 1 1.2c0 .4-.7 1.1-1.1 1.3l-48.3 24.2l-6.7 3.3l-2.3 1l-2.8 1l-5 1.4l-2.2 .5l-3 .6l-6.2 .7l-4.5 .3l-4.1 0l-5-.2l-3.4-.3l-6.1-.9l-4.7-1.1l-6.2-2.1l-2.6-1.2l-2.3-1.1l-52.3-26.2l-1-1.2l.9-1.1l6.5-3.1l3.2-1.1l1.4 .5zM66.6-5.5l-45.5-22.8l-.9-.4l-2.3-1l-6.3-1.9l-4.2-.7l-1.8-.2l-5.5-.2l-6.4 .3l-5.7 .9l-3.4 .9l45.5 22.8c4.4 2.3 9.4 3.6 15.5 4.2c4.1 .4 8.4 .3 12.5-.2l5.3-.9l3.2-.8zM15.5-5.5l-41.1-20.5l-15.9 7.9l20.1 10.2l5.3 2.1c5.9 2 12 2.7 19.2 2.3l6.8-.7l5.6-1.3zM-51.1-3.4l4-.1l1.2-.1l5.3-.8l4.9-1.1l-14.6-7.3l-.8-.5l-.8 .4l-14.7 7.4l4.9 1.1l5.3 .8l1.3 .1l4 .1zM-66.5 5.6l33.1 16.6l12.8 6.4c5.3 2.6 12 4.1 19.5 4.2l5.2-.2l7.7-1l3.6-.9l-33.1-16.6l-12.8-6.4c-5.2-2.6-11.9-4.1-19.5-4.2l-5.2 .1l-7.7 1.1l-3.6 .9zM-15.3 5.6l40.9 20.6l16-8.1l-19.5-9.7l-3.4-1.6c-4.1-1.7-8.5-2.7-13.8-3.1l-3.6-.2l-3.6 .1c-3.3 .1-6.3 .5-9.4 1.1l-3.6 .9zM35.8 5.6l15.3 7.8l15.4-7.8l-3.2-.8l-7.2-1.1l-5-.2l-4.9 .2l-7.2 1.1l-3.2 .8z';

export const parcel = () =>
  box(18, 18, 15, 'amber') + onTop(15, rect('tape', 7, 0, 4, 18)) + onLeft(18, 15, rect('tape', 7, 0, 4, 6)) + onRight(18, 18, 15, rect('label', 4, 5, 8, 6, 1));

export function shop(): string {
  const stripes = Array.from({ length: 8 }, (_, index) => {
    const [from, to] = [index * 11, index * 11 + 11];
    const color = index % 2 ? 'top' : 'blue';
    return (
      shape(color, [from, 70, 62], [to, 70, 62], [to, 86, 52], [from, 86, 52]) +
      shape(index % 2 ? 'left' : 'blue', [from, 86, 52], [to, 86, 52], [to, 86, 46], [from, 86, 46]) +
      (index % 2 ? '' : shape('shade-right', [from, 86, 52], [to, 86, 52], [to, 86, 46], [from, 86, 46]))
    );
  });
  return [
    cast(88, 70, 26),
    box(88, 70, 72),
    onLeft(70, 72, rect('glass warm', 9, 38, 42, 24, 2), '<path class="frame" d="M30 38v24"/>', rect('door teal', 60, 36, 18, 36, 2), '<circle class="knob" cx="64" cy="55" r="1.6"/>'),
    onRight(88, 70, 72, rect('glass', 12, 22, 18, 20, 2), rect('glass', 40, 22, 18, 20, 2)),
    place([10, 12, 72], box(16, 16, 8)),
    ...stripes,
  ].join('');
}

export function warehouse(): string {
  const slats = [0, 1, 2, 3, 4].map((row) => `<path class="slat" d="M14 ${34 + row * 8}h42"/>`).join('');
  return [
    cast(104, 84, 22),
    box(104, 84, 74),
    onLeft(84, 74, rect('violet', 0, 8, 104, 7), rect('shade-left', 0, 8, 104, 7), rect('shutter', 14, 26, 42, 48, 2), slats, rect('glass', 68, 30, 24, 14, 2)),
    onRight(104, 84, 74, rect('violet', 0, 8, 84, 7), rect('shade-right', 0, 8, 84, 7), rect('glass', 14, 30, 16, 14, 2), rect('glass', 36, 30, 16, 14, 2), rect('glass', 58, 30, 16, 14, 2)),
    place([20, 20, 74], box(24, 24, 9)),
    place([58, 26, 74], box(16, 16, 6)),
  ].join('');
}

export function house(): string {
  const [width, depth, wall, rise] = [80, 70, 44, 34];
  return [
    cast(width, depth, 22),
    onLeft(depth, wall, rect('left', 0, 0, width, wall)),
    shape('right', [width, 0], [width, depth], [width, depth, wall], [width, depth / 2, wall + rise], [width, 0, wall]),
    onLeft(depth, wall, rect('door teal', 14, 12, 18, 32, 2), '<circle class="knob" cx="28" cy="29" r="1.6"/>', rect('glass warm', 44, 14, 24, 16, 2), '<path class="frame" d="M56 14v16M44 22h24"/>'),
    onRight(width, depth, wall, rect('glass warm', 26, 6, 18, 18, 2), '<path class="frame" d="M35 6v18M26 15h18"/>'),
    place([18, 14, wall + 10], box(12, 12, 30)),
    shape('teal', [-6, depth + 7, wall - 7], [width + 6, depth + 7, wall - 7], [width + 6, depth / 2, wall + rise], [-6, depth / 2, wall + rise]),
    ...[0.25, 0.5, 0.75].map((share) => {
      const [y, z] = [depth + 7 - (depth / 2 + 7) * share, wall - 7 + (rise + 7) * share];
      return shape('tile', [-6, y, z], [width + 6, y, z]);
    }),
    shape('ridge', [width + 6, -7, wall - 7], [width + 6, depth / 2, wall + rise], [width + 6, depth + 7, wall - 7], [width + 6, depth + 7, wall - 11], [width + 6, depth / 2, wall + rise - 5], [width + 6, -7, wall - 11]),
  ].join('');
}

export function truck(): string {
  const wheel = (x: number) => `<g transform="matrix(1 .5 0 1 ${x - 34} ${(x + 34) / 2 - 8})"><circle class="tire" r="8.5"/><circle class="hub" r="3.4"/></g>`;
  return [
    cast(84, 34, 12),
    place([0, 0, 7], box(84, 34, 6)),
    place([0, 0, 13], box(56, 3, 10), place([0, 3], box(3, 28, 10))),
    '<g class="load"></g>',
    place([0, 31, 13], box(56, 3, 7)),
    place([58, 0, 13], box(26, 34, 28, 'teal'), onLeft(34, 28, rect('glass', 5, 5, 14, 11, 2)), onRight(26, 34, 28, rect('glass', 4, 4, 26, 12, 2), rect('lamp', 3, 20, 6, 4, 1), rect('lamp', 25, 20, 6, 4, 1))),
    wheel(16),
    wheel(68),
  ].join('');
}

export const tree = (size = 1) =>
  `<g transform="scale(${size})"><ellipse class="cast" cx="-8" cy="4" rx="18" ry="8"/><path class="trunk" d="M0 2V-16"/><path class="leaf" d="M-16 -22C-22 -34 -12 -42 -9 -44C-7 -56 9 -56 10 -45C20 -41 21 -29 15 -22C10 -15 -11 -15 -16 -22Z"/><path class="leaf-shade" d="M-16 -22C-19 -27 -19 -32 -17 -36C-12 -27 4 -25 18 -33C19 -29 18 -25 15 -22C10 -15 -11 -15 -16 -22Z"/></g>`;

export const person = () =>
  '<ellipse class="cast" cx="-6" cy="3" rx="22" ry="8"/><rect class="body" x="-13" y="-62" width="26" height="60" rx="13"/><circle class="head" cy="-76" r="12"/><g transform="translate(9 -40)"><rect class="phone" x="0" y="-9" width="11" height="18" rx="2.5"/></g>';

export const pin = () =>
  '<path class="pin" d="M0 0C-4 -12 -17 -19 -17 -33a17 17 0 0 1 34 0C17 -19 4 -12 0 0Z"/><circle class="pin-eye" cy="-33" r="6.5"/>';

/** The MCP server: a block with the FrontMCP mark on it, and one small block for each tool. */
export function server(): string {
  const rack = (z: number) =>
    place([0, 0, z], box(120, 120, 30), onLeft(120, 30, rect('slot', 14, 11, 52, 8, 2), '<circle class="led" cx="82" cy="15" r="2.6"/><circle class="led blue" cx="93" cy="15" r="2.6"/><circle class="led violet" cx="104" cy="15" r="2.6"/>'));
  return [
    cast(120, 120, 24),
    rack(0),
    place([0, 0, 30], box(120, 120, 5, 'teal seam')),
    place([0, 0, 35], box(120, 120, 26)),
    `<g transform="translate(0 ${60 - 61})"><ellipse class="glow" rx="104" ry="52"/><g class="mark"><path class="teal" transform="translate(0 5)" d="${MARK}"/><path class="shade-left" transform="translate(0 5)" d="${MARK}"/><path class="mark-top" d="${MARK}"/></g></g>`,
  ].join('');
}

/** What the shop sells, drawn small. */
export const products = {
  lamp: () =>
    '<ellipse class="light" cx="6" cy="6" rx="34" ry="15"/><ellipse class="wood" cx="-8" cy="10" rx="15" ry="7.5"/><path class="arm" d="M-8 8L-14 -18L4 -36"/><path class="shade" d="M-4 -46L16 -40L24 -18L-14 -24Z"/><path class="shade-rim" d="M-14 -24Q4 -14 24 -18Q8 -26 -14 -24Z"/>',
  armchair: () =>
    [
      place([-26, -24], box(10, 48, 44, 'blue')),
      place([-16, -24], box(38, 9, 24, 'blue')),
      place([-16, -15], box(38, 30, 14, 'blue')),
      place([-16, 15], box(38, 9, 24, 'blue')),
    ].join(''),
  table: () =>
    [place([-20, 16], box(4, 4, 26, 'wood')), place([16, -20], box(4, 4, 26, 'wood')), place([16, 16], box(4, 4, 26, 'wood')), place([-24, -24, 26], box(48, 48, 6, 'wood'))].join(''),
  throw: () =>
    [place([-26, -20], box(52, 40, 9, 'violet')), place([-25, -19, 9], box(50, 38, 9, 'soft')), place([-24, -18, 18], box(48, 36, 9, 'violet'))].join(''),
  planter: () =>
    `${place([-15, -15], box(30, 30, 22, 'clay'))}<g transform="translate(0 -4) scale(.95)"><path class="leaf" d="M0 -14C-22 -20 -26 -38 -22 -46C-8 -42 0 -30 0 -14C0 -34 10 -46 24 -48C26 -34 16 -18 0 -14Z"/><path class="leaf" d="M0 -14C-8 -34 -4 -52 2 -60C10 -48 8 -28 0 -14Z"/></g>`,
};
