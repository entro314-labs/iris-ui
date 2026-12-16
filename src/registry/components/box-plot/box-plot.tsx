'use client'

import { motion, useInView, useReducedMotion } from 'motion/react'
import { useId, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import type { KeyboardEvent } from 'react'

import { AURORA_HUES, AmbientLight, GlowFilter, GLOW_OPACITY } from '@/lib/aurora'
import { motionTokens } from '@/lib/motion-tokens'
import { cn } from '@/lib/utils'

export interface BoxPlotGroup {
  /** Stable identity; a group that keeps its key morphs to its new spread. */
  key: string
  label: string
  /** Raw samples. */
  values: number[]
  /** Any CSS color. Defaults to the Aurora hues, in turn. */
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
  /** Draws every value as a faint dot behind the shape. */
  showPoints?: boolean
  /** Orders groups by their median, highest first. */
  sortByMedian?: boolean
  scale?: 'linear' | 'log'
  locale?: string
  formatValue?: (value: number) => string
  labels?: Partial<BoxPlotLabels>
  className?: string
}

const { spring, duration, stagger } = motionTokens
const ROW = 50,
  SHAPE = 36,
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
  className,
}: BoxPlotProps) {
  const labels = { ...DEFAULT_LABELS, ...labelsProp }
  const reduced = useReducedMotionSafe()
  const id = useId()
  // SVG ids are referenced from url(#…), so they keep to letters, digits and dashes.
  const uid = `bp${id.replace(/[^a-zA-Z0-9_-]/g, '')}`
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

  /**
   * One outline for both shapes, sampled at the same points so the box morphs into the violin and
   * back: in box view it is full height between the quartiles and flat elsewhere, in violin view it
   * follows the density between the whiskers' ends.
   */
  const outline = (s: (typeof stats)[number], mid: number) => {
    const from = s.sorted[0] ?? 0,
      to = s.sorted.at(-1) ?? 1
    const dens = density(s.sorted, from, to, map)
    const half = SHAPE / 2
    // The box samples its own span, the quartiles, at full height; the violin samples the whole range.
    const [a, b] = view === 'box' ? [s.q1, s.q3] : [from, to]
    const pts = Array.from({ length: SAMPLES }, (_, i) => {
      const t = i / (SAMPLES - 1)
      const v = log ? 10 ** (map(a) + (map(b) - map(a)) * t) : a + (b - a) * t
      const hh = view === 'violin' ? (dens[i] ?? 0) * half : half * 0.78
      return { px: x(v), hh }
    })
    const f = (n: number) => n.toFixed(2)
    const topLine = pts.map((p, i) => `${i ? 'L' : 'M'}${f(p.px)} ${f(mid - p.hh)}`).join('')
    const bottomLine = pts
      .toReversed()
      .map((p) => `L${f(p.px)} ${f(mid + p.hh)}`)
      .join('')
    return `${topLine}${bottomLine}Z`
  }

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
  const height = stats.length * ROW
  const step = reduced ? 0 : Math.min(stagger.line, 0.36 / Math.max(1, stats.length))
  const shapeTransition = reduced ? { duration: 0 } : spring.morph
  // Points scatter in a fixed pattern from the value itself, so they never jump between renders.
  const jitter = (v: number, at: number) => {
    const n = Math.sin(v * 12.9898 + at * 78.233) * 43_758.5453
    return (n - Math.floor(n) - 0.5) * (SHAPE * 0.7)
  }

  return (
    <figure
      ref={rootRef}
      className={cn('m-0 grid min-w-0 grid-cols-[minmax(0,1fr)] gap-3 text-ink', className)}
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
          {active !== null && stats[active] ? describe(stats[active]) : null}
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
                view === v ? 'bg-surface text-ink shadow-resting' : 'text-ink-2 hover:text-ink',
              )}
            >
              {labels[v]}
            </button>
          ))}
        </div>
      </div>

      <div className="relative isolate grid min-w-0 grid-cols-[fit-content(30%)_minmax(0,1fr)_auto] gap-x-3">
        <AmbientLight
          hues={stats.map((st, at) => st.group.color ?? AURORA_HUES[at % AURORA_HUES.length]!)}
          className="-z-1"
        />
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
            <defs>
              <GlowFilter id={`${uid}-glow`} blur={4} />
            </defs>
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
              const color = s.group.color ?? AURORA_HUES[at % AURORA_HUES.length]!
              const dim = active !== null && active !== at
              return (
                <motion.g
                  key={s.group.key}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: shown ? (dim ? 0.38 : 1) : 0 }}
                  transition={
                    reduced
                      ? { duration: 0 }
                      : { duration: duration.standard, delay: shown && !dim ? at * step : 0 }
                  }
                >
                  {showPoints &&
                    s.sorted.map((v, i) => (
                      <circle
                        key={i}
                        cx={x(v)}
                        cy={mid + jitter(v, i)}
                        r={1.6}
                        style={{ fill: `color-mix(in oklab, ${color} 45%, transparent)` }}
                      />
                    ))}
                  {/* Whiskers, drawn in both views; the violin's outline already runs to the extremes. */}
                  <motion.line
                    y1={mid}
                    y2={mid}
                    className="stroke-ink-2 stroke-1"
                    initial={false}
                    animate={{ x1: x(s.low), x2: x(s.high), opacity: view === 'box' ? 1 : 0.5 }}
                    transition={shapeTransition}
                  />
                  {[s.low, s.high].map((v, i) => (
                    <motion.line
                      key={i}
                      y1={mid - 6}
                      y2={mid + 6}
                      className="stroke-ink-2 stroke-1"
                      initial={false}
                      animate={{ x1: x(v), x2: x(v), opacity: view === 'box' ? 1 : 0 }}
                      transition={shapeTransition}
                    />
                  ))}
                  {/* The shape is light: densest along its middle, fading to its edges, with a glow on its outline. */}
                  <defs>
                    <linearGradient
                      id={`${uid}-f${at}`}
                      gradientUnits="userSpaceOnUse"
                      x1={0}
                      x2={0}
                      y1={mid - SHAPE / 2}
                      y2={mid + SHAPE / 2}
                    >
                      <stop offset={0} style={{ stopColor: color }} stopOpacity={0.12} />
                      <stop offset={0.5} style={{ stopColor: color }} stopOpacity={0.62} />
                      <stop offset={1} style={{ stopColor: color }} stopOpacity={0.12} />
                    </linearGradient>
                  </defs>
                  <motion.path
                    fill="none"
                    style={{ stroke: color }}
                    strokeWidth={5}
                    filter={`url(#${uid}-glow)`}
                    opacity={GLOW_OPACITY}
                    initial={false}
                    animate={{ d: outline(s, mid) }}
                    transition={shapeTransition}
                  />
                  <motion.path
                    fill={`url(#${uid}-f${at})`}
                    style={{ stroke: color }}
                    strokeWidth={1.25}
                    initial={false}
                    animate={{ d: outline(s, mid) }}
                    transition={shapeTransition}
                  />
                  <motion.line
                    y1={mid - SHAPE * 0.39}
                    y2={mid + SHAPE * 0.39}
                    strokeWidth={2.5}
                    strokeLinecap="round"
                    style={{ stroke: color }}
                    initial={false}
                    animate={{ x1: x(s.median), x2: x(s.median) }}
                    transition={shapeTransition}
                  />
                  {!showPoints &&
                    s.outliers.map((v, i) => (
                      <circle
                        key={i}
                        cx={x(v)}
                        cy={mid}
                        r={2.5}
                        className="fill-surface stroke-1"
                        style={{ stroke: color }}
                      />
                    ))}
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
