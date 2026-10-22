import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";
const b = await chromium.launch();
const p = await b.newPage();
const errs = [];
p.on("pageerror", (e) => errs.push(e.message));
fs.writeFileSync(
  "dist/bundle/tmp-keys.html",
  `<script src="file://${path.resolve("dist/bundle/lib/react.production.min.js")}"></script><script src="file://${path.resolve("dist/bundle/lib/react-dom.production.min.js")}"></script><script src="file://${path.resolve("dist/bundle/bundle.js")}"></script>`,
);
await p.goto("file://" + path.resolve("dist/bundle/tmp-keys.html"));
const keys = await p.evaluate(() => Object.keys(window.Iris || {}));
const cards = JSON.parse(fs.readFileSync("dist/bundle/cards.json"));
console.log("keys", keys.length, "errors", errs);
console.log(
  "missing card names:",
  cards.filter((c) => !keys.includes(c.name)).map((c) => c.name),
);
fs.writeFileSync("dist/bundle/keys.json", JSON.stringify(keys));
await b.close();
fs.unlinkSync("dist/bundle/tmp-keys.html");
