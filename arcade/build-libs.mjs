import * as esbuild from "esbuild";
import fs from "node:fs";
import path from "node:path";
const V = JSON.parse(fs.readFileSync("node_modules/react/package.json")).version;
const reactShim = { name: "r", setup(b) { b.onResolve({ filter: /^react$/ }, () => ({ path: path.resolve("shims/react.js") })); } };
for (const [n, plugins] of [["react", []], ["react-dom", [reactShim]]]) {
  await esbuild.build({ entryPoints: [`libsrc/${n}.js`], bundle: true, format: "iife", minify: true, target: "es2020", define: { "process.env.NODE_ENV": '"production"' }, outfile: `dist/lib/${n}.production.min.js`, plugins, banner: { js: `/** @license React ${n} ${V} - MIT, Meta Platforms, Inc. and affiliates. Packed as a classic script for Arcade previews. */` }, legalComments: "none" });
  const s = fs.readFileSync(`dist/lib/${n}.production.min.js`, "utf8");
  console.log(n, V, (s.length / 1024).toFixed(0) + "KB", "bad:", /<\/script|<!--/i.test(s));
}
