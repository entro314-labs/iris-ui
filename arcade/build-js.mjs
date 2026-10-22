import * as esbuild from "esbuild";
import path from "node:path";
import fs from "node:fs";
const SRC = path.resolve("src");
const shim = (p) => path.resolve("shims", p);
const plugin = {
  name: "arcade-resolve",
  setup(b) {
    b.onResolve({ filter: /^react$/ }, () => ({ path: shim("react.js") }));
    b.onResolve({ filter: /^react-dom(\/client)?$/ }, () => ({ path: shim("react-dom.js") }));
    b.onResolve({ filter: /^react\/jsx(-dev)?-runtime$/ }, () => ({ path: shim("jsx-runtime.js") }));
    b.onResolve({ filter: /^next\/image$/ }, () => ({ path: shim("next-image.tsx") }));
    b.onResolve({ filter: /^next\/link$/ }, () => ({ path: shim("next-link.tsx") }));
    b.onResolve({ filter: /^@central-icons-react\// }, () => ({ path: shim("central-icons.tsx") }));
    b.onResolve({ filter: /^@\/components\/arc\/lib\// }, async (a) => b.resolve("./" + a.path.replace("@/components/arc/lib/", "lib/"), { resolveDir: SRC, kind: a.kind }));
    b.onResolve({ filter: /^@\// }, async (a) => b.resolve("./" + a.path.slice(2), { resolveDir: SRC, kind: a.kind }));
  },
};
const r = await esbuild.build({
  entryPoints: { bundle: "src/index.tsx" },
  bundle: true, format: "iife", globalName: "Arcade", minifyWhitespace: true, minifySyntax: true, minifyIdentifiers: false, target: "es2022",
  outdir: "dist", jsx: "automatic", define: { "process.env.NODE_ENV": '"production"' },
  loader: { ".css": "css", ".module.css": "local-css", ".png": "dataurl", ".svg": "dataurl", ".webp": "dataurl" },
  plugins: [plugin], metafile: true, logLevel: "warning", legalComments: "none", charset: "ascii",
});
fs.writeFileSync("dist/meta.json", JSON.stringify(r.metafile));
const js = fs.readFileSync("dist/bundle.js", "utf8");
console.log("js", (js.length / 1024).toFixed(0), "KB", "css", (fs.statSync("dist/bundle.css").size / 1024).toFixed(0), "KB");
console.log("</script:", /<\/script/i.test(js), "<!--:", js.includes("<!--"));
let out = fs.readFileSync("dist/bundle.js", "utf8").replace(/[^\x00-\x7f]/g, (c) => { let r = ""; for (let i = 0; i < c.length; i++) r += "\\u" + c.charCodeAt(i).toString(16).padStart(4, "0"); return r; }).replaceAll("<!--", "\\x3C!--").replace(/<\/script/gi, "<\\/script");
fs.writeFileSync("dist/bundle.js", out);
console.log("after fix <!--:", out.includes("<!--"));
