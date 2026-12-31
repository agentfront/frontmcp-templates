import { crc32, deflateSync } from 'node:zlib';

import { DARK, SIZE } from './exposure';
import { TARGETS, type TargetId } from './targets';

const SHADES = 256;
const BLACK_POINT = DARK + 6;
const WHITE_POINT = 212;

/** Turns a stack into a PNG. The camera only sees brightness, and each target has its own colors for it. */
export function develop(target: TargetId, stack: Uint8Array): Buffer {
  const rows = Buffer.alloc((SIZE + 1) * SIZE);
  for (let row = 0; row < SIZE; row++) rows.set(stack.subarray(row * SIZE, (row + 1) * SIZE), row * (SIZE + 1) + 1);

  const header = Buffer.alloc(13);
  header.writeUInt32BE(SIZE, 0);
  header.writeUInt32BE(SIZE, 4);
  header.set([8, 3], 8);
  const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  return Buffer.concat([signature, chunk('IHDR', header), chunk('PLTE', paletteOf(target)), chunk('IDAT', deflateSync(rows)), chunk('IEND', Buffer.alloc(0))]);
}

function chunk(name: string, data: Buffer): Buffer {
  const body = Buffer.concat([Buffer.from(name), data]);
  const [length, checksum] = [Buffer.alloc(4), Buffer.alloc(4)];
  length.writeUInt32BE(data.length);
  checksum.writeUInt32BE(crc32(body));
  return Buffer.concat([length, body, checksum]);
}

/** One color for each brightness, from the dark sky to the brightest star. */
function paletteOf(target: TargetId): Buffer {
  const colors = TARGETS[target].colors.map((color) => [1, 3, 5].map((at) => parseInt(color.slice(at, at + 2), 16)));
  const shades = Array.from({ length: SHADES }, (_, value) => {
    const share = Math.min(1, Math.max(0, (value - BLACK_POINT) / (WHITE_POINT - BLACK_POINT))) ** 0.8;
    const place = share * (colors.length - 1);
    const from = colors[Math.floor(place)]!;
    const to = colors[Math.ceil(place)]!;
    return from.map((part, index) => Math.round(part + (to[index]! - part) * (place % 1)));
  });
  return Buffer.from(shades.flat());
}
