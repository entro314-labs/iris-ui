// Generates src/index.tsx (the window.Arcade barrel) and dist/bundle/cards.json (one card per design-system component)
// from registry.json. Run from the repository root.
import fs from "node:fs";
import path from "node:path";
const reg = JSON.parse(fs.readFileSync("registry.json", "utf8"));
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
const defaultsOf = (file) => new Set([...fs.readFileSync(file, "utf8").matchAll(/^export default (?:async )?function ([A-Z][A-Za-z0-9]*)/gm)].map((m) => m[1]));
const modulePath = (file) => "./" + file.replace(/^src\//, "").replace(/\.tsx$/, "");
const helperSeen = new Set();
const lines = [], cards = [], seen = new Map();
// arc-library components + blocks: every .tsx in the item's own folder
const doneDirs = new Set();
for (const it of reg.items.filter((i) => i.meta.origin === "arc-library" && i.meta.export)) {
  const ownTsx = it.files.filter((f) => f.path.endsWith(".tsx") && f.path.startsWith("src/registry/"));
  const main = ownTsx.find((f) => path.basename(path.dirname(f.path)) === path.basename(f.path, ".tsx"));
  const dir = path.dirname((main || ownTsx[0]).path);
  if (doneDirs.has(dir)) continue;
  doneDirs.add(dir);
  const tsxs = ownTsx.filter((f) => path.dirname(f.path) === dir).map((f) => f.path);
  const slug = path.basename(dir);
  for (const f of tsxs) {
    const names = exportsOf(f).filter((n) => !HIDE.has(n));
    const helpers = helpersOf(f).filter((n) => !helperSeen.has(n));
    helpers.forEach((n) => helperSeen.add(n));
    if (helpers.length) lines.push(`export { ${helpers.join(", ")} } from "${modulePath(f)}";`);
    if (!names.length) continue;
    const defs = defaultsOf(f);
    const spec = names.map((n) => (defs.has(n) ? `default as ${RENAME[n] || n}` : RENAME[n] ? `${n} as ${RENAME[n]}` : n)).join(", ");
    names.forEach((n) => seen.set(RENAME[n] || n, f));
    lines.push(`export { ${spec} } from "${modulePath(f)}";`);
  }
  const primary = exportsOf(main ? main.path : tsxs[0]).filter((n) => !HIDE.has(n));
  const blockVariant = it.meta.kind === "block" ? primary.find((n) => n.endsWith("Block")) : null;
  cards.push({ name: it.meta.export, item: it.name, slug, origin: "arc-library", group: it.meta.group, dir: dir.replace(/^src\//, ""), title: it.title, description: it.description, exports: primary.map((n) => RENAME[n] || n), demo: blockVariant || null });
}
// variants listed in meta.variants (the hero layouts) get their own cards
for (const it of reg.items.filter((i) => i.meta.variants)) {
  for (const n of it.meta.variants) cards.push({ name: n, item: it.name, slug: n.replace(/(?<!^)(?=[A-Z])/g, "-").toLowerCase(), origin: it.meta.origin, group: it.meta.group, dir: path.dirname(it.files[0].path).replace(/^src\//, ""), title: n.replace("Hero", "Hero · "), description: "Hero section variant.", exports: [n] });
}
// beautiful-ui atoms and primitives
const buItem = new Map(reg.items.filter((i) => i.meta.origin === "beautiful-ui").map((i) => [i.files[0].path, i]));
for (const f of fs.readdirSync("src/components/atoms")) {
  const file = `src/components/atoms/${f}`;
  const names = exportsOf(file);
  lines.push(`export { ${names.join(", ")} } from "${modulePath(file)}";`);
  names.forEach((n) => seen.set(n, f));
  const it = buItem.get(file);
  cards.push({ name: f.replace(".tsx", ""), item: it.name, slug: f.replace(".tsx", ""), origin: "beautiful-ui", group: it.meta.group, dir: "components/atoms", file: f, exports: names });
}
lines.push(`export { buttonVariants } from "./components/atoms/Button";`);
for (const f of fs.readdirSync("src/components/primitives")) {
  const n = f.replace(".tsx", "");
  const file = `src/components/primitives/${f}`;
  lines.push(`export { default as ${n} } from "${modulePath(file)}";`);
  const it = buItem.get(file);
  cards.push({ name: n, item: it.name, slug: n, origin: "beautiful-ui", group: it.meta.group, dir: "components/primitives", file: f, title: it.title, description: it.description, exports: [n] });
}
const names = [...seen.keys()];
const dupes = names.filter((n, i) => names.indexOf(n) !== i);
if (dupes.length) throw new Error(`duplicate exports: ${dupes.join(", ")}`);
fs.mkdirSync("dist/bundle", { recursive: true });
fs.writeFileSync("src/index.tsx", lines.join("\n") + "\n");
fs.writeFileSync("dist/bundle/cards.json", JSON.stringify(cards, null, 1));
console.log("exports:", lines.length, "cards:", cards.length);
