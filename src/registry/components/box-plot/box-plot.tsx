'use client'

import { motion, useInView, useReducedMotion } from 'motion/react'
import { useId, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import type { KeyboardEvent } from 'react'

import { motionTokens } from '@/lib/motion-tokens'
import { FLOOD_CARD, SERIES_HUES, floodStyle, rampDomain, rampShare, tileRadius } from '@/lib/tiles'
import type { ChartSurface } from '@/lib/tiles'
import { cn } from '@/lib/utils'

export interface BoxPlotGroup {
  /** Stable identity; a group that keeps its key morphs to its new spread. */
  key: string
  label: string
  /** Raw samples. */
  values: number[]
  /** Any CSS color. Defaults to the series hues, in turn. */
  color?: string
}

export type BoxPlotView = 'box' | 'violin'

/** The words the chart draws and reads out, for a language other than English. */
export interface BoxPlotLabels {
  box: string
  violin: string
  view: string
  median: string
  /** A group's readout. */
  summary: (s: {
    median: string
    q1: string
    q3: string
    low: string
    high: string
    n: string
    outliers: number
  }) => string
  explore: (label: string) => string
  columnGroup: string
}

const DEFAULT_LABELS: BoxPlotLabels = {
  box: 'Box',
  violin: 'Violin',
  view: 'Shape',
  median: 'Median',
  summary: ({ median, q1, q3, low, high, n, outliers }) =>
    `median ${median}, middle half ${q1} to ${q3}, range ${low} to ${high}, ${n} values${outliers ? `, ${outliers} outside the whiskers` : ''}`,
  explore: (label) => `${label}, explore each group`,
  columnGroup: 'Group',
}

/**
 * Use a box plot to compare the spread of one measure across groups, such as session length by
 * channel or load time by device: the median, the middle half and the outliers. The violin view
 * draws each group's whole shape, which shows two humps a box would hide.
 */
export interface BoxPlotProps {
  groups: BoxPlotGroup[]
  /** What is measured, such as "Session length by channel". Names the chart. */
  label: string
  unit?: string
  /** The shape, controlled. */
  view?: BoxPlotView
  /** The shape on first render, uncontrolled. */
  defaultView?: BoxPlotView
  onViewChange?: (view: BoxPlotView) => void
  /** Draws every value as a small dot in a tint of its group's colour, over the shape. */
  showPoints?: boolean
  /** Orders groups by their median, highest first. */
  sortByMedian?: boolean
  scale?: 'linear' | 'log'
  locale?: string
  formatValue?: (value: number) => string
  labels?: Partial<BoxPlotLabels>
  /** `flood` makes the chart a coloured card that takes the colour of the median being read. */
  surface?: ChartSurface
  className?: string
}

const { spring, duration, stagger } = motionTokens
const ROW = 50,
  SHAPE = 38,
  BOX = 30,
  SAMPLES = 48
const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value))

const subscribeNothing = () => () => {}
/**
 * Reduced motion is only known in the browser, so the first client render matches the server before
 * it takes effect.
 */
function useReducedMotionSafe() {
  const hydrated = useSyncExternalStore(
    subscribeNothing,
    () => true,
    () => false,
  )
  return !!useReducedMotion() && hydrated
}

function quantile(sorted: number[], q: number) {
  if (!sorted.length) return 0
  const at = (sorted.length - 1) * q,
    low = Math.floor(at),
    high = Math.ceil(at)
  return sorted[low]! + (sorted[high]! - sorted[low]!) * (at - low)
}

/**
 * The five-number summary with Tukey whiskers: the furthest values within 1.5 interquartile ranges
 * of the box. Values beyond are outliers.
 */
function summarize(values: number[]) {
  const sorted = values.filter(Number.isFinite).toSorted((a, b) => a - b)
  const q1 = quantile(sorted, 0.25),
    q3 = quantile(sorted, 0.75),
    iqr = q3 - q1
  const low = sorted.find((v) => v >= q1 - 1.5 * iqr) ?? q1
  const high = sorted.findLast((v) => v <= q3 + 1.5 * iqr) ?? q3
  return {
    sorted,
    q1,
    q3,
    median: quantile(sorted, 0.5),
    low,
    high,
    outliers: sorted.filter((v) => v < low || v > high),
  }
}

/**
 * Gaussian kernel density at evenly spaced points, with Silverman's rule-of-thumb bandwidth, scaled
 * so the widest point is 1. `map` puts values on the chart's scale first, so a log axis gets a
 * density of the logarithms.
 */
function density(sorted: number[], from: number, to: number, map: (v: number) => number) {
  const xs = sorted.map(map)
  const n = xs.length
  if (!n) return Array.from({ length: SAMPLES }, () => 0)
  const mean = xs.reduce((s, v) => s + v, 0) / n
  const sd = Math.sqrt(xs.reduce((s, v) => s + (v - mean) ** 2, 0) / Math.max(1, n - 1))
  const iqr = quantile(xs, 0.75) - quantile(xs, 0.25)
  const h = 0.9 * Math.min(sd || 1, iqr / 1.34 || sd || 1) * n ** -0.2 || 1
  const a = map(from),
    b = map(to)
  const ys = Array.from({ length: SAMPLES }, (_, i) => {
    const x = a + ((b - a) * i) / (SAMPLES - 1)
    let sum = 0
    for (const v of xs) sum += Math.exp(-0.5 * ((x - v) / h) ** 2)
    return sum
  })
  const peak = Math.max(...ys, 1e-9)
  return ys.map((y) => y / peak)
}

export function BoxPlot({
  groups,
  label,
  unit = '',
  view: viewProp,
  defaultView = 'violin',
  onViewChange,
  showPoints = false,
  sortByMedian = false,
  scale = 'linear',
  locale = 'en-US',
  formatValue,
  labels: labelsProp,
  surface = 'plain',
  className,
}: BoxPlotProps) {
  const labels = { ...DEFAULT_LABELS, ...labelsProp }
  const reduced = useReducedMotionSafe()
  const id = useId()
  const rootRef = useRef<HTMLElement>(null)
  const plotRef = useRef<HTMLDivElement>(null)
  const inView = useInView(rootRef, { once: true, amount: 0.3 })
  const shown = inView || reduced
  const [ownView, setOwnView] = useState<BoxPlotView>(defaultView)
  const view = viewProp ?? ownView
  const chooseView = (next: BoxPlotView) => {
    if (viewProp === undefined) setOwnView(next)
    onViewChange?.(next)
  }
  const format =
    formatValue ??
    ((value: number) =>
      new Intl.NumberFormat(locale, {
        maximumFractionDigits: Math.abs(value) >= 100 ? 0 : Math.abs(value) >= 10 ? 1 : 2,
      }).format(value))
  const compact = useMemo(
    () => new Intl.NumberFormat(locale, { notation: 'compact', maximumFractionDigits: 1 }),
    [locale],
  )
  const suffix = unit ? ` ${unit}` : ''
  const log = scale === 'log'
  const map = useMemo(
    () => (log ? (v: number) => Math.log10(Math.max(v, 1e-9)) : (v: number) => v),
    [log],
  )

  const stats = useMemo(() => {
    const list = groups.map((g) => ({ group: g, ...summarize(g.values) }))
    return sortByMedian ? list.toSorted((a, b) => b.median - a.median) : list
  }, [groups, sortByMedian])
  const lowAll = Math.min(...stats.map((s) => s.sorted[0] ?? 0))
  const highAll = Math.max(...stats.map((s) => s.sorted.at(-1) ?? 1))
  const domain = useMemo<[number, number]>(
    () =>
      log
        ? [10 ** Math.floor(map(Math.max(lowAll, 1e-9))), 10 ** Math.ceil(map(highAll))]
        : [Math.min(0, lowAll), highAll + (highAll - Math.min(0, lowAll)) * 0.04],
    [log, map, lowAll, highAll],
  )
  const ticks = useMemo(() => {
    if (log) {
      const out: number[] = []
      for (let e = Math.round(map(domain[0])); e <= Math.round(map(domain[1])); e++)
        out.push(10 ** e)
      return out
    }
    const span = domain[1] - domain[0] || 1
    const raw = span / 4,
      mag = 10 ** Math.floor(Math.log10(raw))
    const step = ([1, 2, 5, 10].find((f) => f * mag >= raw) ?? 10) * mag
    const out: number[] = []
    for (let t = Math.ceil(domain[0] / step) * step; t <= domain[1]; t += step)
      out.push(Number(t.toPrecision(12)))
    return out
  }, [domain, log, map])

  const [width, setWidth] = useState(0)
  useLayoutEffect(() => {
    const node = plotRef.current
    if (!node) return
    setWidth(node.clientWidth)
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(() => setWidth(node.clientWidth))
    observer.observe(node)
    return () => observer.disconnect()
  }, [])
  const x = (v: number) =>
    clamp((map(v) - map(domain[0])) / Math.max(1e-9, map(domain[1]) - map(domain[0])), 0, 1) * width

  /** Half the violin's height at a value. */
  const reachOf = (s: (typeof stats)[number]) => {
    const from = map(s.sorted[0] ?? 0),
      to = map(s.sorted.at(-1) ?? 1)
    const dens = density(s.sorted, s.sorted[0] ?? 0, s.sorted.at(-1) ?? 1, map)
    return (v: number) => {
      const at = Math.round(((map(v) - from) / Math.max(1e-9, to - from)) * (SAMPLES - 1))
      return ((dens[at] ?? 0) * SHAPE) / 2
    }
  }

  /**
   * One outline for both shapes, with as many points in each, so the box morphs into the violin and
   * back: in box view it is a tile between the quartiles, in violin view it follows the density
   * between the lowest and the highest value.
   */
  const outline = (s: (typeof stats)[number], mid: number) => {
    const from = s.sorted[0] ?? 0,
      to = s.sorted.at(-1) ?? 1
    const reach = reachOf(s)
    const left = x(s.q1),
      size = Math.max(4, x(s.q3) - left)
    const corner = tileRadius(size, BOX)
    const pts = Array.from({ length: SAMPLES }, (_, i) => {
      const t = i / (SAMPLES - 1)
      if (view === 'violin') {
        const v = log ? 10 ** (map(from) + (map(to) - map(from)) * t) : from + (to - from) * t
        return { px: x(v), hh: reach(v) }
      }
      // The points crowd toward the ends, where they draw the corners.
      const along = ((1 - Math.cos(Math.PI * t)) / 2) * size
      const short = corner - Math.min(corner, along, size - along)
      return { px: left + along, hh: BOX / 2 - corner + Math.sqrt(corner ** 2 - short ** 2) }
    })
    const f = (n: number) => n.toFixed(2)
    const topLine = pts.map((p, i) => `${i ? 'L' : 'M'}${f(p.px)} ${f(mid - p.hh)}`).join('')
    const bottomLine = pts
      .toReversed()
      .map((p) => `L${f(p.px)} ${f(mid + p.hh)}`)
      .join('')
    return `${topLine}${bottomLine}Z`
  }
  /** Both whiskers as one path: a cap at each end and a line from it to the box. */
  const whiskers = (s: (typeof stats)[number], mid: number) =>
    [
      [s.low, s.q1],
      [s.high, s.q3],
    ]
      .map(([end, box]) => {
        const at = x(end!).toFixed(2)
        return `M${at} ${mid - 7}V${mid + 7}M${at} ${mid}H${x(box!).toFixed(2)}`
      })
      .join('')

  const [cursor, setCursor] = useState<number | null>(null)
  const [pointed, setPointed] = useState<number | null>(null)
  const active = pointed ?? cursor
  const describe = (s: (typeof stats)[number]) =>
    `${s.group.label}: ${labels.summary({
      median: `${format(s.median)}${suffix}`,
      q1: format(s.q1),
      q3: format(s.q3),
      low: format(s.low),
      high: format(s.high),
      n: compact.format(s.sorted.length),
      outliers: s.outliers.length,
    })}`
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const last = stats.length - 1
    const from = cursor ?? -1
    const moves: Partial<Record<string, number>> = {
      ArrowDown: from + 1,
      ArrowRight: from + 1,
      ArrowUp: from - 1,
      ArrowLeft: from - 1,
      Home: 0,
      End: last,
    }
    const next = moves[event.key]
    if (event.key === 'Escape') {
      event.preventDefault()
      setCursor(null)
    } else if (next !== undefined && last >= 0) {
      event.preventDefault()
      setCursor(clamp(next, 0, last))
    }
  }
  const flood = surface === 'flood'
  const medians = stats.map((s) => s.median)
  const read = active === null ? undefined : stats[active]
  const height = stats.length * ROW
  const step = reduced ? 0 : Math.min(stagger.line, 0.36 / Math.max(1, stats.length))
  const shapeTransition = reduced ? { duration: 0 } : spring.morph
  // Points scatter in a fixed pattern from the value itself, so they never jump between renders. It
  // runs from -0.85 to 0.85 of the shape's half height, so in a violin they stay inside it.
  const jitter = (v: number, at: number) => {
    const n = Math.sin(v * 12.9898 + at * 78.233) * 43_758.5453
    return (n - Math.floor(n) - 0.5) * 1.7
  }
  return (
    <figure
      ref={rootRef}
      className={cn(
        'm-0 grid min-w-0 grid-cols-[minmax(0,1fr)] gap-3 text-ink',
        flood && FLOOD_CARD,
        className,
      )}
      style={
        flood
          ? floodStyle(
              rampShare(
                read?.median ??
                  medians.reduce((sum, m) => sum + m, 0) / Math.max(1, medians.length),
                rampDomain(medians),
              ),
            )
          : undefined
      }
      aria-labelledby={`${id}-t`}
    >
      <figcaption id={`${id}-t`} className="sr-only">
        {label}
      </figcaption>
      <div className="flex items-center justify-between gap-3">
        <p
          className="m-0 min-h-[calc(1em*var(--leading-body))] min-w-0 truncate text-xs leading-body text-ink-2 tabular-nums"
          aria-hidden="true"
        >
          {read ? describe(read) : null}
        </p>
        <div
          role="group"
          aria-label={labels.view}
          className="flex flex-none gap-0.5 rounded-control bg-[color-mix(in_oklab,var(--ink)_5%,transparent)] p-0.5"
        >
          {(['box', 'violin'] as const).map((v) => (
            <button
              key={v}
              type="button"
              aria-pressed={view === v}
              onClick={() => chooseView(v)}
              className={cn(
                'rounded-[calc(var(--radius-control)-2px)] px-2.5 py-1 text-xs font-medium transition-colors duration-fast ease-standard outline-none focus-visible:outline-2 focus-visible:outline-accent',
                view === v
                  ? flood
                    ? 'bg-ink text-surface'
                    : 'bg-surface text-ink shadow-resting'
                  : 'text-ink-2 hover:text-ink',
              )}
            >
              {labels[v]}
            </button>
          ))}
        </div>
      </div>

      <div className="relative isolate grid min-w-0 grid-cols-[fit-content(30%)_minmax(0,1fr)_auto] gap-x-3">
        <div
          className="grid"
          style={{ gridTemplateRows: `repeat(${stats.length}, ${ROW}px)` }}
          aria-hidden="true"
        >
          {stats.map((s, at) => (
            <span
              key={s.group.key}
              className={cn(
                'flex min-w-0 items-center truncate text-sm',
                active === at ? 'font-medium text-ink' : 'text-ink-2',
              )}
            >
              {s.group.label}
            </span>
          ))}
        </div>
        <div
          ref={plotRef}
          className="relative min-w-0 rounded-control outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
          style={{ height }}
          role="slider"
          tabIndex={0}
          aria-label={labels.explore(label)}
          aria-orientation="vertical"
          aria-valuemin={Math.min(1, stats.length)}
          aria-valuemax={stats.length}
          aria-valuenow={(cursor ?? 0) + Math.min(1, stats.length)}
          aria-valuetext={cursor !== null && stats[cursor] ? describe(stats[cursor]) : label}
          onKeyDown={onKeyDown}
          onBlur={() => setCursor(null)}
          onPointerMove={(event) => {
            if (event.pointerType !== 'mouse') return
            const rect = event.currentTarget.getBoundingClientRect()
            setPointed(clamp(Math.floor((event.clientY - rect.top) / ROW), 0, stats.length - 1))
          }}
          onPointerLeave={() => setPointed(null)}
        >
          <svg className="block overflow-visible" width="100%" height={height} aria-hidden="true">
            {ticks.map((t) => (
              <line
                key={t}
                x1={Math.round(x(t)) + 0.5}
                x2={Math.round(x(t)) + 0.5}
                y1={0}
                y2={height}
                className="stroke-line stroke-1 [shape-rendering:crispEdges]"
              />
            ))}
            {stats.map((s, at) => {
              const mid = at * ROW + ROW / 2
              // Rows carry their names, so on the flood surface every group can be plain white.
              const color = flood
                ? 'var(--ink)'
                : (s.group.color ?? SERIES_HUES[at % SERIES_HUES.length]!)
              const wide = (view === 'box' ? x(s.q3) - x(s.q1) : x(s.high) - x(s.low)) > 10
              const reach = showPoints && view === 'violin' ? reachOf(s) : () => BOX / 2
              const dim = active !== null && active !== at
              return (
                <motion.g
                  key={s.group.key}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: shown ? (dim ? 0.35 : 1) : 0 }}
                  transition={
                    reduced
                      ? { duration: 0 }
                      : { duration: duration.standard, delay: shown && !dim ? at * step : 0 }
                  }
                >
                  {/* Outliers lie under the whiskers, so a crowd of them never hides a cap. */}
                  {!showPoints &&
                    s.outliers.map((v, i) => (
                      <circle
                        key={i}
                        cx={x(v)}
                        cy={mid}
                        r={4}
                        className="stroke-surface stroke-[1.5px]"
                        style={{ fill: color }}
                      />
                    ))}
                  <motion.path
                    className="fill-none stroke-3 [stroke-linecap:round]"
                    style={{ stroke: color }}
                    initial={false}
                    animate={{ d: whiskers(s, mid), opacity: view === 'box' ? 1 : 0 }}
                    transition={shapeTransition}
                  />
                  {/* The stroke keeps a violin's thin tail in sight. */}
                  <motion.path
                    className="[stroke-linejoin:round]"
                    style={{ fill: color, stroke: color }}
                    initial={false}
                    animate={{ d: outline(s, mid), strokeWidth: view === 'box' ? 0 : 2 }}
                    transition={shapeTransition}
                  />
                  {showPoints &&
                    s.sorted.map((v, i) => (
                      <circle
                        key={i}
                        cx={x(v)}
                        r={1.6}
                        className="transition-[cy] duration-considered ease-standard motion-reduce:transition-none"
                        style={{
                          cy: mid + jitter(v, i) * reach(v),
                          fill: `color-mix(in oklab, ${color} 45%, var(--surface))`,
                        }}
                      />
                    ))}
                  {/* The median is a cut through the shape, left out where the cut would remove it all. */}
                  <motion.line
                    y1={mid - SHAPE / 2 - 1}
                    y2={mid + SHAPE / 2 + 1}
                    className="stroke-surface stroke-4 transition-[stroke] duration-standard ease-standard motion-reduce:transition-none"
                    initial={false}
                    animate={{ x1: x(s.median), x2: x(s.median), opacity: wide ? 1 : 0 }}
                    transition={shapeTransition}
                  />
                </motion.g>
              )
            })}
          </svg>
          <div className="pointer-events-none absolute inset-x-0 -bottom-6 h-5" aria-hidden="true">
            {ticks.map((t) => (
              <span
                key={t}
                className="absolute top-1 -translate-x-1/2 text-(length:--text-xs) leading-none text-ink-3 tabular-nums"
                style={{ left: x(t) }}
              >
                {compact.format(t)}
              </span>
            ))}
          </div>
        </div>
        <div
          className="grid"
          style={{ gridTemplateRows: `repeat(${stats.length}, ${ROW}px)` }}
          aria-hidden="true"
        >
          {stats.map((s, at) => (
            <span
              key={s.group.key}
              className={cn(
                'flex items-center justify-end text-xs whitespace-nowrap tabular-nums',
                active === at ? 'text-ink' : 'text-ink-3',
              )}
            >
              {format(s.median)}
              {suffix}
            </span>
          ))}
        </div>
      </div>
      <div className="h-4" aria-hidden="true" />

      <div className="sr-only">
        <table>
          <caption>{label}</caption>
          <thead>
            <tr>
              <th scope="col">{labels.columnGroup}</th>
              <th scope="col">{labels.median}</th>
            </tr>
          </thead>
          <tbody>
            {stats.map((s) => (
              <tr key={s.group.key}>
                <th scope="row">{s.group.label}</th>
                <td>{describe(s)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </figure>
  )
}

export default BoxPlot
