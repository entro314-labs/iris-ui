// Builds the shadcn registry from registry.json into public/r/<item>.json, plus public/r/registry.json as the index.
//
// Every file installs under one `iris/` folder in the consumer's `components` alias (see src/site/install-path.ts).
// Imports between Iris UI files are rewritten to relative paths between those locations, so installed code never depends
// on how the consumer maps `@/*`; `@components/` in a target resolves through the consumer's components.json.
//
// Dependencies are derived from the imports: npm packages become `dependencies`, and every item owning an Iris UI file
// that a file imports is added to `registryDependencies` (next to the ones registry.json lists, such as foundation). An
// import of an Iris UI file that no item owns fails the build.
//
// The public URL comes from REGISTRY_URL, else Vercel's production URL, else http://localhost:3000.
import fs from 'node:fs'
import path from 'node:path'

import * as esbuild from 'esbuild'

import { installPath } from '../../src/site/install-path.ts'
import { baseUrl as BASE } from '../../src/site/urls.ts'

const { dependencies: versions } = JSON.parse(fs.readFileSync('package.json', 'utf8'))
const OUT = 'public/r'
const PEERS = new Set(['react', 'react-dom', 'next'])
const reg = JSON.parse(fs.readFileSync('registry.json', 'utf8'))
// Components and blocks name a folder (`dir`) and ship every file in it; foundation and lib items list their files.
for (const item of reg.items)
  item.files ??= fs
    .readdirSync(item.dir)
    .filter((f) => !f.startsWith('.'))
    .toSorted()
    .map((f) => ({ path: `${item.dir}/${f}`, type: 'registry:component' }))
const byName = new Map(reg.items.map((item) => [item.name, item]))

/**
 * The module specifiers a script imports, type-only imports included: an installed file needs the
 * module its types come from as much as the one its code comes from. esbuild parses the script, so
 * code samples inside strings never count. It drops type-only imports by default, so each `import
 * type` and `export type {…} from` loses its `type` keyword before parsing, and
 * `verbatimModuleSyntax` keeps the imports whose names are used only as types.
 */
async function importsOf(file) {
  const result = await esbuild.build({
    entryPoints: [file],
    bundle: true,
    write: false,
    metafile: true,
    logLevel: 'silent',
    outdir: 'dist/registry-scan',
    tsconfigRaw: { compilerOptions: { verbatimModuleSyntax: true } },
    plugins: [
      {
        name: 'external',
        setup(b) {
          b.onResolve({ filter: /.*/ }, (a) =>
            a.kind === 'entry-point' ? undefined : { path: a.path, external: true },
          )
          b.onLoad({ filter: /\.tsx?$/ }, (a) => ({
            contents: fs
              .readFileSync(a.path, 'utf8')
              .replace(/^(\s*(?:import(?=\s+type\s)|export(?=\s+type\s*[{*])))\s+type\b/gm, '$1'),
            loader: a.path.endsWith('x') ? 'tsx' : 'ts',
          }))
        },
      },
    ],
  })
  return Object.values(result.metafile.inputs).flatMap((input) =>
    input.imports.map((i) => i.original ?? i.path),
  )
}

/** The repo file a path without its extension names, if there is one. */
const localFile = (base) =>
  [base, `${base}.tsx`, `${base}.ts`, `${base}/index.tsx`, `${base}/index.ts`].find(
    (candidate) => fs.existsSync(candidate) && fs.statSync(candidate).isFile(),
  )

/** The repo file an Iris UI specifier points at, or null for an npm package. */
function resolveLocal(from, specifier) {
  let base
  if (specifier.startsWith('@/')) base = path.posix.join('src', specifier.slice(2))
  else if (specifier.startsWith('.')) base = path.posix.join(path.posix.dirname(from), specifier)
  else return null
  const target = localFile(base)
  if (!target) throw new Error(`${from}: cannot resolve ${specifier}`)
  return target
}

const packageName = (specifier) =>
  specifier
    .split('/')
    .slice(0, specifier.startsWith('@') ? 2 : 1)
    .join('/')

function relativeImport(from, target, specifier) {
  let relative = path.posix.relative(path.posix.dirname(installPath(from)), installPath(target))
  if (!relative.startsWith('.')) relative = `./${relative}`
  // Keep the specifier's own style: extensionless for scripts, explicit for CSS.
  if (/\.tsx?$/.test(target) && !/\.tsx?$/.test(specifier))
    relative = relative.replace(/\.tsx?$/, '')
  return relative
}

const owner = new Map()
const targets = new Set()
const graph = new Map()
const output = new Map()
const problems = []
if (byName.size !== reg.items.length) throw new Error('Duplicate registry item')
for (const item of reg.items) {
  if (!/^[a-z0-9-]+$/.test(item.name) || item.name === 'registry')
    throw new Error(`Invalid registry name: ${item.name}`)
  for (const file of item.files) {
    const target = installPath(file.path)
    if (
      !file.path.startsWith('src/') ||
      path.posix.normalize(file.path) !== file.path ||
      targets.has(target)
    ) {
      throw new Error(`Duplicate or invalid target: ${target} (${item.name})`)
    }
    targets.add(target)
    owner.set(file.path, item.name)
  }
}

for (const item of reg.items) {
  for (const dep of item.registryDependencies)
    if (!byName.has(dep)) problems.push(`${item.name}: unknown registry dependency ${dep}`)
  const registryDependencies = new Set(item.registryDependencies)
  const dependencies = new Set()
  const use = (from, target) => {
    const name = owner.get(target)
    if (!name) problems.push(`${item.name}: ${from} imports ${target}, which no registry item owns`)
    else if (name !== item.name) registryDependencies.add(name)
  }
  const files = []
  for (const file of item.files) {
    let content = fs.readFileSync(file.path, 'utf8')
    if (/\.(tsx?|jsx?)$/.test(file.path)) {
      for (const specifier of new Set(await importsOf(file.path))) {
        const target = resolveLocal(file.path, specifier)
        if (!target) {
          if (!PEERS.has(packageName(specifier))) dependencies.add(packageName(specifier))
          continue
        }
        use(file.path, target)
        const relative = relativeImport(file.path, target, specifier)
        for (const quote of ['"', "'"])
          content = content.replaceAll(
            `${quote}${specifier}${quote}`,
            `${quote}${relative}${quote}`,
          )
      }
      // A consumer maps `@/*` their own way, so an alias that still names a repo file would not resolve once installed.
      for (const [, specifier] of content.matchAll(/["'](@\/[^"']+)["']/g))
        if (localFile(path.posix.join('src', specifier.slice(2))))
          problems.push(`${item.name}: ${file.path} still imports ${specifier} after rewriting`)
    } else if (file.path.endsWith('.css')) {
      for (const [, specifier] of content.matchAll(/@import\s+["']([^"']+)["']/g)) {
        if (specifier.startsWith('.')) {
          use(file.path, path.posix.join(path.posix.dirname(file.path), specifier))
        } else dependencies.add(packageName(specifier))
      }
    }
    files.push({
      path: file.path,
      content,
      type: file.type,
      target: `@components/${installPath(file.path)}`,
    })
  }
  graph.set(item.name, registryDependencies)
  const docs = `${BASE}/components/${item.name}`
  const out = {
    $schema: 'https://ui.shadcn.com/schema/registry-item.json',
    name: item.name,
    type: item.type,
    title: item.title,
    description: item.description,
    ...(item.categories?.length ? { categories: item.categories } : {}),
    ...(dependencies.size
      ? {
          dependencies: [...dependencies]
            .map((name) => (name === 'motion' ? `motion@${versions.motion}` : name))
            .toSorted((a, b) => a.localeCompare(b)),
        }
      : {}),
    registryDependencies: [...registryDependencies].map((d) => `${BASE}/r/${d}.json`),
    files,
    docs: `Docs and live preview: ${docs}`,
    meta: { ...item.meta, docs },
  }
  output.set(`${item.name}.json`, `${JSON.stringify(out, null, 2)}\n`)
}

if (problems.length) throw new Error(problems.join('\n'))
const visited = new Set()
const visiting = new Set()
function visit(name) {
  if (visited.has(name)) return
  if (visiting.has(name))
    throw new Error(`Circular dependency: ${[...visiting, name].join(' -> ')}`)
  visiting.add(name)
  for (const dependency of graph.get(name)) visit(dependency)
  visiting.delete(name)
  visited.add(name)
}
for (const name of graph.keys()) visit(name)

output.set(
  'registry.json',
  `${JSON.stringify(
    {
      $schema: 'https://ui.shadcn.com/schema/registry.json',
      name: reg.name,
      homepage: BASE,
      items: reg.items.map(({ name, type, title, description, categories }) => ({
        name,
        type,
        title,
        description,
        ...(categories?.length ? { categories } : {}),
      })),
    },
    null,
    2,
  )}\n`,
)
// Stage a complete tree on the same filesystem. Only the swap requires exclusive access.
fs.mkdirSync('public', { recursive: true })
const stage = fs.mkdtempSync('public/.registry-')
const previous = `${stage}-previous`
const lock = 'public/.registry.lock'
try {
  for (const [file, contents] of output) fs.writeFileSync(path.join(stage, file), contents)
  const fd = fs.openSync(lock, 'wx')
  try {
    if (fs.existsSync(OUT)) fs.renameSync(OUT, previous)
    try {
      fs.renameSync(stage, OUT)
    } catch (err) {
      if (fs.existsSync(previous)) fs.renameSync(previous, OUT)
      throw err
    }
  } finally {
    fs.closeSync(fd)
    fs.unlinkSync(lock)
  }
  fs.rmSync(previous, { recursive: true, force: true })
} finally {
  fs.rmSync(stage, { recursive: true, force: true })
}
console.log(`registry: ${reg.items.length} items → ${OUT}/ (${BASE})`)
