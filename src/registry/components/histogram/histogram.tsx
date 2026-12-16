'use client'

import { AnimatePresence, motion, useInView, useReducedMotion } from 'motion/react'
import { useId, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import type { KeyboardEvent, PointerEvent } from 'react'

import {
  AURORA_HUES,
  AmbientLight,
  FadeMask,
  GlowFilter,
  GLOW_OPACITY,
  SweepGradient,
  smoothPath,
} from '@/lib/aurora'
import { motionTokens } from '@/lib/motion-tokens'
import { cn } from '@/lib/utils'

/** A range of values with a verdict, such as "Good" up to 2,500 ms. Bands follow each other upward. */
export interface HistogramBand {
  /** The band's upper end; the last band may leave it out to run to the end. */
  to?: number
  label: string
  tone: 'good' | 'warning' | 'danger' | 'neutral'
}

/** A bin counted elsewhere, such as by the database. */
export interface HistogramBin {
  from: number
  to: number
  count: number
}

export type HistogramMarker = 'median' | 'mean' | 'p75' | 'p90' | 'p95' | 'p99'

/** The words the chart draws and reads out, for a language other than English. */
export interface HistogramLabels {
  marker: Record<HistogramMarker, string>
  /** The headline label while a bin is read. */
  inBin: string
  /** The share of all values in a bin: "12% of all". */
  ofAll: (percent: string) => string
  /** The share at or below a bin's upper end: "63% at or below". */
  atOrBelow: (percent: string) => string
  range: (from: string, to: string) => string
  explore: (label: string) => string
  columnRange: string
  columnCount: string
}

const DEFAULT_LABELS: HistogramLabels = {
  marker: { median: 'Median', mean: 'Mean', p75: 'p75', p90: 'p90', p95: 'p95', p99: 'p99' },
  inBin: 'In this range',
  ofAll: (percent) => `${percent} of all`,
  atOrBelow: (percent) => `${percent} at or below`,
  range: (from, to) => `${from} – ${to}`,
  explore: (label) => `${label}, explore by range`,
  columnRange: 'Range',
  columnCount: 'Count',
}

/**
 * Use a histogram for the spread of one measure, such as page load time, session length or days
 * active, where the median and the slow tail say more than an average.
 */
export interface HistogramProps {
  /** Raw samples. The chart bins them; give `bins` instead when they were counted elsewhere. */
  values?: number[]
  /** Bins counted elsewhere, in order. Markers then come from the bins, to within a bin's width. */
  bins?: HistogramBin[]
  /** What is measured, such as "Largest Contentful Paint". Names the chart. */
  label: string
  /** Unit after each value, such as "ms". */
  unit?: string
  /** How many bins to cut raw values into. Defaults to a width that suits their spread. */
  binCount?: number
  /** `log` spaces bins evenly by ratio, for heavily skewed measures such as durations. */
  scale?: 'linear' | 'log'
  /** Lines at these statistics, labelled above the plot. The first is the headline at rest. */
  markers?: HistogramMarker[]
  /** Ranges with a verdict, such as Core Web Vitals thresholds. Bars take their band's colour. */
  bands?: HistogramBand[]
  height?: number
  locale?: string
  formatValue?: (value: number) => string
  labels?: Partial<HistogramLabels>
  className?: string
}

const { spring, duration, ease } = motionTokens
const DEFAULT_MARKERS: HistogramMarker[] = ['median', 'p75']
const TOP = 26
const TONE_FILL: Record<HistogramBand['tone'], string> = {
  good: 'var(--green)',
  warning: 'var(--orange)',
  danger: 'var(--red)',
  neutral: 'var(--accent)',
}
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

/** The q-quantile of sorted values, interpolated between neighbours. */
function quantile(sorted: number[], q: number) {
  if (!sorted.length) return 0
  const at = (sorted.length - 1) * q,
    low = Math.floor(at),
    high = Math.ceil(at)
  return sorted[low]! + (sorted[high]! - sorted[low]!) * (at - low)
}

/** The q-quantile from binned counts, assuming values spread evenly within a bin. */
function binQuantile(bins: HistogramBin[], q: number) {
  const total = bins.reduce((s, b) => s + b.count, 0)
  let seen = 0
  for (const bin of bins) {
    if (seen + bin.count >= q * total && bin.count > 0)
      return bin.from + ((q * total - seen) / bin.count) * (bin.to - bin.from)
    seen += bin.count
  }
  return bins.at(-1)?.to ?? 0
}

/**
 * Cuts raw values into bins. Without a count, the bin width follows the Freedman–Diaconis rule
 * (twice the interquartile range over the cube root of the count), kept between 6 and 48 bins. On a
 * log scale the same happens to the logarithms, so each bin spans the same ratio.
 */
function binValues(values: number[], count: number | undefined, log: boolean): HistogramBin[] {
  const clean = values
    .filter((v) => Number.isFinite(v) && (!log || v > 0))
    .toSorted((a, b) => a - b)
  if (!clean.length) return []
  const map = log ? Math.log10 : (v: number) => v
  const unmap = log ? (v: number) => 10 ** v : (v: number) => v
  const mapped = clean.map(map)
  const low = mapped[0]!,
    high = mapped.at(-1)!
  if (high === low) return [{ from: clean[0]!, to: clean[0]! + 1, count: clean.length }]
  const iqr = quantile(mapped, 0.75) - quantile(mapped, 0.25)
  const auto = iqr > 0 ? Math.ceil((high - low) / ((2 * iqr) / Math.cbrt(mapped.length))) : 12
  const n = clamp(count ?? auto, 6, 48)
  const step = (high - low) / n
  const bins = Array.from({ length: n }, (_, i) => ({
    from: unmap(low + i * step),
    to: unmap(low + (i + 1) * step),
    count: 0,
  }))
  for (const v of mapped) bins[Math.min(n - 1, Math.floor((v - low) / step))]!.count++
  return bins
}

/**
 * Clean value-axis steps: the smallest of 1, 2, 3 or 5 per decade that covers the peak in four
 * rows.
 */
function ticksFor(max: number) {
  const safe = Math.max(max, 1)
  const magnitude = 10 ** Math.floor(Math.log10(safe / 4))
  for (const factor of [1, 2, 3, 5, 10]) {
    const step = factor * magnitude
    const rows = Math.ceil(safe / step)
    if (rows <= 4)
      return { top: rows * step, ticks: Array.from({ length: rows + 1 }, (_, r) => r * step) }
  }
  return { top: safe, ticks: [0, safe] }
}

export function Histogram({
  values,
  bins: binsProp,
  label,
  unit = '',
  binCount,
  scale = 'linear',
  markers = DEFAULT_MARKERS,
  bands,
  height = 200,
  locale = 'en-US',
  formatValue,
  labels: labelsProp,
  className,
}: HistogramProps) {
  const labels = {
    ...DEFAULT_LABELS,
    ...labelsProp,
    marker: { ...DEFAULT_LABELS.marker, ...labelsProp?.marker },
  }
  const reduced = useReducedMotionSafe()
  const id = useId()
  // SVG ids are referenced from url(#…), so they keep to letters, digits and dashes.
  const uid = `hg${id.replace(/[^a-zA-Z0-9_-]/g, '')}`
  const rootRef = useRef<HTMLElement>(null)
  const plotRef = useRef<HTMLDivElement>(null)
  const inView = useInView(rootRef, { once: true, amount: 0.3 })
  const shown = inView || reduced
  const grouped = useMemo(() => new Intl.NumberFormat(locale), [locale])
  const percent = useMemo(
    () => new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 1 }),
    [locale],
  )
  // By default a value keeps fewer decimals the larger it is: 2,457 ms, 12.4 s, 0.08.
  const format =
    formatValue ??
    ((value: number) =>
      new Intl.NumberFormat(locale, {
        maximumFractionDigits: Math.abs(value) >= 100 ? 0 : Math.abs(value) >= 10 ? 1 : 2,
      }).format(value))
  const suffix = unit ? ` ${unit}` : ''
  const log = scale === 'log'

  const bins = useMemo(
    () => binsProp ?? binValues(values ?? [], binCount, log),
    [binsProp, values, binCount, log],
  )
  const total = bins.reduce((s, b) => s + b.count, 0)
  const sorted = useMemo(
    () => (values ? values.filter(Number.isFinite).toSorted((a, b) => a - b) : null),
    [values],
  )
  const statistic = (marker: HistogramMarker) => {
    if (marker === 'mean')
      return sorted?.length
        ? sorted.reduce((s, v) => s + v, 0) / sorted.length
        : bins.reduce((s, b) => s + ((b.from + b.to) / 2) * b.count, 0) / Math.max(1, total)
    const q = marker === 'median' ? 0.5 : Number(marker.slice(1)) / 100
    return sorted?.length ? quantile(sorted, q) : binQuantile(bins, q)
  }
  const marks = markers.map((marker) => ({ marker, value: statistic(marker) }))
  const { top, ticks } = ticksFor(bins.reduce((m, b) => Math.max(m, b.count), 0))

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
  const first = bins[0]?.from ?? 0,
    lastEdge = bins.at(-1)?.to ?? 1
  const toX = (v: number) => {
    const a = log ? Math.log10(Math.max(first, 1e-9)) : first
    const b = log ? Math.log10(Math.max(lastEdge, 1e-9)) : lastEdge
    const t = ((log ? Math.log10(Math.max(v, 1e-9)) : v) - a) / Math.max(1e-9, b - a)
    return clamp(t, 0, 1) * width
  }
  // Five evenly spaced axis labels, in the chart's own scale: a log axis labels equal ratios.
  // Fewer labels in a narrow plot, so neighbours never run into each other.
  const axisTicks = (width > 520 ? [0, 0.25, 0.5, 0.75, 1] : [0, 0.5, 1]).map((t) =>
    log
      ? 10 **
        (Math.log10(Math.max(first, 1e-9)) +
          t * (Math.log10(Math.max(lastEdge, 1e-9)) - Math.log10(Math.max(first, 1e-9))))
      : first + t * (lastEdge - first),
  )
  const toY = (count: number) => height - (count / top) * (height - TOP)

  // The scrubber reads one bin at a time; at rest the headline reads the first marker.
  const [active, setActive] = useState<number | null>(null)
  const index = active === null ? null : Math.min(active, bins.length - 1)
  const reading = index === null ? null : bins[index]
  const cumulative = (at: number) => bins.slice(0, at + 1).reduce((s, b) => s + b.count, 0)
  const headline = marks[0]
  const pointAt = (clientX: number) => {
    const rect = plotRef.current?.getBoundingClientRect()
    if (!rect?.width || !bins.length) return null
    const x = clientX - rect.left
    const hit = bins.findIndex((bin) => x >= toX(bin.from) && x <= toX(bin.to))
    return hit === -1 ? (x < 0 ? 0 : bins.length - 1) : hit
  }
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const last = bins.length - 1
    if (last < 0) return
    const from = index ?? -1
    const moves: Partial<Record<string, number>> = {
      ArrowLeft: from - 1,
      ArrowDown: from - 1,
      ArrowRight: from + 1,
      ArrowUp: from + 1,
      Home: 0,
      End: last,
    }
    const next = moves[event.key]
    if (event.key === 'Escape') {
      event.preventDefault()
      setActive(null)
    } else if (next !== undefined) {
      event.preventDefault()
      setActive(clamp(next, 0, last))
    }
  }

  const rangeText = (bin: HistogramBin) =>
    labels.range(format(bin.from), `${format(bin.to)}${suffix}`)
  const valueText = reading
    ? `${rangeText(reading)}: ${grouped.format(reading.count)}, ${labels.ofAll(percent.format(reading.count / Math.max(1, total)))}`
    : headline
      ? `${labels.marker[headline.marker]} ${format(headline.value)}${suffix}`
      : label
  // The distribution as one smooth form through the bins' middles, closed to the baseline at both
  // ends. Its hues sweep across the verdict bands, or across the Aurora hues without bands.
  const crest = bins.map((bin) => [(toX(bin.from) + toX(bin.to)) / 2, toY(bin.count)] as const)
  const outline = crest.length
    ? `M0 ${height}L${toX(first).toFixed(2)} ${height}L${crest[0]![0].toFixed(2)} ${crest[0]![1].toFixed(2)}${smoothPath(crest, false)}L${toX(lastEdge).toFixed(2)} ${height}`
    : ''
  const flat = crest.length
    ? `M0 ${height}L${toX(first).toFixed(2)} ${height}L${crest[0]![0].toFixed(2)} ${height}${smoothPath(
        crest.map(([cx]) => [cx, height] as const),
        false,
      )}L${toX(lastEdge).toFixed(2)} ${height}`
    : ''
  const sweep: Array<readonly [number, string]> = bands?.length
    ? bands.flatMap((band, at) => {
        const from = at === 0 ? first : (bands[at - 1]?.to ?? first)
        const to = band.to ?? lastEdge
        const a = clamp(toX(from) / Math.max(1, width), 0, 1),
          b = clamp(toX(to) / Math.max(1, width), 0, 1)
        // Each verdict holds its hue through the middle of its span and blends into the next at the edge.
        return [
          [a + (b - a) * 0.15, TONE_FILL[band.tone]],
          [b - (b - a) * 0.15, TONE_FILL[band.tone]],
        ] as const
      })
    : AURORA_HUES.map((hue, at) => [at / (AURORA_HUES.length - 1), hue] as const)
  // Where a marker meets the form: between the two bin middles around it.
  const curveY = (v: number) => {
    const x = toX(v)
    const after = crest.findIndex(([cx]) => cx >= x)
    if (after <= 0) return crest[Math.max(0, after)]?.[1] ?? height
    const [x0, y0] = crest[after - 1]!,
      [x1, y1] = crest[after]!
    return y0 + ((y1 - y0) * (x - x0)) / Math.max(1e-9, x1 - x0)
  }

  return (
    <figure
      ref={rootRef}
      className={cn('m-0 grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4 text-ink', className)}
      aria-labelledby={`${id}-t`}
    >
      <figcaption id={`${id}-t`} className="sr-only">
        {label}
      </figcaption>
      {/* Headline: the first marker at rest, the read bin while scrubbing. */}
      <div className="grid min-w-0 gap-0.5" aria-hidden="true">
        <span className="text-sm leading-body text-ink-2">
          {reading ? labels.inBin : headline ? labels.marker[headline.marker] : label}
        </span>
        <span className="flex items-baseline gap-[6px] font-display text-3xl leading-display font-medium tracking-display tabular-nums">
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span
              key={reading ? `b${index}` : 'm'}
              initial={reduced ? { opacity: 0 } : { opacity: 0, y: '0.3em', filter: 'blur(4px)' }}
              animate={{
                opacity: 1,
                y: 0,
                filter: 'blur(0px)',
                transition: { duration: duration.standard, ease: [...ease.enter] },
              }}
              exit={{ opacity: 0, transition: { duration: duration.instant } }}
            >
              {reading ? grouped.format(reading.count) : headline ? format(headline.value) : '—'}
            </motion.span>
          </AnimatePresence>
          {!reading && unit && (
            <span className="font-body text-(length:--text-base) font-normal tracking-body text-ink-2">
              {unit}
            </span>
          )}
        </span>
        <span className="min-h-[calc(1em*var(--leading-body))] text-sm leading-body text-ink-3 tabular-nums">
          {reading
            ? `${rangeText(reading)} · ${labels.atOrBelow(percent.format(cumulative(index!) / Math.max(1, total)))}`
            : marks
                .slice(1)
                .map((m) => `${labels.marker[m.marker]} ${format(m.value)}${suffix}`)
                .join(' · ')}
        </span>
      </div>

      <div className="relative isolate grid min-w-0 grid-cols-[minmax(0,1fr)_44px] grid-rows-[auto_22px]">
        <AmbientLight
          hues={bands?.length ? bands.map((band) => TONE_FILL[band.tone]) : AURORA_HUES}
          className="-z-1"
        />
        <div ref={plotRef} className="relative min-w-0 [grid-area:1/1]" style={{ height }}>
          <svg className="block overflow-visible" width="100%" height={height} aria-hidden="true">
            <defs>
              <SweepGradient id={`${uid}-hue`} stops={sweep} />
              <GlowFilter id={`${uid}-glow`} />
              <FadeMask id={`${uid}-fade`} width={width} height={height} from={0.7} to={0.04} />
              <clipPath id={`${uid}-under`}>
                <path d={outline} />
              </clipPath>
            </defs>
            {ticks.slice(1).map((t) => (
              <line
                key={t}
                x1={0}
                x2="100%"
                y1={Math.round(toY(t)) + 0.5}
                y2={Math.round(toY(t)) + 0.5}
                className="stroke-line stroke-1 opacity-60 [shape-rendering:crispEdges]"
              />
            ))}
            {/* Three layers of the same form, a little taller and fainter outward, read as a soft mountain of light. */}
            {[1.08, 1.03, 1].map((lift, at) => (
              <motion.path
                key={lift}
                fill={`url(#${uid}-hue)`}
                mask={`url(#${uid}-fade)`}
                style={{ originY: '100%', transformBox: 'view-box' }}
                initial={{ d: flat, opacity: 0 }}
                animate={{
                  d: shown ? outline : flat,
                  opacity: shown ? 0.28 + at * 0.24 : 0,
                  scaleY: lift,
                }}
                transition={
                  reduced
                    ? { duration: 0 }
                    : {
                        d: { ...spring.morph, delay: at * 0.05 },
                        opacity: { duration: duration.considered },
                        scaleY: spring.morph,
                      }
                }
              />
            ))}
            {/* The read bin lights the slice of the form above it. */}
            {reading && (
              <rect
                x={toX(reading.from)}
                y={0}
                width={Math.max(1, toX(reading.to) - toX(reading.from))}
                height={height}
                clipPath={`url(#${uid}-under)`}
                fill={`url(#${uid}-hue)`}
                opacity={0.55}
              />
            )}
            <motion.path
              fill="none"
              stroke={`url(#${uid}-hue)`}
              strokeWidth={7}
              filter={`url(#${uid}-glow)`}
              opacity={GLOW_OPACITY}
              initial={{ d: flat }}
              animate={{ d: shown ? outline : flat }}
              transition={reduced ? { duration: 0 } : spring.morph}
            />
            <motion.path
              fill="none"
              stroke={`url(#${uid}-hue)`}
              strokeWidth={2.5}
              strokeLinejoin="round"
              initial={{ d: flat }}
              animate={{ d: shown ? outline : flat }}
              transition={reduced ? { duration: 0 } : spring.morph}
            />
            <line
              x1={0}
              x2="100%"
              y1={height - 0.5}
              y2={height - 0.5}
              className="stroke-line-strong stroke-1 [shape-rendering:crispEdges]"
            />
            {/* Markers: a fine line, a ring where it meets the form, and a label above that steps aside from its neighbour. */}
            {marks.map((m, at) => {
              const x = Math.round(toX(m.value)) + 0.5
              const prev = at > 0 ? toX(marks[at - 1]!.value) : -Infinity
              const lift = Math.abs(x - prev) < 80 ? 14 : 0
              return (
                <motion.g
                  key={m.marker}
                  initial={false}
                  animate={{ x, opacity: shown ? 1 : 0 }}
                  transition={
                    reduced
                      ? { duration: 0 }
                      : { x: spring.smooth, opacity: { duration: duration.standard, delay: 0.35 } }
                  }
                >
                  <line
                    y1={TOP - 6 - lift}
                    y2={height}
                    className={cn('stroke-ink stroke-1', at > 0 && '[stroke-dasharray:2_3]')}
                    strokeOpacity={at === 0 ? 0.6 : 0.4}
                  />
                  <motion.circle
                    r={at === 0 ? 5 : 4}
                    className="fill-surface stroke-ink stroke-2"
                    initial={false}
                    animate={{ cy: curveY(m.value) }}
                    transition={reduced ? { duration: 0 } : spring.smooth}
                  />
                  <text
                    x={6}
                    y={TOP - 10 - lift}
                    className={cn(
                      'fill-ink stroke-surface stroke-[3px] text-[length:var(--text-xs)] tabular-nums [paint-order:stroke]',
                      at === 0 ? 'font-semibold' : 'fill-ink-2',
                    )}
                  >
                    {labels.marker[m.marker]} {format(m.value)}
                  </text>
                </motion.g>
              )
            })}
          </svg>
        </div>
        <div className="relative [grid-area:1/2]" aria-hidden="true">
          {ticks.map((t) => (
            <span
              key={t}
              className="absolute left-[10px] -translate-y-1/2 text-(length:--text-xs) leading-none text-ink-3 tabular-nums"
              style={{ top: toY(t) }}
            >
              {grouped.format(t)}
            </span>
          ))}
        </div>
        <div className="relative min-w-0 overflow-hidden [grid-area:2/1]" aria-hidden="true">
          {axisTicks.map((edge, at) => (
            <span
              key={edge}
              className={cn(
                'absolute top-2 text-(length:--text-xs) leading-none whitespace-nowrap text-ink-3 tabular-nums',
                at === 0
                  ? ''
                  : at === axisTicks.length - 1
                    ? '-translate-x-full'
                    : '-translate-x-1/2',
              )}
              style={{ left: toX(edge) }}
            >
              {format(edge)}
              {at === axisTicks.length - 1 ? suffix : ''}
            </span>
          ))}
        </div>
        {/* The scrubber lies over the plot: hover or drag across it, or focus it and use the arrow keys. */}
        <div
          className="absolute inset-0 touch-pan-y rounded-[calc(var(--radius-control)/2)] outline-none select-none [-webkit-tap-highlight-color:transparent] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
          role="slider"
          tabIndex={0}
          aria-label={labels.explore(label)}
          aria-orientation="horizontal"
          aria-valuemin={Math.min(1, bins.length)}
          aria-valuemax={bins.length}
          aria-valuenow={(index ?? 0) + Math.min(1, bins.length)}
          aria-valuetext={valueText}
          onPointerDown={(event: PointerEvent<HTMLDivElement>) => {
            if (event.pointerType !== 'mouse')
              event.currentTarget.setPointerCapture(event.pointerId)
            setActive(pointAt(event.clientX))
          }}
          onPointerMove={(event: PointerEvent<HTMLDivElement>) => {
            if (event.pointerType === 'mouse' || event.buttons) setActive(pointAt(event.clientX))
          }}
          onPointerUp={(event: PointerEvent<HTMLDivElement>) => {
            if (event.pointerType !== 'mouse') setActive(null)
          }}
          onPointerLeave={(event: PointerEvent<HTMLDivElement>) => {
            if (event.pointerType === 'mouse') setActive(null)
          }}
          onPointerCancel={() => setActive(null)}
          onKeyDown={onKeyDown}
          onBlur={() => setActive(null)}
        />
      </div>

      {bands && bands.length > 0 && (
        <ul className="m-0 flex list-none flex-wrap gap-x-4 gap-y-1 p-0 text-xs leading-snug text-ink-2">
          {bands.map((band, at) => {
            const from = at === 0 ? -Infinity : (bands[at - 1]?.to ?? -Infinity)
            const to = band.to ?? Infinity
            const count = sorted?.length
              ? sorted.filter((v) => v > from && v <= to).length
              : bins
                  .filter((b) => (b.from + b.to) / 2 > from && (b.from + b.to) / 2 <= to)
                  .reduce((sum, b) => sum + b.count, 0)
            return (
              <li key={band.label} className="flex items-center gap-1.5">
                <span
                  className="size-2 rounded-full"
                  style={{ backgroundColor: TONE_FILL[band.tone] }}
                  aria-hidden="true"
                />
                <span>{band.label}</span>
                <span className="font-medium text-ink tabular-nums">
                  {percent.format(count / Math.max(1, total))}
                </span>
              </li>
            )
          })}
        </ul>
      )}

      <div className="sr-only">
        <table>
          <caption>{label}</caption>
          <thead>
            <tr>
              <th scope="col">{labels.columnRange}</th>
              <th scope="col">{labels.columnCount}</th>
            </tr>
          </thead>
          <tbody>
            {bins.map((bin) => (
              <tr key={`${bin.from}:${bin.to}`}>
                <th scope="row">{rangeText(bin)}</th>
                <td>{grouped.format(bin.count)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </figure>
  )
}

export default Histogram
