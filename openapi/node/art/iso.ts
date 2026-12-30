/**
 * Small isometric drawing helpers. `x` runs down to the right, `y` down to the left, `z` up.
 * Everything returns SVG text, so the page and the widget can use the same drawings.
 */
export type Point = readonly [x: number, y: number, z?: number];

const round = (value: number) => Math.round(value * 10) / 10;

export const project = ([x, y, z = 0]: Point): [number, number] => [round(x - y), round((x + y) / 2 - z)];

export const place = (at: Point, ...content: string[]) => `<g transform="translate(${project(at).join(' ')})">${content.join('')}</g>`;

export const shape = (className: string, ...points: Point[]) =>
  `<path class="${className}" d="M${points.map((point) => project(point).join(' ')).join('L')}Z"/>`;

export const rect = (className: string, x: number, y: number, width: number, height: number, radius = 0) =>
  `<rect class="${className}" x="${x}" y="${y}" width="${width}" height="${height}"${radius ? ` rx="${radius}"` : ''}/>`;

/** Draws flat content on a face of a box: its top, its left wall (facing down-left) or its right wall. */
export const onTop = (height: number, ...content: string[]) => `<g transform="matrix(1 .5 -1 .5 0 ${-height})">${content.join('')}</g>`;
export const onLeft = (depth: number, height: number, ...content: string[]) =>
  `<g transform="matrix(1 .5 0 1 ${-depth} ${depth / 2 - height})">${content.join('')}</g>`;
export const onRight = (width: number, depth: number, height: number, ...content: string[]) =>
  `<g transform="matrix(1 -.5 0 1 ${width - depth} ${(width + depth) / 2 - height})">${content.join('')}</g>`;

/** A box in the paper colors, or in one color with its walls shaded. */
export function box(width: number, depth: number, height: number, color?: string): string {
  const faces = [
    onLeft(depth, height, rect(color ?? 'left', 0, 0, width, height), color ? rect('shade-left', 0, 0, width, height) : ''),
    onRight(width, depth, height, rect(color ?? 'right', 0, 0, depth, height), color ? rect('shade-right', 0, 0, depth, height) : ''),
    onTop(height, rect(color ?? 'top', 0, 0, width, depth)),
  ];
  return faces.join('');
}

/** A plate with round corners, such as the ground of a scene. */
export function plate(width: number, depth: number, height: number, radius: number): string {
  const layers = Array.from({ length: height }, (_, z) => onTop(z, rect(z === 0 ? 'edge' : 'side', 0, 0, width, depth, radius)));
  return layers.join('') + onTop(height, rect('top', 0, 0, width, depth, radius));
}

/** The shadow a box throws on the ground in front of it. */
export const cast = (width: number, depth: number, length: number) =>
  shape('cast', [0, depth], [width, depth], [width, depth + length], [0, depth + length]);
