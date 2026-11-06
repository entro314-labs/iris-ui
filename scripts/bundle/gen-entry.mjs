// Generates src/index.tsx (the window.Iris barrel) and dist/bundle/cards.json (one card per design-system component)
// from registry.json. Run from the repository root.
import fs from 'node:fs'
import path from 'node:path'
const reg = JSON.parse(fs.readFileSync('registry.json', 'utf8'))
for (const item of reg.items)
  item.files ??= fs
    .readdirSync(item.dir)
    .filter((f) => !f.startsWith('.'))
    .toSorted()
    .map((f) => ({ path: `${item.dir}/${f}` }))
const HIDE = new Set(['PAD', 'PHONE'])
const exportsOf = (file) =>
  [
    ...fs
      .readFileSync(file, 'utf8')
      .matchAll(/^export (?:default )?(?:async )?(?:function|const|class) ([A-Z][A-Za-z0-9]*)/gm),
  ]
    .map((m) => m[1])
    .filter((n) => !HIDE.has(n))
const helpersOf = (file) =>
  [
    ...fs
      .readFileSync(file, 'utf8')
      .matchAll(/^export (?:async )?(?:function|const) ([a-z][A-Za-z0-9]*)/gm),
  ].map((m) => m[1])
const defaultsOf = (file) =>
  new Set(
    [
      ...fs
        .readFileSync(file, 'utf8')
        .matchAll(/^export default (?:async )?function ([A-Z][A-Za-z0-9]*)/gm),
    ].map((m) => m[1]),
  )
const modulePath = (file) => `./${file.replace(/^src\//, '').replace(/\.tsx?$/, '')}`
const kebab = (name) => name.replace(/(?<!^)(?=[A-Z])/g, '-').toLowerCase()
const lines = [],
  cards = [],
  seen = new Map(),
  helperSeen = new Set()
for (const it of reg.items.filter((i) => i.meta.export)) {
  const tsxs = it.files
    .map((f) => f.path)
    .filter((p) => p.endsWith('.tsx') && !p.endsWith('.legacy.tsx'))
  for (const f of tsxs) {
    const helpers = helpersOf(f).filter((n) => !helperSeen.has(n))
    helpers.forEach((n) => helperSeen.add(n))
    if (helpers.length) lines.push(`export { ${helpers.join(', ')} } from "${modulePath(f)}";`)
    const names = exportsOf(f)
    if (!names.length) continue
    const defs = defaultsOf(f)
    for (const n of names) {
      if (seen.has(n)) throw new Error(`duplicate export ${n}: ${f} and ${seen.get(n)}`)
      seen.set(n, f)
    }
    lines.push(
      `export { ${names.map((n) => (defs.has(n) ? `default as ${n}` : n)).join(', ')} } from "${modulePath(f)}";`,
    )
  }
  const dir = path.dirname(it.files[0].path).replace(/^src\//, '')
  const blockDemo =
    it.meta.kind === 'block'
      ? (exportsOf(
          tsxs.find((p) => path.basename(p, '.tsx') === path.basename(dir)) ?? tsxs[0],
        ).find((n) => n.endsWith('Block')) ?? null)
      : null
  cards.push({
    name: it.meta.export,
    item: it.name,
    slug: path.basename(dir),
    group: it.meta.group,
    dir,
    title: it.title,
    description: it.description,
    demo: blockDemo,
  })
  for (const variant of it.meta.variants ?? [])
    cards.push({
      name: variant,
      item: it.name,
      slug: kebab(variant),
      group: it.meta.group,
      dir,
      title: variant,
      description: `${it.title} layout.`,
      demo: null,
    })
}
fs.mkdirSync('dist/bundle', { recursive: true })
fs.writeFileSync('src/index.tsx', `${lines.join('\n')}\n`)
fs.writeFileSync('dist/bundle/cards.json', JSON.stringify(cards, null, 1))
console.log('exports:', lines.length, 'cards:', cards.length)
