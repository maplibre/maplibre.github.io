// Writes public/favicon.ico from the app icon's 16 and 32 px PNGs (public/icons/app), unchanged:
// an ICO file may hold PNG images as they are. Run it again if those PNGs change:
//   node scripts/make-favicon.mjs
import { readFileSync, writeFileSync } from 'node:fs';

const sizes = [16, 32];
const pngs = sizes.map((s) => readFileSync(new URL(`../public/icons/app/ml-app-icon-${s}.png`, import.meta.url)));
for (const [i, png] of pngs.entries()) {
  // A PNG's IHDR chunk gives its width and height at bytes 16 and 20
  if (png.readUInt32BE(16) !== sizes[i] || png.readUInt32BE(20) !== sizes[i])
    throw new Error(`ml-app-icon-${sizes[i]}.png is not ${sizes[i]} px`);
}

const header = Buffer.alloc(6);
header.writeUInt16LE(0, 0); // reserved
header.writeUInt16LE(1, 2); // 1 = icon
header.writeUInt16LE(pngs.length, 4);
let offset = 6 + 16 * pngs.length;
const entries = pngs.map((png, i) => {
  const e = Buffer.alloc(16);
  e[0] = sizes[i]; // width
  e[1] = sizes[i]; // height
  e[2] = 0; // no palette
  e[3] = 0; // reserved
  e.writeUInt16LE(1, 4); // colour planes
  e.writeUInt16LE(32, 6); // bits per pixel (RGBA)
  e.writeUInt32LE(png.length, 8);
  e.writeUInt32LE(offset, 12);
  offset += png.length;
  return e;
});
writeFileSync(new URL('../public/favicon.ico', import.meta.url), Buffer.concat([header, ...entries, ...pngs]));
