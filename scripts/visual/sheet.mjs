// Tiles the current screenshots into contact sheets for a quick visual review.
//   node scripts/visual/sheet.mjs [light|dark] [columns]   → dist/visual/sheets/<theme>-<n>.png
// Each screenshot is scaled to one column's width (box filter) with its card name above it.
import fs from "node:fs";
import path from "node:path";
import { PNG } from "pngjs";

const theme = process.argv[2] ?? "light";
const columns = Number(process.argv[3] ?? 4);
const COLUMN = 420,
  GAP = 12,
  LABEL = 18,
  MAX_HEIGHT = 2600,
  MAX_THUMB = 900;
const dir = "dist/visual/current";
const out = "dist/visual/sheets";
fs.mkdirSync(out, { recursive: true });
const cards = new Set(
  fs
    .readdirSync("design-system/components")
    .filter((d) => fs.existsSync(path.join("design-system/components", d, "preview.html"))),
);
const files = fs
  .readdirSync(dir)
  .filter((f) => f.endsWith(`-${theme}.png`) && cards.has(f.slice(0, -`-${theme}.png`.length)))
  .toSorted();

/** Box-filter downscale of a PNG to `width`, keeping the aspect ratio and cropping at MAX_THUMB. */
function scale(img, width) {
  const ratio = img.width / width;
  const height = Math.min(MAX_THUMB, Math.round(img.height / ratio));
  const res = new PNG({ width, height });
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let r = 0,
        g = 0,
        b = 0,
        n = 0;
      const x0 = Math.floor(x * ratio),
        x1 = Math.min(img.width, Math.ceil((x + 1) * ratio));
      const y0 = Math.floor(y * ratio),
        y1 = Math.min(img.height, Math.ceil((y + 1) * ratio));
      for (let yy = y0; yy < y1; yy++)
        for (let xx = x0; xx < x1; xx++) {
          const i = (yy * img.width + xx) * 4;
          r += img.data[i];
          g += img.data[i + 1];
          b += img.data[i + 2];
          n++;
        }
      const o = (y * width + x) * 4;
      res.data[o] = r / n;
      res.data[o + 1] = g / n;
      res.data[o + 2] = b / n;
      res.data[o + 3] = 255;
    }
  }
  return res;
}

/** Rows of `columns` thumbnails in reading order (left to right, top to bottom), matching the printed name list. */
const thumbs = files.map((f) => ({
  name: f.replace(`-${theme}.png`, ""),
  img: scale(PNG.sync.read(fs.readFileSync(path.join(dir, f))), COLUMN),
}));
const sheets = [];
let current = [],
  top = GAP;
for (let i = 0; i < thumbs.length; i += columns) {
  const row = thumbs.slice(i, i + columns);
  const rowHeight = Math.max(...row.map((t) => t.img.height)) + LABEL + GAP;
  if (top + rowHeight > MAX_HEIGHT && current.length) {
    sheets.push({ items: current, height: top });
    current = [];
    top = GAP;
  }
  row.forEach((t, c) => current.push({ ...t, x: GAP + c * (COLUMN + GAP), y: top }));
  top += rowHeight;
}
if (current.length) sheets.push({ items: current, height: top });

sheets.forEach((sheet, i) => {
  const width = GAP + columns * (COLUMN + GAP);
  const png = new PNG({ width, height: sheet.height + GAP });
  png.data.fill(128);
  for (const t of sheet.items) {
    for (let y = 0; y < LABEL - 4; y++)
      for (let x = 0; x < COLUMN; x++) {
        const o = ((t.y + y) * width + t.x + x) * 4;
        png.data[o] = 30;
        png.data[o + 1] = 30;
        png.data[o + 2] = 30;
        png.data[o + 3] = 255;
      }
    for (let y = 0; y < t.img.height; y++) {
      const src = y * COLUMN * 4,
        dst = ((t.y + LABEL + y) * width + t.x) * 4;
      t.img.data.copy(png.data, dst, src, src + COLUMN * 4);
    }
  }
  const file = path.join(out, `${theme}-${i + 1}.png`);
  fs.writeFileSync(file, PNG.sync.write(png));
  console.log(file + ": " + sheet.items.map((t) => t.name).join(", "));
});
