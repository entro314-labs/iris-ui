import fs from "node:fs";
import path from "node:path";
const reg = JSON.parse(fs.readFileSync("../src/arc-library/registry.json", "utf8"));
const CHARTS = new Set(["bar-chart","activity-heatmap","line-chart","donut-chart","streamgraph","brush-chart","ridgeline","treemap","waffle-chart","slope-chart","sparkline","gauge"]);
const GROUP = { actions: "Actions", inputs: "Inputs", data: "Data display", disclosure: "Overlays & disclosure", feedback: "Feedback", text: "Text & motion", special: "Text & motion", blocks: "Blocks" };
const RENAME = { Button: "ArcButton", Switch: "ArcSwitch", SegmentedControl: "ArcSegmentedControl", CodeBlock: "ArcCodeBlock", ChatComposer: "ArcChatComposer" };
const HIDE = new Set(["ArcMark", "PAD", "PHONE"]);
const exportsOf = (file) => {
  const s = fs.readFileSync(file, "utf8");
  return [...s.matchAll(/^export (?:default )?(?:async )?(?:function|const|class) ([A-Z][A-Za-z0-9]*)/gm)].map((m) => m[1]);
};
const helpersOf = (file) => {
  const s = fs.readFileSync(file, "utf8");
  return [...s.matchAll(/^export (?:async )?(?:function|const) ([a-z][A-Za-z0-9]*)/gm)].map((m) => m[1]);
};
const helperSeen = new Set();
const lines = [], cards = [], seen = new Map();
const add = (name, file, imp) => {
  if (seen.has(name)) throw new Error(`dup ${name} ${file} vs ${seen.get(name)}`);
  seen.set(name, file); lines.push(imp);
};
// arc components + blocks
const items = reg.items.filter((i) => i.meta && i.meta.kind);
const doneDirs = new Set();
for (const it of items) {
  const main = it.files.find((f) => f.path.endsWith(".tsx") && path.basename(path.dirname(f.path)) === path.basename(f.path, ".tsx"));
  const ownTsx = it.files.filter((f) => f.path.endsWith(".tsx") && f.path.startsWith("registry/"));
  const dir = path.dirname((main || ownTsx[0]).path);
  if (doneDirs.has(dir)) continue; // theme-switch variants share a dir
  doneDirs.add(dir);
  const tsxs = ownTsx.filter((f) => path.dirname(f.path) === dir).map((f) => f.path);
  const slug = path.basename(dir);
  const isBlockDir = dir.includes("/blocks/");
  const cat = it.categories[0];
  let group = CHARTS.has(slug) ? "Charts" : GROUP[cat] || "Other";
  const BLOCKCOMP = { "command-palette": "Overlays & disclosure", "notification-center": "Feedback", "file-upload": "Inputs", "otp-input": "Inputs" };
  if (isBlockDir) group = "Blocks"; else if (BLOCKCOMP[slug]) group = BLOCKCOMP[slug];
  for (const f of tsxs) {
    const names = exportsOf(path.join("..", "src/arc-library", f)).filter((n) => !HIDE.has(n));
    const helpers = helpersOf(path.join("..", "src/arc-library", f)).filter((n) => !helperSeen.has(n));
    helpers.forEach((n) => helperSeen.add(n));
    if (helpers.length) lines.push(`export { ${helpers.join(", ")} } from "./${f.replace(/\.tsx$/, "")}";`);
    if (!names.length) continue;
    const defs = new Set([...fs.readFileSync(path.join("..", "src/arc-library", f), "utf8").matchAll(/^export default (?:async )?function ([A-Z][A-Za-z0-9]*)/gm)].map((m) => m[1]));
    const spec = names.map((n) => (defs.has(n) ? `default as ${RENAME[n] || n}` : RENAME[n] ? `${n} as ${RENAME[n]}` : n)).join(", ");
    const rel = "./" + f.replace(/^registry\//, "registry/").replace(/\.tsx$/, "");
    names.forEach((n) => seen.set(RENAME[n] || n, f));
    lines.push(`export { ${spec} } from "${rel}";`);
  }
  const primary = exportsOf(path.join("..", "src/arc-library", main ? main.path : tsxs[0])).filter((n) => !HIDE.has(n));
  const blockVariant = isBlockDir ? primary.find((n) => n.endsWith("Block")) : null;
  let cardName = blockVariant ? blockVariant.replace(/Block$/, "") : primary.find((n) => n.replace(/-/g, "").toLowerCase() === slug.replace(/-/g, "")) || primary[primary.length - 1];
  cardName = RENAME[cardName] || cardName;
  cards.push({ name: cardName, slug, origin: "arc-library", group, dir: "registry/" + dir.replace(/^registry\//, ""), title: it.title, description: it.description, exports: primary.map((n) => RENAME[n] || n), demo: blockVariant || null });
}
// hero variants as their own cards
for (const [n, f] of [["HeroCadence","hero-cadence"],["HeroLumen","hero-lumen"],["HeroMesh","hero-mesh"],["HeroRelay","hero-relay"]]) cards.push({ name: n, slug: f, origin: "arc-library", group: "Blocks", dir: "registry/blocks/hero-section", title: n.replace("Hero", "Hero · "), description: "Hero section variant.", exports: [n] });
// beautiful-ui
const BU = "../src/beautiful-ui/";
const META = fs.readFileSync(BU + "lib/meta.ts", "utf8");
const metaFor = (file) => { const m = new RegExp(`id: "([^"]+)",\\s*title: "([^"]+)",\\s*caption: "([^"]+)",\\s*file: "${file}"`).exec(META); return m ? { title: m[2], description: m[3] } : null; };
const ATOM_GROUP = { Button: "Actions", Chip: "Data display", EntityChip: "Data display", ProgressRing: "Feedback", SegmentedControl: "Inputs", Shimmer: "Text & motion", StatusPill: "Feedback", StreamText: "Text & motion", Switch: "Inputs", TextRow: "Feedback", ValuePill: "Data display" };
for (const f of fs.readdirSync(BU + "components/atoms")) {
  const names = exportsOf(BU + "components/atoms/" + f);
  lines.push(`export { ${names.join(", ")} } from "./components/atoms/${f.replace(".tsx", "")}";`);
  names.forEach((n) => seen.set(n, f));
  const n = f.replace(".tsx", "");
  cards.push({ name: n, slug: n, origin: "beautiful-ui", group: ATOM_GROUP[n] || "Data display", dir: "components/atoms", file: f, exports: names });
}
lines.push(`export { buttonVariants } from "./components/atoms/Button";`);
for (const f of fs.readdirSync(BU + "components/primitives")) {
  const n = f.replace(".tsx", "");
  lines.push(`export { default as ${n} } from "./components/primitives/${n}";`);
  const m = metaFor(f);
  cards.push({ name: n, slug: n, origin: "beautiful-ui", group: "AI interface", dir: "components/primitives", file: f, title: m?.title, description: m?.description, exports: [n] });
}
const names = [...seen.keys()];
const dupes = names.filter((n, i) => names.indexOf(n) !== i);
fs.writeFileSync("src/index.tsx", lines.join("\n") + "\n");
fs.writeFileSync("cards.json", JSON.stringify(cards, null, 1));
console.log("exports:", lines.length, "cards:", cards.length, "dupes:", dupes);
const byG = {}; for (const c of cards) (byG[c.group] ||= []).push(c.name); for (const [g, v] of Object.entries(byG)) console.log(g, v.length, v.join(" "));
