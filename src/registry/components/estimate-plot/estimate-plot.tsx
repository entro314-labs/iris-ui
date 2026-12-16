'use client'

import { motion, useInView, useReducedMotion } from 'motion/react'
import { useId, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import type { KeyboardEvent } from 'react'

import { AmbientLight, GlowFilter, GLOW_OPACITY } from '@/lib/aurora'
import { motionTokens } from '@/lib/motion-tokens'
import { cn } from '@/lib/utils'

export interface Estimate {
  /** Stable identity; an estimate that keeps its key glides to its new place. */
  key: string
  /** Name of the variant or segment, such as "Shorter signup form". */
  label: string
  /** The point estimate, such as a lift of 4.2 (%). */
  value: number
  /** The interval's ends, such as a 95% confidence interval. */
  low: number
  high: number
  /** A note at the end of the row, such as the sample size. */
  detail?: string
}

export type EstimateVerdict = 'better' | 'worse' | 'unclear'

/** The words the chart draws and reads out, for a language other than English. */
export interface EstimatePlotLabels {
  verdict: Record<EstimateVerdict, string>
  /** A row's readout: "Shorter form: +4.2%, from +1.1% to +7.3%, better". */
  readout: (label: string, value: string, low: string, high: string, verdict: string) => string
  explore: (label: string) => string
  columnEstimate: string
  columnInterval: string
}

const DEFAULT_LABELS: EstimatePlotLabels = {
  verdict: { better: 'Better', worse: 'Worse', unclear: 'Unclear' },
  readout: (label, value, low, high, verdict) =>
    `${label}: ${value}, from ${low} to ${high}, ${verdict.toLowerCase()}`,
  explore: (label) => `${label}, explore each estimate`,
  columnEstimate: 'Estimate',
  columnInterval: 'Interval',
}

/**
 * Use an estimate plot for results that come with uncertainty, such as the lift of each A/B test
 * variant over control with its confidence interval: whether the interval clears the reference line
 * is the whole story.
 */
export interface EstimatePlotProps {
  estimates: Estimate[]
  /** What is estimated, such as "Lift in signups over control". Names the chart. */
  label: string
  /** The line an interval must clear, such as 0 for "no change". */
  reference?: number
  /** Name of the reference line, such as "Control". */
  referenceLabel?: string
  /** Which way is good. */
  better?: 'higher' | 'lower'
  unit?: string
  locale?: string
  /** Formats values. Defaults to a signed number with the unit, such as "+4.2%". */
  formatValue?: (value: number) => string
  labels?: Partial<EstimatePlotLabels>
  className?: string
}

const { spring, duration, stagger } = motionTokens
const ROW = 40
const TONE: Record<EstimateVerdict, string> = {
  better: 'var(--green)',
  worse: 'var(--red)',
  unclear: 'color-mix(in oklab, var(--ink) 45%, var(--surface))',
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

export function EstimatePlot({
  estimates,
  label,
  reference = 0,
  referenceLabel,
  better = 'higher',
  unit = '',
  locale = 'en-US',
  formatValue,
  labels: labelsProp,
  className,
}: EstimatePlotProps) {
  const labels = {
    ...DEFAULT_LABELS,
    ...labelsProp,
    verdict: { ...DEFAULT_LABELS.verdict, ...labelsProp?.verdict },
  }
  const reduced = useReducedMotionSafe()
  const id = useId()
  // SVG ids are referenced from url(#…), so they keep to letters, digits and dashes.
  const uid = `ep${id.replace(/[^a-zA-Z0-9_-]/g, '')}`
  const rootRef = useRef<HTMLElement>(null)
  const plotRef = useRef<HTMLDivElement>(null)
  const inView = useInView(rootRef, { once: true, amount: 0.3 })
  const shown = inView || reduced
  const number = useMemo(
    () => new Intl.NumberFormat(locale, { maximumFractionDigits: 1, signDisplay: 'exceptZero' }),
    [locale],
  )
  const plain = useMemo(() => new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }), [locale])
  const format = formatValue ?? ((value: number) => `${number.format(value)}${unit}`)

  // A verdict only when the whole interval sits on one side of the reference.
  const verdictOf = (e: Estimate): EstimateVerdict => {
    const above = Math.min(e.low, e.high) > reference,
      below = Math.max(e.low, e.high) < reference
    if (!above && !below) return 'unclear'
    return above === (better === 'higher') ? 'better' : 'worse'
  }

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
  const domain = useMemo<[number, number]>(() => {
    const ends = estimates.flatMap((e) => [e.low, e.high])
    const lo = Math.min(reference, ...ends),
      hi = Math.max(reference, ...ends)
    const pad = (hi - lo || 1) * 0.08
    return [lo - pad, hi + pad]
  }, [estimates, reference])
  const x = (v: number) => clamp((v - domain[0]) / (domain[1] - domain[0]), 0, 1) * width
  const ticks = useMemo(() => {
    const span = domain[1] - domain[0]
    const raw = span / 4,
      mag = 10 ** Math.floor(Math.log10(raw))
    const step = ([1, 2, 5, 10].find((f) => f * mag >= raw) ?? 10) * mag
    const out: number[] = []
    for (let t = Math.ceil(domain[0] / step) * step; t <= domain[1]; t += step)
      out.push(Number(t.toPrecision(12)))
    return out
  }, [domain])

  const [cursor, setCursor] = useState<number | null>(null)
  const [pointed, setPointed] = useState<number | null>(null)
  const active = pointed ?? cursor
  const readout = (e: Estimate) =>
    labels.readout(
      e.label,
      format(e.value),
      format(Math.min(e.low, e.high)),
      format(Math.max(e.low, e.high)),
      labels.verdict[verdictOf(e)],
    )
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const last = estimates.length - 1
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
  const height = estimates.length * ROW
  const step = reduced ? 0 : Math.min(stagger.line, 0.36 / Math.max(1, estimates.length))

  return (
    <figure
      ref={rootRef}
      className={cn('m-0 grid min-w-0 grid-cols-[minmax(0,1fr)] gap-3 text-ink', className)}
      aria-labelledby={`${id}-t`}
    >
      <figcaption id={`${id}-t`} className="sr-only">
        {label}
      </figcaption>
      <p
        className="m-0 min-h-[calc(1em*var(--leading-body))] truncate text-xs leading-body text-ink-2 tabular-nums"
        aria-hidden="true"
      >
        {active !== null && estimates[active] ? readout(estimates[active]) : null}
      </p>
      <div className="relative isolate grid min-w-0 grid-cols-[fit-content(34%)_minmax(0,1fr)_auto] gap-x-3">
        <AmbientLight hues={[TONE.worse, TONE.unclear, TONE.better]} className="-z-1" />
        <div
          className="grid"
          style={{ gridTemplateRows: `repeat(${estimates.length}, ${ROW}px)` }}
          aria-hidden="true"
        >
          {estimates.map((e, at) => (
            <span key={e.key} className="flex min-w-0 flex-col justify-center">
              <span
                className={cn(
                  'truncate text-sm leading-snug',
                  active === at ? 'font-medium text-ink' : 'text-ink-2',
                )}
              >
                {e.label}
              </span>
              {e.detail && (
                <span className="truncate text-xs leading-snug text-ink-3">{e.detail}</span>
              )}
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
          aria-valuemin={Math.min(1, estimates.length)}
          aria-valuemax={estimates.length}
          aria-valuenow={(cursor ?? 0) + Math.min(1, estimates.length)}
          aria-valuetext={cursor !== null && estimates[cursor] ? readout(estimates[cursor]) : label}
          onKeyDown={onKeyDown}
          onBlur={() => setCursor(null)}
          onPointerMove={(event) => {
            if (event.pointerType !== 'mouse') return
            const rect = event.currentTarget.getBoundingClientRect()
            setPointed(clamp(Math.floor((event.clientY - rect.top) / ROW), 0, estimates.length - 1))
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
            <line
              x1={Math.round(x(reference)) + 0.5}
              x2={Math.round(x(reference)) + 0.5}
              y1={-6}
              y2={height}
              className="stroke-ink stroke-1 opacity-50 [stroke-dasharray:2_3]"
            />
            {estimates.map((e, at) => {
              const v = verdictOf(e)
              const color = TONE[v]
              const mid = at * ROW + ROW / 2
              const dim = active !== null && active !== at
              const a = Math.min(e.low, e.high),
                b = Math.max(e.low, e.high)
              const delay = shown ? at * step : 0
              return (
                <motion.g
                  key={e.key}
                  initial={false}
                  animate={{ opacity: dim ? 0.35 : 1 }}
                  transition={{ duration: duration.fast }}
                >
                  {/* The interval is a beam of light, brightest at the estimate and fading toward its ends, as
                      the likelihood does. It grows outward from the estimate, then the estimate settles on it. */}
                  <defs>
                    <linearGradient
                      id={`${uid}-b${at}`}
                      gradientUnits="userSpaceOnUse"
                      x1={x(a)}
                      x2={x(b)}
                    >
                      <stop offset={0} style={{ stopColor: color }} stopOpacity={0.28} />
                      <stop
                        offset={clamp((x(e.value) - x(a)) / Math.max(1, x(b) - x(a)), 0.05, 0.95)}
                        style={{ stopColor: color }}
                        stopOpacity={0.95}
                      />
                      <stop offset={1} style={{ stopColor: color }} stopOpacity={0.28} />
                    </linearGradient>
                  </defs>
                  {[
                    { h: 16, filter: `url(#${uid}-glow)`, opacity: GLOW_OPACITY },
                    { h: 8, filter: undefined, opacity: 1 },
                  ].map((layer) => (
                    <motion.rect
                      key={layer.h}
                      y={mid - layer.h / 2}
                      height={layer.h}
                      rx={layer.h / 2}
                      fill={`url(#${uid}-b${at})`}
                      filter={layer.filter}
                      opacity={layer.opacity}
                      initial={{ x: x(e.value), width: 0 }}
                      animate={
                        shown
                          ? { x: x(a), width: Math.max(8, x(b) - x(a)) }
                          : { x: x(e.value), width: 0 }
                      }
                      transition={reduced ? { duration: 0 } : { ...spring.morph, delay }}
                    />
                  ))}
                  {active === at && (
                    <circle
                      cx={x(e.value)}
                      cy={mid}
                      r={14}
                      style={{ fill: color }}
                      opacity={0.16}
                    />
                  )}
                  <motion.circle
                    cy={mid}
                    r={5.5}
                    className="stroke-surface stroke-2"
                    style={{
                      fill: color,
                      transformBox: 'fill-box',
                      originX: '50%',
                      originY: '50%',
                    }}
                    initial={{ cx: x(e.value), scale: 0 }}
                    animate={{ cx: x(e.value), scale: shown ? 1 : 0 }}
                    transition={
                      reduced
                        ? { duration: 0 }
                        : { cx: spring.smooth, scale: { ...spring.snappy, delay: delay + 0.12 } }
                    }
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
                {t === reference && referenceLabel ? referenceLabel : plain.format(t)}
              </span>
            ))}
          </div>
        </div>
        <div
          className="grid"
          style={{ gridTemplateRows: `repeat(${estimates.length}, ${ROW}px)` }}
          aria-hidden="true"
        >
          {estimates.map((e) => {
            const v = verdictOf(e)
            return (
              <span key={e.key} className="flex items-center justify-end gap-2">
                <span className="text-sm font-medium tabular-nums">{format(e.value)}</span>
                <span
                  className="rounded-full px-2 py-0.5 text-xs font-medium"
                  style={{
                    backgroundColor: `color-mix(in oklab, ${TONE[v]} 16%, transparent)`,
                    color: v === 'unclear' ? 'var(--ink-2)' : TONE[v],
                  }}
                >
                  {labels.verdict[v]}
                </span>
              </span>
            )
          })}
        </div>
      </div>
      <div className="h-3" aria-hidden="true" />

      <div className="sr-only">
        <table>
          <caption>
            {label}
            {referenceLabel ? `, ${referenceLabel} at ${format(reference)}` : ''}
          </caption>
          <thead>
            <tr>
              <th scope="col">{labels.columnEstimate}</th>
              <th scope="col">{labels.columnInterval}</th>
            </tr>
          </thead>
          <tbody>
            {estimates.map((e) => (
              <tr key={e.key}>
                <th scope="row">{e.label}</th>
                <td>{readout(e)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </figure>
  )
}

export default EstimatePlot
