/**
 * The Tiles chart style: data drawn as solid blocks with soft corners. A single measure takes its
 * colour from its value, along a ramp from cool to warm, and the item being read turns to ink. On
 * the `flood` surface the chart is a card of its own in the colour of the value being read, with
 * the data in white. Every Iris UI chart in this style draws with these pieces, so they read as one
 * family.
 *
 * Draw with tokens and both surfaces work from the same markup: `rampColor` for data, `--on-ramp`
 * for text on it, `--ink` for the item being read and `--surface` for text on that.
 */
import { motion } from 'motion/react'
import type { MotionValue } from 'motion/react'
import type { CSSProperties } from 'react'

/** `plain` draws on whatever is behind the chart; `flood` makes the chart a coloured card. */
export type ChartSurface = 'plain' | 'flood'

/** The corner radius of a tile, in pixels. Narrow and short tiles take less. */
export const TILE_RADIUS = 9
/** The gap between neighbouring tiles, in pixels. */
export const TILE_GAP = 4

/** The series hues in the order charts assign them. */
export const SERIES_HUES = [
  'var(--series-1)',
  'var(--series-2)',
  'var(--series-3)',
  'var(--series-4)',
] as const

/** Verdict hues: good, needs improvement, poor. */
export const VERDICT_HUES = {
  good: 'var(--green)',
  warning: 'var(--orange)',
  danger: 'var(--red)',
  neutral: 'var(--accent)',
} as const

const f = (value: number) => value.toFixed(2)

/** The radius a tile of this size takes, so slivers stay blocks rather than turning into pills. */
export const tileRadius = (w: number, h: number, radius = TILE_RADIUS) =>
  Math.max(0, Math.min(radius, w * 0.3, h / 2))

/** A block with four soft corners. */
export function tilePath(x: number, y: number, w: number, h: number, radius = TILE_RADIUS) {
  if (w <= 0 || h <= 0.01) return `M${f(x)} ${f(y)}`
  const r = tileRadius(w, h, radius)
  const corner = (dx: number, dy: number) => `a${f(r)} ${f(r)} 0 0 1 ${f(dx)} ${f(dy)}`
  return `M${f(x)} ${f(y + r)}${corner(r, -r)}H${f(x + w - r)}${corner(r, r)}V${f(y + h - r)}${corner(-r, r)}H${f(x + r)}${corner(-r, -r)}Z`
}

/** Whether every text fits across a tile of this width, set semibold at 13px. */
export const labelsFit = (texts: readonly string[], width: number) =>
  Math.max(0, ...texts.map((text) => text.length)) * 7.8 + 6 <= width

/** The values the ramp runs between. */
export interface RampDomain {
  low: number
  high: number
}

/**
 * The ramp's ends for a set of values: their lowest and highest. Values that barely differ would
 * otherwise span every colour, so the domain is never narrower than half the largest value, and a
 * flat series sits in the middle of the ramp.
 */
export function rampDomain(values: readonly number[]): RampDomain {
  if (!values.length) return { low: 0, high: 1 }
  const low = Math.min(...values),
    high = Math.max(...values)
  const span = Math.max(high - low, Math.max(Math.abs(low), Math.abs(high)) / 2) || 1
  const middle = (low + high) / 2
  return { low: middle - span / 2, high: middle + span / 2 }
}

/** Where a value falls on the ramp, from 0 (cool) to 1 (warm). */
export const rampShare = (value: number, { low, high }: RampDomain) =>
  Math.min(1, Math.max(0, (value - low) / (high - low || 1)))

function mix(name: 'ramp' | 'flood', share: number) {
  const [from, to, part] =
    share < 0.5 ? ['low', 'mid', share * 200] : ['mid', 'high', (share - 0.5) * 200]
  return `color-mix(in oklch, var(--${name}-${to}) ${part.toFixed(1)}%, var(--${name}-${from}))`
}

/** The ramp's colour at a share from 0 to 1. Text on it takes `--on-ramp`. */
export const rampColor = (share: number) => mix('ramp', share)

const RAMP_STOPS = Array.from({ length: 11 }, (_, at) => at / 10)

/** The whole ramp as a CSS background, for a legend swatch or a track. */
export const RAMP_BACKGROUND = `linear-gradient(to right, ${RAMP_STOPS.map(rampColor).join(', ')})`

/**
 * The ramp as an SVG gradient mapped to a value axis: `low` and `high` are the positions, in the
 * plot's own pixels, of the ramp's two ends, or motion values that carry them. Runs bottom to top,
 * or left to right with `across`. Place it in `<defs>`; anything filled or stroked with it takes
 * the colour of the value it reaches.
 */
export function RampGradient({
  id,
  low,
  high,
  across = false,
}: {
  id: string
  low: number | MotionValue<number>
  high: number | MotionValue<number>
  across?: boolean
}) {
  const span = across ? { x1: low, x2: high, y1: 0, y2: 0 } : { x1: 0, x2: 0, y1: low, y2: high }
  return (
    <motion.linearGradient id={id} gradientUnits="userSpaceOnUse" {...span}>
      {RAMP_STOPS.map((share) => (
        <stop key={share} offset={share} style={{ stopColor: rampColor(share) }} />
      ))}
    </motion.linearGradient>
  )
}

const white = (percent: number) => `color-mix(in srgb, var(--on-flood) ${percent}%, transparent)`

/** White over the card's own colour, without letting anything behind it show. */
const solidWhite = (percent: number) =>
  `color-mix(in srgb, var(--on-flood) ${percent}%, var(--surface))`
/** A resting tile: solid, so gridlines and reference lines pass behind it. */
const FLOOD_TILE = solidWhite(17)

/**
 * The classes of a chart that is its own coloured card. Pair them with `floodStyle`. The colour
 * eases as the reading moves, and changes at once with reduced motion.
 */
export const FLOOD_CARD =
  'rounded-card bg-surface p-5 text-ink transition-colors duration-standard ease-standard motion-reduce:transition-none'

/**
 * Turns the card to the ramp's colour at `share`, the value being read, and points the ink, line,
 * series and status tokens inside it at white, so whatever the chart draws with tokens reads on it.
 * Text on a resting tile stays at 4.5:1 or better.
 */
export const floodStyle = (share: number) =>
  ({
    '--surface': mix('flood', share),
    '--inset': white(12),
    '--hover': white(12),
    '--hover-2': white(17),
    '--field': white(12),
    '--ink': 'var(--on-flood)',
    '--ink-2': white(92),
    '--ink-3': white(80),
    '--line': white(20),
    '--line-soft': white(12),
    '--line-strong': white(40),
    '--accent': 'var(--on-flood)',
    '--accent-ink': 'var(--on-flood)',
    '--accent-tint': white(17),
    '--on-accent': 'var(--surface)',
    '--focus-outline': 'var(--on-flood)',
    '--shadow-hairline': '0 0 0 1px var(--line)',
    '--ramp-low': FLOOD_TILE,
    '--ramp-mid': FLOOD_TILE,
    '--ramp-high': FLOOD_TILE,
    '--on-ramp': 'var(--on-flood)',
    '--series-1': 'var(--on-flood)',
    '--series-2': solidWhite(62),
    '--series-3': solidWhite(42),
    '--series-4': solidWhite(27),
    '--green': 'var(--on-flood)',
    '--green-tint': white(17),
    '--orange': 'var(--on-flood)',
    '--orange-tint': white(17),
    '--red': 'var(--on-flood)',
    '--red-tint': white(17),
    '--on-status': 'var(--surface)',
  }) as CSSProperties

/** A tile's fill and the text that reads on it. */
export interface TilePaint {
  fill: string
  text: string
}

/**
 * A tile that is a strength of white, in percent, on the flood card. The faintest keep white text
 * and the rest take a deep tone of the card.
 */
export const floodTile = (strength: number): TilePaint => ({
  fill: solidWhite(Number(strength.toFixed(1))),
  text: strength < 25 ? 'var(--ink)' : 'color-mix(in oklab, var(--surface) 45%, black)',
})

/**
 * A tile whose colour is its reading, as in a heatmap: the ramp on a plain surface, strengths of
 * white on the flood card. Those step over the middle strengths, on which neither white nor dark
 * text would read.
 */
export const rampTile = (share: number, flood: boolean): TilePaint =>
  flood
    ? floodTile(share < 0.2 ? 14 + share * 20 : 34 + (share - 0.2) * 62)
    : { fill: rampColor(share), text: 'var(--on-ramp)' }

/**
 * The background of a label that crosses the end of its tile: `inside` up to `--fill` percent of
 * its width, ink past it. Clip it to the text and leave the text itself transparent.
 */
export const splitText = (inside: string) =>
  `linear-gradient(90deg, ${inside} calc(var(--fill) * 1%), var(--ink) calc(var(--fill) * 1%))`

type Point = readonly [number, number]

/** Straight segments through points. */
export const straightPath = (points: readonly Point[]) =>
  points.map(([x, y], at) => `${at ? 'L' : 'M'}${f(x)} ${f(y)}`).join('')

/**
 * A smooth path through points that never swings past them: monotone cubic interpolation
 * (Fritsch–Carlson). Tangents at a local peak or dip are flat, so a curve through data never
 * invents a value the data does not have.
 */
export function smoothPath(points: readonly Point[], move = true) {
  const n = points.length
  if (n === 0) return ''
  if (n === 1) return `${move ? 'M' : 'L'}${f(points[0]![0])} ${f(points[0]![1])}`
  const dx: number[] = [],
    slope: number[] = []
  for (let i = 0; i < n - 1; i++) {
    const h = points[i + 1]![0] - points[i]![0]
    dx.push(h)
    slope.push(h === 0 ? 0 : (points[i + 1]![1] - points[i]![1]) / h)
  }
  const tangent: number[] = [slope[0]!]
  for (let i = 1; i < n - 1; i++) {
    const a = slope[i - 1]!,
      b = slope[i]!
    tangent.push(
      a * b <= 0
        ? 0
        : (3 * (dx[i - 1]! + dx[i]!)) /
            ((2 * dx[i]! + dx[i - 1]!) / a + (dx[i]! + 2 * dx[i - 1]!) / b),
    )
  }
  tangent.push(slope[n - 2]!)
  let d = `${move ? 'M' : 'L'}${f(points[0]![0])} ${f(points[0]![1])}`
  for (let i = 0; i < n - 1; i++) {
    const [x0, y0] = points[i]!,
      [x1, y1] = points[i + 1]!
    const h = dx[i]! / 3
    d += `C${f(x0 + h)} ${f(y0 + tangent[i]! * h)} ${f(x1 - h)} ${f(y1 - tangent[i + 1]! * h)} ${f(x1)} ${f(y1)}`
  }
  return d
}
