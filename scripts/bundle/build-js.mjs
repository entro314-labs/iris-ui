import fs from 'node:fs'
import path from 'node:path'

import * as esbuild from 'esbuild'
const SRC = path.resolve('src')
const shim = (p) => path.resolve('scripts/bundle/shims', p)
const plugin = {
  name: 'iris-resolve',
  setup(b) {
    b.onResolve({ filter: /^react$/ }, () => ({ path: shim('react.js') }))
    b.onResolve({ filter: /^react-dom(\/client)?$/ }, () => ({ path: shim('react-dom.js') }))
    b.onResolve({ filter: /^react\/jsx(-dev)?-runtime$/ }, () => ({ path: shim('jsx-runtime.js') }))
    b.onResolve({ filter: /^next\/image$/ }, () => ({ path: shim('next-image.tsx') }))
    b.onResolve({ filter: /^next\/link$/ }, () => ({ path: shim('next-link.tsx') }))
    b.onResolve({ filter: /^@\// }, (a) =>
      b.resolve(`./${a.path.slice(2)}`, { resolveDir: SRC, kind: a.kind }),
    )
  },
}
const r = await esbuild.build({
  entryPoints: { bundle: 'src/index.tsx' },
  bundle: true,
  format: 'iife',
  globalName: 'Iris',
  minifyWhitespace: true,
  minifySyntax: true,
  minifyIdentifiers: false,
  target: 'es2022',
  outdir: 'dist/bundle',
  jsx: 'automatic',
  define: { 'process.env.NODE_ENV': '"production"' },
  loader: {
    '.css': 'css',
    '.module.css': 'local-css',
    '.png': 'dataurl',
    '.svg': 'dataurl',
    '.webp': 'dataurl',
  },
  plugins: [plugin],
  metafile: true,
  logLevel: 'warning',
  legalComments: 'none',
  charset: 'ascii',
})
fs.writeFileSync('dist/bundle/meta.json', JSON.stringify(r.metafile))
// Nothing imports CSS modules any more, so esbuild emits no stylesheet; the assembly step still concatenates this file.
if (!fs.existsSync('dist/bundle/bundle.css')) fs.writeFileSync('dist/bundle/bundle.css', '')
const js = fs.readFileSync('dist/bundle/bundle.js', 'utf8')
console.log(
  'js',
  (js.length / 1024).toFixed(0),
  'KB',
  'css',
  (fs.statSync('dist/bundle/bundle.css').size / 1024).toFixed(0),
  'KB',
)
console.log('</script:', /<\/script/i.test(js), '<!--:', js.includes('<!--'))
const out = fs
  .readFileSync('dist/bundle/bundle.js', 'utf8')
  .replace(/[\u0080-\uFFFF]/g, (c) => {
    let r = ''
    for (let i = 0; i < c.length; i++) r += `\\u${c.charCodeAt(i).toString(16).padStart(4, '0')}`
    return r
  })
  .replaceAll('<!--', '\\x3C!--')
  .replace(/<\/script/gi, '<\\/script')
// The design-system frame reads the component list from this header line.
const cards = JSON.parse(fs.readFileSync('dist/bundle/cards.json', 'utf8'))
const header = `/* @ds-bundle: ${JSON.stringify({ format: 4, namespace: 'Iris', components: cards.map((c) => ({ name: c.name })).toSorted((a, b) => a.name.localeCompare(b.name)) })} */\n`
fs.writeFileSync('dist/bundle/bundle.js', header + out)
console.log('after fix <!--:', out.includes('<!--'))
