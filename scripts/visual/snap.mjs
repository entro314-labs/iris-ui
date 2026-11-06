// Visual regression for the design-system cards, rendered by the site at /preview/<Card>.
//
//   node scripts/visual/snap.mjs baseline [Card …]   screenshots → dist/visual/baseline/
//   node scripts/visual/snap.mjs check [Card …]      screenshots → dist/visual/current/, compared with the baseline;
//                                                     differences → dist/visual/diff/. Exits 1 on any failure.
//
// With no cards, every card in design-system/components is used. Needs a running site (`pnpm dev` or `pnpm start`) at
// VISUAL_URL (default http://127.0.0.1:3000). THEMES defaults to "light,dark"; THRESHOLD is the share of differing
// pixels that fails a check (default 0.002). Pages render with reduced motion so animations settle, and with the clock
// pinned to 2026-10-22 09:41 local time so dates relative to today stay put.
//
// Several processes may run this at once: at most two browsers run at a time (lock slots in dist/visual/locks).
//
// Baselines are local (dist/ is not committed) and tied to this machine's browser, fonts and OS text rendering: after an
// update to any of them, text can land a pixel apart with no code change. When a check fails, render an older commit
// before suspecting the code; if it matches today's render rather than the baseline, retake the baseline.
import fs from 'node:fs'
import path from 'node:path'

import pixelmatch from 'pixelmatch'
import { chromium } from 'playwright'
import { PNG } from 'pngjs'

const [mode, ...args] = process.argv.slice(2)
if (mode !== 'baseline' && mode !== 'check') {
  console.error('usage: snap.mjs <baseline|check> [Card …]')
  process.exit(2)
}
const URL_BASE = (process.env.VISUAL_URL || 'http://127.0.0.1:3000').replace(/\/$/, '')
const THEMES = (process.env.THEMES || 'light,dark').split(',')
const THRESHOLD = Number(process.env.THRESHOLD || 0.002)
const WAIT = Number(process.env.WAIT || 1500)
/**
 * The page clock is pinned to this local time, so "today" never drifts between a baseline and a
 * check.
 */
const CLOCK = '2026-10-22T09:41:00'
const CARDS = 'design-system/components'
const OUT = 'dist/visual'
const cards = args.length
  ? args
  : fs.readdirSync(CARDS).filter((d) => fs.existsSync(path.join(CARDS, d, 'preview.html')))
for (const dir of ['baseline', 'current', 'diff', 'locks'])
  fs.mkdirSync(path.join(OUT, dir), { recursive: true })

/**
 * Takes one of two browser slots, waiting while both are busy. Slots older than 15 minutes are
 * treated as abandoned.
 */
async function acquireSlot() {
  for (;;) {
    for (const slot of [0, 1]) {
      const dir = path.join(OUT, 'locks', `slot-${slot}`)
      try {
        fs.mkdirSync(dir)
        return dir
      } catch (err) {
        if (err.code !== 'EEXIST') throw err
        if (Date.now() - fs.statSync(dir).mtimeMs > 15 * 60_000)
          fs.rmSync(dir, { recursive: true, force: true })
      }
    }
    await new Promise((resolve) => setTimeout(resolve, 1000))
  }
}

function size(card) {
  const marker =
    fs.readFileSync(path.join(CARDS, card, 'preview.html'), 'utf8').split('\n', 1)[0] ?? ''
  return {
    width: Number(/width=(\d+)/.exec(marker)?.[1] ?? 960),
    height: Number(/height=(\d+)/.exec(marker)?.[1] ?? 240),
  }
}

function compare(name) {
  const basePath = path.join(OUT, 'baseline', name)
  if (!fs.existsSync(basePath)) return { failed: true, note: 'no baseline' }
  const a = PNG.sync.read(fs.readFileSync(basePath))
  const b = PNG.sync.read(fs.readFileSync(path.join(OUT, 'current', name)))
  if (a.width !== b.width || a.height !== b.height)
    return { failed: true, note: `size ${a.width}x${a.height} → ${b.width}x${b.height}` }
  const diff = new PNG({ width: a.width, height: a.height })
  const pixels = pixelmatch(a.data, b.data, diff.data, a.width, a.height, { threshold: 0.1 })
  const ratio = pixels / (a.width * a.height)
  if (pixels) fs.writeFileSync(path.join(OUT, 'diff', name), PNG.sync.write(diff))
  return { failed: ratio > THRESHOLD, note: `${(ratio * 100).toFixed(2)}% pixels differ` }
}

const slot = await acquireSlot()
let failures = 0
try {
  const browser = await chromium.launch()
  for (const card of cards) {
    const { width, height } = size(card)
    for (const theme of THEMES) {
      const page = await browser.newPage({
        viewport: { width, height: Math.max(height, 200) },
        reducedMotion: 'reduce',
      })
      // Cards that show dates relative to today (date pickers, calendars) render the same day on every run.
      await page.clock.setFixedTime(new Date(CLOCK))
      const errors = []
      page.on('pageerror', (e) => errors.push(e.message.slice(0, 300)))
      page.on('console', (m) => {
        if (m.type() === 'error') errors.push(`console: ${m.text().slice(0, 300)}`)
      })
      await page
        .goto(`${URL_BASE}/preview/${card}?theme=${theme}`, { waitUntil: 'load' })
        .catch((/** @type {unknown} */ err) =>
          errors.push(`goto: ${err instanceof Error ? err.message : String(err)}`),
        )
      await page.waitForTimeout(WAIT)
      const name = `${card}-${theme}.png`
      const elements = await page
        .evaluate(() => document.body.querySelectorAll('*').length)
        .catch(() => 0)
      await page.screenshot({
        path: path.join(OUT, mode === 'baseline' ? 'baseline' : 'current', name),
        fullPage: true,
      })
      await page.close()
      const result = mode === 'check' ? compare(name) : { failed: false, note: 'saved' }
      const blank = elements < 6
      const failed = errors.length > 0 || blank || result.failed
      if (failed) failures++
      if (failed || process.env.VERBOSE)
        console.log(
          `${failed ? 'FAIL' : 'ok  '} ${card} [${theme}] ${result.note}${blank ? ' BLANK' : ''}${errors.length ? `\n     ${[...new Set(errors)].slice(0, 3).join('\n     ')}` : ''}`,
        )
    }
  }
  await browser.close()
} finally {
  fs.rmSync(slot, { recursive: true, force: true })
}
console.log(`${mode}: ${cards.length} cards × ${THEMES.length} themes, ${failures} failing`)
process.exit(failures ? 1 : 0)
