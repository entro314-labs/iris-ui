// Renders the Iris UI mark (src/app/icon.svg) into the raster icons Next.js picks up by file name:
//   src/app/apple-icon.png  180 x 180, square corners (iOS rounds the home-screen icon itself)
//   src/app/favicon.ico     16, 32 and 48 px PNG frames, for browsers that ask for /favicon.ico
// Run after changing icon.svg: node scripts/icons/render.mjs
import fs from "node:fs";
import { chromium } from "playwright";

const svg = fs.readFileSync("src/app/icon.svg", "utf8");
const square = svg.replace(/<rect width="64" height="64" rx="[\d.]+"/, '<rect width="64" height="64"');
if (square === svg) throw new Error("icon.svg: expected a 64 x 64 rounded <rect> as the tile");

const browser = await chromium.launch();
const page = await browser.newPage({ deviceScaleFactor: 1 });
/** One PNG of the mark at `size` px, on a transparent ground. */
async function png(source, size) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(
    `<style>html,body{margin:0;background:transparent}svg{display:block;width:${size}px;height:${size}px}</style>${source}`,
  );
  return page.screenshot({ omitBackground: true, clip: { x: 0, y: 0, width: size, height: size } });
}

fs.writeFileSync("src/app/apple-icon.png", await png(square, 180));

// An ICO is a 6-byte header, a 16-byte entry per frame, then the frames; PNG frames are valid since Windows Vista.
const frames = [];
for (const size of [16, 32, 48]) frames.push({ size, data: await png(svg, size) });
const header = Buffer.alloc(6 + 16 * frames.length);
header.writeUInt16LE(0, 0);
header.writeUInt16LE(1, 2);
header.writeUInt16LE(frames.length, 4);
let offset = header.length;
frames.forEach(({ size, data }, i) => {
  const at = 6 + 16 * i;
  header.writeUInt8(size, at);
  header.writeUInt8(size, at + 1);
  header.writeUInt8(0, at + 2);
  header.writeUInt8(0, at + 3);
  header.writeUInt16LE(1, at + 4);
  header.writeUInt16LE(32, at + 6);
  header.writeUInt32LE(data.length, at + 8);
  header.writeUInt32LE(offset, at + 12);
  offset += data.length;
});
fs.writeFileSync("src/app/favicon.ico", Buffer.concat([header, ...frames.map((frame) => frame.data)]));

await browser.close();
console.log("icons: src/app/apple-icon.png (180), src/app/favicon.ico (16, 32, 48)");
