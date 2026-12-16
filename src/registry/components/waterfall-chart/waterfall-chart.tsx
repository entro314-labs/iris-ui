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

export interface WaterfallStep {
  /** Stable identity; a step that keeps its key morphs to its new size. */
  key: string
  /** Full name for the readout and table, such as "New customers". */
  label: string
  /** Short name under the bar. Defaults to `label`. */
  axisLabel?: string
  /**
   * For a change, how much it adds (positive) or takes away (negative). For a total, the total
   * itself: the first step is usually the starting total.
   */
  value: number
  /** `total` stands from zero, such as the opening and closing balance. Defaults to `change`. */
  kind?: 'change' | 'total'
}

/** The words the chart draws and reads out, for a language other than English. */
export interface WaterfallChartLabels {
  /** The headline label at rest: the last step's level. */
  end: string
  /** The headline label while a step is read. */
  runningTotal: string
  /** The headline's note at rest: "+4.2K from opening MRR". */
  fromStart: (change: string, start: string) => string
  explore: (label: string) => string
  columnStep: string
  columnChange: string
  columnTotal: string
}

const DEFAULT_LABELS: WaterfallChartLabels = {
  end: 'Closing total',
  runningTotal: 'Running total',
  fromStart: (change, start) => `${change} from ${start}`,
  explore: (label) => `${label}, explore each step`,
  columnStep: 'Step',
  columnChange: 'Change',
  columnTotal: 'Running total',
}

/**
 * Use a waterfall chart for how rises and falls build from one total to another, such as monthly
 * recurring revenue moving from the opening figure through new, expansion, contraction and churn to
 * the closing figure.
 */
export interface WaterfallChartProps {
  steps: WaterfallStep[]
  /** What is measured, such as "MRR movements". Names the chart. */
  label: string
  /** Unit after values, such as "EUR". */
  unit?: string
  /** Adds a closing total bar after the last step, with this name. */
  closingLabel?: string
  /**
   * `zero` starts the value axis at zero. `fit` starts it just under the lowest level, so small
   * changes beside large totals stay readable; total bars then show a break where they are cut.
   */
  baseline?: 'zero' | 'fit'
  height?: number
  locale?: string
  formatValue?: (value: number) => string
  labels?: Partial<WaterfallChartLabels>
  className?: string
}

const { spring, duration, ease } = motionTokens
const TOP = 22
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

/** Clean axis steps of 1, 2 or 5 per decade that cover low..high in about four rows. */
function axisFor(low: number, high: number) {
  const span = Math.max(high - low, 1)
  const raw = span / 4,
    magnitude = 10 ** Math.floor(Math.log10(raw))
  const step = ([1, 2, 5, 10].find((f) => f * magnitude >= raw) ?? 10) * magnitude
  const min = Math.floor(low / step) * step,
    max = Math.ceil(high / step) * step
  const ticks: number[] = []
  for (let t = min; t <= max + step / 2; t += step) ticks.push(Number(t.toPrecision(12)))
  return { min, max: max === min ? min + step : max, ticks }
}

interface Laid {
  step: WaterfallStep
  from: number
  to: number
  total: boolean
}

export function WaterfallChart({
  steps,
  label,
  unit = '',
  closingLabel,
  baseline = 'zero',
  height = 240,
  locale = 'en-US',
  formatValue,
  labels: labelsProp,
  className,
}: WaterfallChartProps) {
  const labels = { ...DEFAULT_LABELS, ...labelsProp }
  const reduced = useReducedMotionSafe()
  const id = useId()
  // SVG ids are referenced from url(#…), so they keep to letters, digits and dashes.
  const uid = `wf${id.replace(/[^a-zA-Z0-9_-]/g, '')}`
  const rootRef = useRef<HTMLElement>(null)
  const plotRef = useRef<HTMLDivElement>(null)
  const inView = useInView(rootRef, { once: true, amount: 0.3 })
  const shown = inView || reduced
  const compact = useMemo(
    () => new Intl.NumberFormat(locale, { notation: 'compact', maximumFractionDigits: 1 }),
    [locale],
  )
  const grouped = useMemo(
    () => new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }),
    [locale],
  )
  const format = formatValue ?? ((value: number) => grouped.format(value))
  const signed = (value: number) =>
    `${value > 0 ? '+' : value < 0 ? '−' : ''}${format(Math.abs(value))}`
  const suffix = unit ? ` ${unit}` : ''

  // Each change starts where the running total stands; a total stands from zero and resets it.
  const laid = useMemo(() => {
    let level = 0
    const out: Laid[] = steps.map((step) => {
      if (step.kind === 'total') {
        level = step.value
        return { step, from: 0, to: step.value, total: true }
      }
      const from = level
      level += step.value
      return { step, from, to: level, total: false }
    })
    if (closingLabel)
      out.push({
        step: { key: '__closing', label: closingLabel, value: level, kind: 'total' },
        from: 0,
        to: level,
        total: true,
      })
    return out
  }, [steps, closingLabel])
  const levels = laid.flatMap((l) => [l.from, l.to])
  // A fitted axis keeps a margin under the lowest level a change reaches; totals are cut there.
  const changeLevels = laid.flatMap((l) => (l.total ? [] : [l.from, l.to]))
  const fitLow = Math.min(...(changeLevels.length ? changeLevels : levels))
  const fitMargin = (Math.max(...levels) - fitLow) * 0.6 || Math.abs(fitLow) * 0.1
  const { min, max, ticks } = axisFor(
    baseline === 'fit' ? Math.max(0, fitLow - fitMargin) : Math.min(0, ...levels),
    Math.max(baseline === 'fit' ? -Infinity : 0, ...levels),
  )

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
  const slot = width / Math.max(1, laid.length)
  const centerOf = (at: number) => at * slot + slot / 2
  const y = (v: number) =>
    TOP + (1 - (Math.max(v, min) - min) / Math.max(1e-9, max - min)) * (height - TOP)
  // The running total through every step's level, held flat out to both edges of the plot.
  const levelsAt = laid.map((l, at) => [centerOf(at), y(l.to)] as const)
  const ribbon = levelsAt.length
    ? `M0 ${levelsAt[0]![1].toFixed(2)}${smoothPath(levelsAt, false)}L${width} ${levelsAt.at(-1)![1].toFixed(2)}`
    : ''

  const [active, setActive] = useState<number | null>(null)
  const index = active === null ? null : Math.min(active, laid.length - 1)
  const reading = index === null ? null : laid[index]
  const closing = laid.at(-1)
  const pointAt = (clientX: number) => {
    const rect = plotRef.current?.getBoundingClientRect()
    if (!rect?.width || !laid.length) return null
    return clamp(Math.floor(((clientX - rect.left) / rect.width) * laid.length), 0, laid.length - 1)
  }
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const last = laid.length - 1
    const from = index ?? -1
    const moves: Partial<Record<string, number>> = {
      ArrowRight: from + 1,
      ArrowUp: from + 1,
      ArrowLeft: from - 1,
      ArrowDown: from - 1,
      Home: 0,
      End: last,
    }
    const next = moves[event.key]
    if (event.key === 'Escape') {
      event.preventDefault()
      setActive(null)
    } else if (next !== undefined && last >= 0) {
      event.preventDefault()
      setActive(clamp(next, 0, last))
    }
  }
  const describe = (l: Laid) =>
    l.total
      ? `${l.step.label}: ${format(l.to)}${suffix}`
      : `${l.step.label}: ${signed(l.to - l.from)}${suffix}, ${labels.runningTotal.toLowerCase()} ${format(l.to)}${suffix}`
  // Bars build one after another, each rising from where the one before left the running total.
  const stepDelay = reduced ? 0 : Math.min(0.12, 0.9 / Math.max(1, laid.length))

  return (
    <figure
      ref={rootRef}
      className={cn('m-0 grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4 text-ink', className)}
      aria-labelledby={`${id}-t`}
    >
      <figcaption id={`${id}-t`} className="sr-only">
        {label}
      </figcaption>
      <div className="grid min-w-0 gap-0.5" aria-hidden="true">
        <span className="text-sm leading-body text-ink-2">
          {reading ? labels.runningTotal : labels.end}
        </span>
        <span className="flex items-baseline gap-[6px] font-display text-3xl leading-display font-medium tracking-display tabular-nums">
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span
              key={reading ? reading.step.key : 'end'}
              initial={reduced ? { opacity: 0 } : { opacity: 0, y: '0.3em', filter: 'blur(4px)' }}
              animate={{
                opacity: 1,
                y: 0,
                filter: 'blur(0px)',
                transition: { duration: duration.standard, ease: [...ease.enter] },
              }}
              exit={{ opacity: 0, transition: { duration: duration.instant } }}
            >
              {format((reading ?? closing)?.to ?? 0)}
            </motion.span>
          </AnimatePresence>
          {unit && (
            <span className="font-body text-(length:--text-base) font-normal tracking-body text-ink-2">
              {unit}
            </span>
          )}
        </span>
        <span className="min-h-[calc(1em*var(--leading-body))] text-sm leading-body text-ink-3 tabular-nums">
          {reading
            ? reading.total
              ? reading.step.label
              : `${reading.step.label} · ${signed(reading.to - reading.from)}`
            : laid[0] && closing
              ? labels.fromStart(
                  signed(closing.to - (laid[0].total ? laid[0].to : 0)),
                  laid[0].step.label,
                )
              : ''}
        </span>
      </div>

      <div className="relative isolate grid min-w-0 grid-cols-[minmax(0,1fr)_48px] grid-rows-[auto_24px]">
        <AmbientLight hues={AURORA_HUES} className="-z-1" />
        <div ref={plotRef} className="relative min-w-0 [grid-area:1/1]" style={{ height }}>
          <svg className="block overflow-visible" width="100%" height={height} aria-hidden="true">
            <defs>
              <SweepGradient id={`${uid}-hue`} stops={AURORA_HUES} />
              <GlowFilter id={`${uid}-glow`} />
              <FadeMask id={`${uid}-fade`} width={width} height={height} from={0.55} />
              <linearGradient id={`${uid}-beam`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="var(--ink)" stopOpacity={0} />
                <stop offset="0.5" stopColor="var(--ink)" stopOpacity={0.07} />
                <stop offset="1" stopColor="var(--ink)" stopOpacity={0} />
              </linearGradient>
              {(['up', 'down', 'total'] as const).map((kind) => (
                <linearGradient key={kind} id={`${uid}-${kind}`} x1="0" y1="0" x2="0" y2="1">
                  <stop
                    offset="0"
                    stopColor={
                      kind === 'total'
                        ? 'var(--ink)'
                        : kind === 'up'
                          ? 'var(--green)'
                          : 'var(--red)'
                    }
                    stopOpacity={kind === 'total' ? 0.18 : 0.9}
                  />
                  <stop
                    offset="1"
                    stopColor={
                      kind === 'total'
                        ? 'var(--ink)'
                        : kind === 'up'
                          ? 'var(--green)'
                          : 'var(--red)'
                    }
                    stopOpacity={0}
                  />
                </linearGradient>
              ))}
            </defs>
            {ticks.map((t) => (
              <line
                key={t}
                x1={0}
                x2="100%"
                y1={Math.round(y(t)) + 0.5}
                y2={Math.round(y(t)) + 0.5}
                className="stroke-line stroke-1 opacity-60 [shape-rendering:crispEdges]"
              />
            ))}
            {/* The scrubbed step stands in a soft column of light. */}
            {reading && index !== null && (
              <rect
                x={centerOf(index) - slot / 2}
                y={0}
                width={slot}
                height={height}
                fill={`url(#${uid}-beam)`}
              />
            )}
            {/* Totals rise as pillars of light from the foot of the plot to their level. */}
            {laid.map((l, at) =>
              l.total ? (
                <motion.rect
                  key={`p${l.step.key}`}
                  x={centerOf(at) - 9}
                  width={18}
                  rx={9}
                  fill={`url(#${uid}-total)`}
                  initial={{ y: height, height: 0 }}
                  animate={
                    shown ? { y: y(l.to), height: height - y(l.to) } : { y: height, height: 0 }
                  }
                  transition={
                    reduced
                      ? { duration: 0 }
                      : { ...spring.morph, delay: shown ? at * stepDelay : 0 }
                  }
                />
              ) : null,
            )}
            {/* The running total as one ribbon: an area that dissolves into the surface, a glow, and a crisp line. */}
            <motion.path
              fill={`url(#${uid}-hue)`}
              mask={`url(#${uid}-fade)`}
              initial={{ opacity: 0 }}
              animate={{ d: `${ribbon}L${width} ${height}L0 ${height}Z`, opacity: shown ? 1 : 0 }}
              transition={
                reduced
                  ? { duration: 0 }
                  : {
                      d: spring.smooth,
                      opacity: { duration: duration.considered, delay: shown ? 0.3 : 0 },
                    }
              }
            />
            <motion.path
              fill="none"
              stroke={`url(#${uid}-hue)`}
              strokeWidth={7}
              filter={`url(#${uid}-glow)`}
              opacity={GLOW_OPACITY}
              initial={{ pathLength: reduced ? 1 : 0 }}
              animate={{ d: ribbon, pathLength: shown ? 1 : 0 }}
              transition={
                reduced
                  ? { duration: 0 }
                  : {
                      d: spring.smooth,
                      pathLength: { duration: duration.considered * 2, ease: [...ease.inOut] },
                    }
              }
            />
            <motion.path
              fill="none"
              stroke={`url(#${uid}-hue)`}
              strokeWidth={2.5}
              strokeLinecap="round"
              initial={{ pathLength: reduced ? 1 : 0 }}
              animate={{ d: ribbon, pathLength: shown ? 1 : 0 }}
              transition={
                reduced
                  ? { duration: 0 }
                  : {
                      d: spring.smooth,
                      pathLength: { duration: duration.considered * 2, ease: [...ease.inOut] },
                    }
              }
            />
            {laid.map((l, at) => {
              const lit = index === null || index === at
              const x = centerOf(at)
              const up = l.to >= l.from
              const color = l.total ? 'var(--ink)' : up ? 'var(--green)' : 'var(--red)'
              const delay = shown ? at * stepDelay + 0.2 : 0
              return (
                <g key={l.step.key}>
                  {/* A change is a wash of light from the level before to the level after. */}
                  {!l.total && (
                    <>
                      <motion.line
                        x1={x}
                        x2={x}
                        strokeWidth={12}
                        strokeLinecap="round"
                        style={{ stroke: color }}
                        initial={{ y1: y(l.from), y2: y(l.from), opacity: 0 }}
                        animate={
                          shown
                            ? { y1: y(l.from), y2: y(l.to), opacity: lit ? 0.2 : 0.07 }
                            : { y1: y(l.from), y2: y(l.from), opacity: 0 }
                        }
                        transition={reduced ? { duration: 0 } : { ...spring.morph, delay }}
                      />
                      <motion.line
                        x1={x}
                        x2={x}
                        strokeWidth={2}
                        strokeLinecap="round"
                        style={{ stroke: color }}
                        initial={{ y1: y(l.from), y2: y(l.from) }}
                        animate={
                          shown
                            ? { y1: y(l.from), y2: y(l.to), opacity: lit ? 1 : 0.35 }
                            : { y1: y(l.from), y2: y(l.from) }
                        }
                        transition={reduced ? { duration: 0 } : { ...spring.morph, delay }}
                      />
                    </>
                  )}
                  {index === at && (
                    <motion.circle
                      cx={x}
                      cy={y(l.to)}
                      r={15}
                      style={{ fill: color }}
                      initial={{ opacity: 0, scale: 0.6 }}
                      animate={{ opacity: 0.16, scale: 1 }}
                      transition={reduced ? { duration: 0 } : spring.snappy}
                    />
                  )}
                  <motion.circle
                    r={index === at ? 6 : 4.5}
                    className="fill-surface"
                    style={{ stroke: color }}
                    strokeWidth={2}
                    initial={{ cx: x, cy: y(l.to), opacity: 0 }}
                    animate={{ cx: x, cy: y(l.to), opacity: shown ? 1 : 0 }}
                    transition={
                      reduced
                        ? { duration: 0 }
                        : {
                            cx: spring.smooth,
                            cy: spring.smooth,
                            opacity: { duration: duration.fast, delay },
                          }
                    }
                  />
                  <motion.text
                    x={x}
                    textAnchor="middle"
                    className={cn(
                      'stroke-surface stroke-[3px] text-[length:var(--text-xs)] font-semibold tabular-nums [paint-order:stroke]',
                      l.total ? 'fill-ink' : up ? 'fill-green' : 'fill-red',
                    )}
                    initial={false}
                    animate={{ y: y(l.to) - 13, opacity: shown ? (lit ? 1 : 0.4) : 0 }}
                    transition={
                      reduced
                        ? { duration: 0 }
                        : { y: spring.smooth, opacity: { duration: duration.standard, delay } }
                    }
                  >
                    {l.total
                      ? compact.format(l.to)
                      : `${up ? '+' : '−'}${compact.format(Math.abs(l.to - l.from))}`}
                  </motion.text>
                </g>
              )
            })}
          </svg>
        </div>
        <div className="relative [grid-area:1/2]" aria-hidden="true">
          {ticks.map((t) => (
            <span
              key={t}
              className="absolute left-[10px] -translate-y-1/2 text-(length:--text-xs) leading-none text-ink-3 tabular-nums"
              style={{ top: y(t) }}
            >
              {compact.format(t)}
            </span>
          ))}
        </div>
        <div className="relative min-w-0 [grid-area:2/1]" aria-hidden="true">
          {laid.map((l, at) => (
            <span
              key={l.step.key}
              className={cn(
                'absolute top-2 -translate-x-1/2 truncate text-center text-(length:--text-xs) leading-none',
                l.total ? 'font-medium text-ink-2' : 'text-ink-3',
              )}
              style={{ left: centerOf(at), maxWidth: slot - 4 }}
            >
              {l.step.axisLabel ?? l.step.label}
            </span>
          ))}
        </div>
        <div
          className="absolute inset-0 touch-pan-y rounded-[calc(var(--radius-control)/2)] outline-none select-none [-webkit-tap-highlight-color:transparent] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
          role="slider"
          tabIndex={0}
          aria-label={labels.explore(label)}
          aria-orientation="horizontal"
          aria-valuemin={Math.min(1, laid.length)}
          aria-valuemax={laid.length}
          aria-valuenow={(index ?? 0) + Math.min(1, laid.length)}
          aria-valuetext={reading ? describe(reading) : label}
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

      <div className="sr-only">
        <table>
          <caption>{label}</caption>
          <thead>
            <tr>
              <th scope="col">{labels.columnStep}</th>
              <th scope="col">{labels.columnChange}</th>
              <th scope="col">{labels.columnTotal}</th>
            </tr>
          </thead>
          <tbody>
            {laid.map((l) => (
              <tr key={l.step.key}>
                <th scope="row">{l.step.label}</th>
                <td>{l.total ? '' : `${signed(l.to - l.from)}${suffix}`}</td>
                <td>
                  {format(l.to)}
                  {suffix}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </figure>
  )
}

export default WaterfallChart
