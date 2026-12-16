/**
 * The Aurora chart style: data drawn as light. Lines are ribbons with a soft glow under a crisp
 * stroke, areas fade from their line into the surface, colour runs as gradients rather than flat
 * fills, and a faint wash of the chart's own hues lights the plot from below. Every Iris UI chart
 * in this style draws with these pieces, so they read as one family.
 */
import type { CSSProperties } from 'react'

/** The blur behind a glowing stroke, in pixels, and how strongly it shows. */
export const GLOW_BLUR = 6
export const GLOW_OPACITY = 0.55

/** The series hues in the order Aurora sweeps them along a gradient. */
export const AURORA_HUES = ['var(--series-1)', 'var(--series-4)', 'var(--series-2)'] as const
/** Verdict hues: good, needs improvement, poor. */
export const VERDICT_HUES = {
  good: 'var(--green)',
  warning: 'var(--orange)',
  danger: 'var(--red)',
  neutral: 'var(--accent)',
} as const

type Point = readonly [number, number]

/**
 * A smooth path through points that never swings past them: monotone cubic interpolation
 * (Fritsch–Carlson). Tangents at a local peak or dip are flat, so a curve through data never
 * invents a value the data does not have.
 */
export function smoothPath(points: readonly Point[], move = true) {
  const n = points.length
  const f = (v: number) => v.toFixed(2)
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

/**
 * A blur filter for the glow under a stroke. Place it in `<defs>`.
 *
 * The filter region follows the bounding box of what it blurs, and a perfectly level line has a box
 * with no height, so its glow would vanish. Put the glowing stroke in a group with an unfilled rect
 * the size of the plot: the rect gives the region its height and draws nothing.
 */
export function GlowFilter({ id, blur = GLOW_BLUR }: { id: string; blur?: number }) {
  return (
    <filter id={id} x="-20%" y="-40%" width="140%" height="180%">
      <feGaussianBlur stdDeviation={blur} />
    </filter>
  )
}

/**
 * The column of light behind the item under the pointer or keyboard: ink that brightens toward the
 * middle and fades out at both ends. Place it in `<defs>` and fill a narrow rect with it.
 */
export function BeamGradient({ id, peak = 0.07 }: { id: string; peak?: number }) {
  return (
    <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="var(--ink)" stopOpacity={0} />
      <stop offset="0.5" stopColor="var(--ink)" stopOpacity={peak} />
      <stop offset="1" stopColor="var(--ink)" stopOpacity={0} />
    </linearGradient>
  )
}

/**
 * A horizontal gradient that sweeps hues across the plot. `stops` are colours, spread evenly, or
 * `[offset, colour]` pairs with offsets from 0 to 1.
 *
 * By default the sweep spans the box of whatever it paints. A stroke that can run perfectly level
 * has a box with no height, and a gradient on it paints nothing: pass `width`, the plot width in
 * user units, to sweep across the plot instead.
 */
export function SweepGradient({
  id,
  stops,
  vertical = false,
  width,
}: {
  id: string
  stops: ReadonlyArray<string | readonly [number, string]>
  vertical?: boolean
  width?: number
}) {
  const span =
    width === undefined
      ? { x1: 0, y1: 0, x2: vertical ? 0 : 1, y2: vertical ? 1 : 0 }
      : { gradientUnits: 'userSpaceOnUse' as const, x1: 0, y1: 0, x2: width, y2: 0 }
  return (
    <linearGradient id={id} {...span}>
      {stops.map((stop, at) => {
        const [offset, color] =
          typeof stop === 'string' ? [stops.length > 1 ? at / (stops.length - 1) : 0, stop] : stop
        return <stop key={at} offset={offset} stopColor={color} />
      })}
    </linearGradient>
  )
}

/**
 * A mask that fades what it covers from `from` opacity at the top to nothing at the bottom, so an
 * area lit by its line dissolves into the surface. Place it in `<defs>`; size it in user units.
 */
export function FadeMask({
  id,
  width,
  height,
  from = 0.85,
  to = 0,
}: {
  id: string
  width: number | string
  height: number
  from?: number
  to?: number
}) {
  return (
    <>
      <linearGradient id={`${id}-g`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="white" stopOpacity={from} />
        <stop offset="1" stopColor="white" stopOpacity={to} />
      </linearGradient>
      <mask id={id} maskUnits="userSpaceOnUse">
        <rect x={0} y={0} width={width} height={height} fill={`url(#${id}-g)`} />
      </mask>
    </>
  )
}

/**
 * A faint wash of the chart's hues from below, like light reflected off the plot. Sits behind the
 * chart, inside a positioned parent that clips it.
 */
export function AmbientLight({ hues, className }: { hues: readonly string[]; className?: string }) {
  const layers = hues
    .map((hue, at) => {
      const x = hues.length > 1 ? 15 + (70 * at) / (hues.length - 1) : 50
      return `radial-gradient(42% 70% at ${x}% 100%, color-mix(in oklab, ${hue} 16%, transparent), transparent 72%)`
    })
    .join(', ')
  const style: CSSProperties = { backgroundImage: layers, filter: 'blur(24px)' }
  // The blur spreads past its box, so an outer layer clips it to the chart.
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden ${className ?? ''}`}
    >
      <div className="absolute inset-x-0 bottom-0 h-[70%]" style={style} />
    </div>
  )
}
