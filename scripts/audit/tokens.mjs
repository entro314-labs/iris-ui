#!/usr/bin/env node
/**
 * Token audit: fails when component, block or site source hand-writes a value the design system
 * already names — a colour, a font size, a radius, a line height, letter spacing, a font stack, a
 * duration or an easing curve.
 *
 * Structural arbitrary values stay allowed (`max-w-[62ch]`, `grid-cols-[…]`, `data-[state=open]:…`,
 * `calc(var(--…))`), and so do shadows and fills built from `var(--token)`s and the
 * black/transparent stops of mask gradients. Real exceptions are listed in ALLOW with the reason,
 * or marked on the line with a `tokens-allow: <reason>` comment.
 *
 * Usage: node scripts/audit/tokens.mjs [paths…] (defaults to src/registry, src/site, src/app and
 * the keyframes in src/styles/animations.css)
 */
import fs from 'node:fs'
import path from 'node:path'

const roots = process.argv.slice(2).length
  ? process.argv.slice(2)
  : ['src/registry', 'src/site', 'src/app', 'src/styles/animations.css']

/** Files allowed to carry literal values, and why. */
const ALLOW = new Map([
  [
    'src/registry/blocks/login-centered/login-centered.tsx',
    'Google provider mark keeps its brand colours',
  ],
  ['src/registry/blocks/sign-in/sign-in.tsx', 'Google provider mark keeps its brand colours'],
  [
    'src/registry/blocks/signup-form/signup-form.tsx',
    'Google provider mark keeps its brand colours',
  ],
  [
    'src/registry/components/signature-pad/signature-pad.tsx',
    'ink colours are exported into the signature image',
  ],
  [
    'src/registry/components/color-picker/color-picker.tsx',
    'a colour picker edits literal colours',
  ],
  ['src/site/brand/tokens.ts', 'parses token values to compute contrast'],
  [
    'src/app/opengraph-image.tsx',
    'rendered by the image generator, which cannot read CSS variables',
  ],
  ['src/site/og.tsx', 'rendered by the image generator, which cannot read CSS variables'],
])

const LENGTH = String.raw`-?\d*\.?\d+(?:px|rem)`
const rules = [
  [
    'colour literal',
    /(?<![a-zA-Z0-9&-])#[0-9a-fA-F]{3,8}(?![a-zA-Z0-9-])|(?<![a-zA-Z0-9-])(?:rgba?|hsla?|oklch|oklab|lab|lch)\(\s*[\d.]/g,
  ],
  [
    'palette colour',
    /\b(?:bg|text|border|fill|stroke|ring|outline|from|via|to|decoration|shadow)-(?:black|white|(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\d{2,3})\b/g,
  ],
  ['font size', new RegExp(String.raw`\btext-\[(?:length:)?${LENGTH}\]`, 'g')],
  ['radius', new RegExp(String.raw`\brounded(?:-[a-z]{1,2})?-\[(?:${LENGTH}|\d+%)\]`, 'g')],
  [
    'line height',
    new RegExp(String.raw`\b(?:leading-|text-[a-z0-9-]+\/)\[(?:\d*\.?\d+|${LENGTH})\]`, 'g'),
  ],
  ['letter spacing', /\btracking-\[-?\d*\.?\d+(?:em|px)\]/g],
  ['font stack', /\bfont-\[(?!inherit\])[^\]]+\]/g],
  ['duration', /\b(?:duration|delay)-\[\d*\.?\d+m?s\]|\b(?:duration|delay)-\d{2,4}\b/g],
  [
    'easing',
    /\bease-\[cubic-bezier|(?<![\w-])ease-(?:in|out|in-out)(?![\w-])|cubic-bezier\(\s*[\d.]/g,
  ],
  ['dead focus ring', /var\(--focus-ring\)/g],
]

const files = []
const walk = (dir) => {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) walk(full)
    else if (/\.(tsx?|css)$/.test(entry.name) && !entry.name.endsWith('.d.ts')) files.push(full)
  }
}
for (const root of roots) {
  if (fs.statSync(root).isDirectory()) walk(root)
  else files.push(root)
}

/** Mask gradients only use alpha, so black and transparent there are not colours. */
const inMask = (line, at) => {
  const start = Math.max(...[' ', '"', "'", '`'].map((c) => line.lastIndexOf(c, at))) + 1
  return line.slice(start, at).includes('mask') || /mask\w*['"]?\s*:/i.test(line)
}

let count = 0
for (const file of files) {
  if (ALLOW.has(file)) continue
  const lines = fs.readFileSync(file, 'utf8').split('\n')
  lines.forEach((line, index) => {
    const trimmed = line.trim()
    if (/^(\/\/|\*|\/\*)/.test(trimmed)) return
    if (line.includes('tokens-allow:') || lines[index - 1]?.includes('tokens-allow:')) return
    for (const [name, pattern] of rules) {
      for (const match of line.matchAll(pattern)) {
        if (name === 'colour literal' && inMask(line, match.index)) continue
        count++
        console.log(`${file}:${index + 1}  ${name}  ${match[0]}`)
      }
    }
  })
}
if (count) {
  console.error(
    `\n${count} hand-written values that have a token. Use the token utility, or mark a real exception with "tokens-allow: <reason>".`,
  )
  process.exit(1)
}
console.log(`tokens audit: ${files.length} files clean`)
