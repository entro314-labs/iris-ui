// Puts a band of a baseline screenshot above the same band of the current one, to look at a difference closely.
//   node scripts/visual/crop.mjs <Card>-<theme> [top] [bottom]   → dist/visual/crop-<Card>-<theme>.png
// Without top/bottom it starts 40px above the first differing row and spans 320px.
import fs from "node:fs";
import { PNG } from "pngjs";

const [name, topArg, bottomArg] = process.argv.slice(2);
if (!name) {
  console.error("usage: crop.mjs <Card>-<theme> [top] [bottom]");
  process.exit(2);
}
const a = PNG.sync.read(fs.readFileSync(`dist/visual/baseline/${name}.png`));
const b = PNG.sync.read(fs.readFileSync(`dist/visual/current/${name}.png`));
let firstDiff = 0;
outer: for (let y = 0; y < Math.min(a.height, b.height); y++) {
  for (let x = 0; x < Math.min(a.width, b.width); x++) {
    const i = (y * a.width + x) * 4,
      j = (y * b.width + x) * 4;
    if (
      Math.abs(a.data[i] - b.data[j]) +
        Math.abs(a.data[i + 1] - b.data[j + 1]) +
        Math.abs(a.data[i + 2] - b.data[j + 2]) >
      60
    ) {
      firstDiff = y;
      break outer;
    }
  }
}
const top = topArg ? Number(topArg) : Math.max(0, firstDiff - 40);
const bottom = bottomArg ? Number(bottomArg) : top + 320;
const width = Math.max(a.width, b.width),
  band = bottom - top,
  gap = 8;
const out = new PNG({ width, height: band * 2 + gap });
out.data.fill(255);
for (const [img, offset] of [
  [a, 0],
  [b, band + gap],
]) {
  for (let y = 0; y < band; y++) {
    if (top + y >= img.height) break;
    for (let x = 0; x < img.width; x++) {
      const s = ((top + y) * img.width + x) * 4,
        d = ((offset + y) * width + x) * 4;
      out.data[d] = img.data[s];
      out.data[d + 1] = img.data[s + 1];
      out.data[d + 2] = img.data[s + 2];
      out.data[d + 3] = 255;
    }
  }
}
const file = `dist/visual/crop-${name}.png`;
fs.writeFileSync(file, PNG.sync.write(out));
console.log(`${file}: rows ${top}–${bottom} (first difference at ${firstDiff}); baseline on top, current below`);
