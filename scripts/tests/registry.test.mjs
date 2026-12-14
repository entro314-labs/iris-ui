import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import fs from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { test } from 'node:test'

import { buildSync } from 'esbuild'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

const requireConverter = createRequire(import.meta.url)
const registry = JSON.parse(fs.readFileSync('registry.json', 'utf8'))
const manifest = JSON.parse(fs.readFileSync('package.json', 'utf8'))
const base = 'https://docs.example.org/iris'
function fixture(t) {
  const cwd = fs.mkdtempSync(path.join(tmpdir(), 'iris-registry-'))
  t.after(() => fs.rmSync(cwd, { recursive: true, force: true }))
  for (const name of ['src', 'package.json'])
    fs.symlinkSync(path.resolve(name), path.join(cwd, name))
  const run = (input, flags = []) => {
    fs.writeFileSync(path.join(cwd, 'registry.json'), JSON.stringify(input))
    return spawnSync(process.execPath, [...flags, path.resolve('scripts/registry/build.mjs')], {
      cwd,
      env: { ...process.env, REGISTRY_URL: `${base}///` },
      encoding: 'utf8',
    })
  }
  return { cwd, run }
}
test('F-16 Invalid graphs leave the last complete registry intact', (t) => {
  const { cwd, run } = fixture(t)
  const foundation = registry.items.find((item) => item.name === 'foundation')
  const good = run({ items: [foundation] })
  assert.equal(good.status, 0, good.stderr)
  const dir = path.join(cwd, 'public/r')
  const snapshot = () =>
    fs
      .readdirSync(dir)
      .sort()
      .map((file) => [file, fs.readFileSync(path.join(dir, file), 'utf8')])
  const before = snapshot()
  const button = registry.items.find((item) => item.name === 'button')
  for (const [items, reason] of [
    [[{ ...foundation, registryDependencies: ['unknown'] }], /unknown registry dependency/],
    [[{ ...foundation, registryDependencies: ['foundation'] }], /Circular dependency/],
    [[foundation, button], /no registry item owns/],
    [[foundation, foundation], /Duplicate registry item/],
    [[foundation, { ...foundation, name: 'other' }], /Duplicate or invalid target/],
  ]) {
    const failure = run({ items })
    assert.notEqual(failure.status, 0)
    assert.match(failure.stderr, reason)
    assert.deepEqual(snapshot(), before)
  }
  const lock = path.join(cwd, 'public/.registry.lock')
  fs.writeFileSync(lock, '')
  const competing = run({ items: [foundation] })
  assert.match(competing.stderr, /EEXIST/)
  assert.deepEqual(snapshot(), before)
  fs.unlinkSync(lock)
  // Fail the second rename in the child process, after the old output has moved.
  const fault = path.join(cwd, 'fault.mjs')
  fs.writeFileSync(
    fault,
    `import fs from 'node:fs'
    const rename = fs.renameSync
    fs.renameSync = (from, to) => {
      if (to === 'public/r' && !from.endsWith('-previous')) throw new Error('test swap failure')
      rename(from,to)
    }`,
  )
  assert.match(run({ items: [foundation] }, ['--import', fault]).stderr, /test swap failure/)
  assert.deepEqual(snapshot(), before)
  assert.deepEqual(fs.readdirSync(path.join(cwd, 'public')), ['r'])
})
test('F-11/F-12 Installed files and card imports resolve in a plain React host', (t) => {
  const { cwd, run } = fixture(t)
  const result = run(registry)
  assert.equal(result.status, 0, result.stderr)
  const read = (name) =>
    JSON.parse(fs.readFileSync(path.join(cwd, 'public/r', `${name}.json`), 'utf8'))
  assert.equal(read('registry').homepage, base)
  const modules = path.join(cwd, 'node_modules')
  const host = path.join(cwd, 'components')
  const targets = new Set()
  const dependencies = new Set(['react', 'react-dom', '@types/react', '@types/react-dom'])
  for (const { name } of registry.items) {
    const item = read(name)
    for (const url of item.registryDependencies) assert.ok(url.startsWith(`${base}/r/`))
    for (const pkg of item.dependencies ?? []) {
      if (pkg.startsWith('motion')) assert.equal(pkg, `motion@${manifest.dependencies.motion}`)
      dependencies.add(pkg.replace(/@[^/]+$/, ''))
    }
    for (const { target, content } of item.files) {
      assert.ok(target.startsWith('@components/iris/'))
      assert.ok(!targets.has(target))
      targets.add(target)
      const file = path.join(host, target.slice('@components/'.length))
      fs.mkdirSync(path.dirname(file), { recursive: true })
      fs.writeFileSync(file, content)
    }
  }
  assert.ok(!dependencies.has('next'))
  for (const dependency of dependencies) {
    const dest = path.join(modules, dependency)
    fs.mkdirSync(path.dirname(dest), { recursive: true })
    fs.symlinkSync(path.resolve('node_modules', dependency), dest)
  }
  fs.copyFileSync('src/css.d.ts', path.join(host, 'css.d.ts'))
  // Load the same usage converter as the static site without requiring a running Next server.
  const bundle = buildSync({
    entryPoints: ['src/site/docs.ts'],
    platform: 'node',
    bundle: true,
    format: 'cjs',
    write: false,
  })
  const converter = path.join(cwd, 'docs.cjs')
  fs.writeFileSync(converter, bundle.outputFiles[0].contents)
  const { installedUsage } = requireConverter(converter)
  let index = 0
  for (const name of registry.items.flatMap(({ meta }) =>
    [meta.export].concat(meta.variants ?? []),
  )) {
    if (!name) continue
    const text = installedUsage(
      fs.readFileSync(`design-system/components/${name}/README.md`, 'utf8'),
    )
    assert.doesNotMatch(text, /=\s*window\.Iris/)
    const imports = [...text.matchAll(/^import .* from "(@\/components\/[^"]+)";/gm)]
    assert.ok(imports.length, name)
    const example = `card-${index++}.ts`
    fs.writeFileSync(path.join(host, example), imports.map((match) => match[0]).join('\n'))
  }

  fs.writeFileSync(
    path.join(cwd, 'tsconfig.json'),
    JSON.stringify({
      compilerOptions: {
        strict: true,
        noEmit: true,
        skipLibCheck: true,
        jsx: 'react-jsx',
        module: 'ESNext',
        moduleResolution: 'Bundler',
        target: 'ESNext',
        types: [],
        paths: { '@/*': ['./*'] },
      },
      include: ['components'],
    }),
  )
  const check = spawnSync(path.resolve('node_modules/.bin/tsc'), ['-p', cwd], {
    cwd,
    encoding: 'utf8',
  })
  assert.equal(check.status, 0, check.stdout + check.stderr)
})
test('Registry URL prefers an explicit host and normalizes trailing slashes', () => {
  for (const [url, host, expected] of [
    ['', '', 'http://localhost:3000'],
    ['', 'iris.example.org', 'https://iris.example.org'],
    [`${base}/`, 'ignored', base],
  ]) {
    const output = execFileSync(
      process.execPath,
      [
        '--input-type=module',
        '-e',
        "import {installCommand} from './src/site/urls.ts'; console.log(installCommand('button'))",
      ],
      {
        encoding: 'utf8',
        env: { ...process.env, REGISTRY_URL: url, VERCEL_PROJECT_PRODUCTION_URL: host },
      },
    )
    assert.equal(output.trim(), `npx shadcn@latest add ${expected}/r/button.json`)
  }
})

test('F-15 Landing and navigation follow mixed, updated-only and empty release lists', (t) => {
  const dir = fs.mkdtempSync(path.join(tmpdir(), 'iris-landing-'))
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  fs.symlinkSync(path.resolve('node_modules'), path.join(dir, 'node_modules'))
  const bundle = buildSync({
    stdin: {
      contents: `export {default as Home} from './src/app/page'
      export {items} from './src/site/catalog'
      export {docsNav} from './src/site/nav'`,
      resolveDir: process.cwd(),
    },
    bundle: true,
    format: 'cjs',
    platform: 'node',
    external: ['next', 'react', 'react-dom'],
    jsx: 'automatic',
    write: false,
    loader: { '.css': 'empty' },
  })
  const entry = path.join(dir, 'home.cjs')
  fs.writeFileSync(entry, bundle.outputFiles[0].contents)
  const { Home, items, docsNav } = requireConverter(entry)
  for (const item of items) delete item.meta.status
  const diff = items.find((item) => item.name === 'diff-viewer')
  const terminal = items.find((item) => item.name === 'terminal')
  for (const [added, updated] of [
    [true, true],
    [false, true],
    [false, false],
  ]) {
    terminal.meta.status = added ? 'new' : undefined
    diff.meta.status = updated ? 'updated' : undefined
    const html = renderToStaticMarkup(createElement(Home))
    assert.equal(html.includes('Just added'), added)
    assert.ok(!html.includes('Diff viewer'))
    assert.equal(html.includes('href="/components#new"'), added || updated)
    assert.equal(
      docsNav()[0].links.some((link) => link.href === '/components#new'),
      added || updated,
    )
  }
})
