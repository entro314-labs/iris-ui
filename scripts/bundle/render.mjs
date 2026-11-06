import fs from 'node:fs'
import path from 'node:path'

// Render-check (run from the repository root): mimics the Design System preview frame (tokens.css, fonts, bundle.css, libs, bundle.js preloaded; data-theme on <html>).
import { chromium } from 'playwright'
const OUT = path.resolve('design-system')
const DIST = path.resolve('dist/bundle')
const args = process.argv.slice(2)
const themes = (process.env.THEMES || 'light,dark').split(',')
const shots = process.env.SHOTS ? path.resolve(process.env.SHOTS) : null
if (shots) fs.mkdirSync(shots, { recursive: true })
const tokensCss = fs
  .readFileSync(path.join(DIST, 'tokens.local.css'), 'utf8')
  .replaceAll('url("fonts/', `url("file://${OUT}/fonts/`)
const head = () =>
  `<style>${tokensCss}</style><link rel="stylesheet" href="file://${path.join(DIST, 'bundle.full.css')}"><script src="file://${path.join(DIST, 'lib/react.production.min.js')}"></script><script src="file://${path.join(DIST, 'lib/react-dom.production.min.js')}"></script><script src="file://${path.join(DIST, 'bundle.js')}"></script>`
const files = args.length
  ? args
  : fs
      .readdirSync(path.join(OUT, 'components'))
      .filter((d) => fs.existsSync(path.join(OUT, 'components', d, 'preview.html')))
      .map((d) => d)
const browser = await chromium.launch()
const results = []
for (const name of files) {
  const file = path.join(OUT, 'components', name, 'preview.html')
  const raw = fs.readFileSync(file, 'utf8')
  const marker = raw.split('\n')[0]
  const h = Number((/height=(\d+)/.exec(marker) ?? [])[1] || 120)
  const w = Number((/width=(\d+)/.exec(marker) ?? [])[1] || 960)
  for (const theme of themes) {
    const page = await browser.newPage({ viewport: { width: w, height: Math.max(h, 200) } })
    const errs = []
    page.on('pageerror', (e) => errs.push(e.message.slice(0, 300)))
    page.on('console', (m) => {
      if (m.type() === 'error') errs.push(`console: ${m.text().slice(0, 300)}`)
    })
    let doc = raw.replace(/^<!--[^\n]*-->\n/, '')
    doc = doc.replace(/<html([^>]*)>/i, `<html$1 data-theme="${theme}">`)
    if (!doc.includes('data-theme=')) doc = `<html data-theme="${theme}">${doc}`
    doc = doc.replace(/<head>/i, `<head>${head()}`)
    if (!/<head>/i.test(raw)) doc = doc.replace(/<html[^>]*>/i, (m) => `${m}<head>${head()}</head>`)
    const tmp = path.join(DIST, `tmp-render-${name}-${theme}.html`)
    fs.writeFileSync(tmp, doc)
    await page
      .goto(`file://${tmp}`, { waitUntil: 'load' })
      .catch((/** @type {unknown} */ err) =>
        errs.push(`goto ${err instanceof Error ? err.message : String(err)}`),
      )
    await page.waitForTimeout(Number(process.env.WAIT || 1500))
    const info = await page.evaluate(() => {
      const r = document.body
      const txt = r.textContent.trim().length
      const els = r.querySelectorAll('*').length
      return { h: Math.round(document.documentElement.scrollHeight), txt, els }
    })
    if (shots)
      await page.screenshot({ path: path.join(shots, `${name}-${theme}.png`), fullPage: true })
    fs.unlinkSync(tmp)
    const blank = info.els < 4
    results.push({ name, theme, marker: h, height: info.h, errs, blank })
    await page.close()
  }
}
await browser.close()
let bad = 0
for (const r of results) {
  const flag = r.errs.length || r.blank || r.height > r.marker + 40
  if (r.errs.length || r.blank) bad++
  if (flag || process.env.VERBOSE)
    console.log(
      `${r.errs.length || r.blank ? 'FAIL' : 'warn'} ${r.name} [${r.theme}] marker=${r.marker} content=${r.height}${r.blank ? ' BLANK' : ''}${r.errs.length ? `\n   ${[...new Set(r.errs)].slice(0, 3).join('\n   ')}` : ''}`,
    )
}
console.log(`${results.length} renders, ${bad} failing`)
