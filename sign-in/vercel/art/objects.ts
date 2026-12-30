import { box, cast, onLeft, place, rect } from './iso';

/** The FrontMCP mark, lying flat. */
const MARK = 'M-73.3 .4l-1-.4l1.4-.4l-1.4 .4l-5.9-2.2l-3.8-2l-.9-1.1l.8-1l50-25.1l4.2-2l3.2-1.5l1.4-.5l7.4-2.2l7.2-1.2c5.9-.8 12.5-.9 18.4-.4l3 .3l3.2 .5l5.6 1.2l7.6 2.5l4.7 2.2l50.1 25l2 1.1l1 1.1l-.8 1.1l-2.3 1.2l-7.5 3l-1.4-.4l1.4 .4l-.7 .3l.8-.3l2.9 1.1l3.5 1.5l3.1 1.5c.4 .3 1 .8 1 1.2c0 .4-.7 1.1-1.1 1.3l-48.3 24.2l-6.7 3.3l-2.3 1l-2.8 1l-5 1.4l-2.2 .5l-3 .6l-6.2 .7l-4.5 .3l-4.1 0l-5-.2l-3.4-.3l-6.1-.9l-4.7-1.1l-6.2-2.1l-2.6-1.2l-2.3-1.1l-52.3-26.2l-1-1.2l.9-1.1l6.5-3.1l3.2-1.1l1.4 .5zM66.6-5.5l-45.5-22.8l-.9-.4l-2.3-1l-6.3-1.9l-4.2-.7l-1.8-.2l-5.5-.2l-6.4 .3l-5.7 .9l-3.4 .9l45.5 22.8c4.4 2.3 9.4 3.6 15.5 4.2c4.1 .4 8.4 .3 12.5-.2l5.3-.9l3.2-.8zM15.5-5.5l-41.1-20.5l-15.9 7.9l20.1 10.2l5.3 2.1c5.9 2 12 2.7 19.2 2.3l6.8-.7l5.6-1.3zM-51.1-3.4l4-.1l1.2-.1l5.3-.8l4.9-1.1l-14.6-7.3l-.8-.5l-.8 .4l-14.7 7.4l4.9 1.1l5.3 .8l1.3 .1l4 .1zM-66.5 5.6l33.1 16.6l12.8 6.4c5.3 2.6 12 4.1 19.5 4.2l5.2-.2l7.7-1l3.6-.9l-33.1-16.6l-12.8-6.4c-5.2-2.6-11.9-4.1-19.5-4.2l-5.2 .1l-7.7 1.1l-3.6 .9zM-15.3 5.6l40.9 20.6l16-8.1l-19.5-9.7l-3.4-1.6c-4.1-1.7-8.5-2.7-13.8-3.1l-3.6-.2l-3.6 .1c-3.3 .1-6.3 .5-9.4 1.1l-3.6 .9zM35.8 5.6l15.3 7.8l15.4-7.8l-3.2-.8l-7.2-1.1l-5-.2l-4.9 .2l-7.2 1.1l-3.2 .8z';

export const tree = (size = 1) =>
  `<g transform="scale(${size})"><ellipse class="cast" cx="-8" cy="4" rx="18" ry="8"/><path class="trunk" d="M0 2V-16"/><path class="leaf" d="M-16 -22C-22 -34 -12 -42 -9 -44C-7 -56 9 -56 10 -45C20 -41 21 -29 15 -22C10 -15 -11 -15 -16 -22Z"/><path class="leaf-shade" d="M-16 -22C-19 -27 -19 -32 -17 -36C-12 -27 4 -25 18 -33C19 -29 18 -25 15 -22C10 -15 -11 -15 -16 -22Z"/></g>`;

/** The mark with its edge and its glow, around its middle. */
export const frontMark = (size = 1) =>
  `<g transform="scale(${size})"><ellipse class="glow" rx="104" ry="52"/><g class="mark" transform="translate(0 -6)"><path class="teal" transform="translate(0 5)" d="${MARK}"/><path class="shade-left" transform="translate(0 5)" d="${MARK}"/><path class="mark-top" d="${MARK}"/></g></g>`;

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
