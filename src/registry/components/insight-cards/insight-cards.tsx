'use client'

import {
  animate,
  motion,
  useInView,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
} from 'motion/react'
import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { KeyboardEvent, PointerEvent } from 'react'

import {
  AmbientLight,
  BeamGradient,
  FadeMask,
  GLOW_OPACITY,
  GlowFilter,
  smoothPath,
} from '@/lib/aurora'
import { motionTokens } from '@/lib/motion-tokens'
import { cn } from '@/lib/utils'

/* ─────────────────────────────────────────────────────────
 * INSIGHT CARDS
 * Embedded mini-visualizations in an "Insights N ‹ ›"
 * carousel.
 * ───────────────────────────────────────────────────────── */

const formatPercent = (v: number) => `${v > 0 ? '+' : ''}${v.toFixed(2)}%`
const formatCount = (v: number) => Math.round(v).toLocaleString('en-US')

/* inline @entity mention */
function Entity({ name, tone }: { name: string; tone: string }) {
  return (
    <span className="inline-flex items-center gap-1 align-baseline font-medium text-ink">
      <span className={`inline-block size-2.5 rounded-full ${tone}`} />@{name}
    </span>
  )
}

function Mono({ children, tone }: { children: React.ReactNode; tone: 'red' | 'green' }) {
  return (
    <code className={`font-mono text-caption ${tone === 'red' ? 'text-red' : 'text-green'}`}>
      {children}
    </code>
  )
}

function ChartTooltip({
  title,
  rows,
}: {
  title?: string
  rows: Array<{ label: string; value: string; color: string }>
}) {
  return (
    <div className="flex items-center gap-3 rounded-control border border-tooltip-border bg-tooltip-bg px-[9px] py-[5px] text-caption whitespace-nowrap text-tooltip-fg tabular-nums shadow-floating">
      {title && <span className="opacity-60">{title}</span>}
      {rows.map((row) => (
        <span key={row.label} className="inline-flex items-center gap-1.5">
          <span className="size-2 flex-[0_0_8px] rounded-full" style={{ background: row.color }} />
          {row.value}
        </span>
      ))}
    </div>
  )
}

/* ── the mini plot both chart cards draw with ─────────────── */

/** Plot height, and the room kept at both ends so the end rings show whole. */
const PLOT_HEIGHT = 166
const SIDE = 10
/** The first draw: one smooth stroke, slow at both ends like a pen. */
const draw = {
  duration: motionTokens.duration.considered * 1.75,
  ease: [...motionTokens.ease.inOut],
} as const
const quick = { duration: motionTokens.duration.fast, ease: [...motionTokens.ease.standard] }
const still = { duration: 0 }

interface PlotSeries {
  key: string
  label: string
  /** Any CSS colour, normally a token such as `var(--orange)`. */
  color: string
  values: number[]
  hidden?: boolean
}

/** A dashed level across the plot: a series' latest value, or an alert threshold. */
interface PlotLevel {
  key: string
  value: number
  color: string
  label?: string
  /** The series it belongs to; it hides with that series. */
  series?: string
}

/** The plot in unit space: every value as a share of the visible range, 0 at the bottom. */
interface Shape {
  lines: number[][]
  levels: number[]
}

function shapeOf(series: PlotSeries[], levels: PlotLevel[]): Shape {
  const shown = series.some((s) => !s.hidden) ? series.filter((s) => !s.hidden) : series
  const keys = new Set(shown.map((s) => s.key))
  const values = [
    ...shown.flatMap((s) => s.values),
    ...levels.filter((l) => !l.series || keys.has(l.series)).map((l) => l.value),
  ]
  const low = Math.min(...values),
    high = Math.max(...values)
  const pad = (high - low) * 0.08 || 1
  const unit = (v: number) => (v - low + pad) / (high - low + pad * 2)
  return { lines: series.map((s) => s.values.map(unit)), levels: levels.map((l) => unit(l.value)) }
}

const NO_LEVELS: PlotLevel[] = []

const mixShape = (from: Shape, to: Shape, t: number): Shape => ({
  lines: to.lines.map((line, s) => line.map((u, i) => (from.lines[s]?.[i] ?? u) * (1 - t) + u * t)),
  levels: to.levels.map((u, l) => (from.levels[l] ?? u) * (1 - t) + u * t),
})

/**
 * Height of a drawn curve at x. The curve runs left to right, so its length grows with x and a
 * binary search on the length finds the spot.
 */
function heightOn(path: SVGPathElement, x: number) {
  let low = 0,
    high = path.getTotalLength()
  for (let step = 0; step < 18; step++) {
    const middle = (low + high) / 2
    if (path.getPointAtLength(middle).x < x) low = middle
    else high = middle
  }
  return path.getPointAtLength(high).y
}

/**
 * A compact Aurora line plot: each series glows under its crisp stroke and lights a fading area,
 * dashed levels cross it, and the read point stands in a column of light. Hover or drag to scrub,
 * or focus it and use the arrow keys. The end ring rests on the latest point and becomes the scrub
 * handle.
 */
function TrendPlot({
  label,
  series,
  levels = NO_LEVELS,
  days,
  format,
  top,
  bottom,
  index,
  onIndex,
}: {
  label: string
  series: PlotSeries[]
  levels?: PlotLevel[]
  /** One label per point, drawn as the time axis. */
  days?: string[]
  format: (value: number) => string
  /** Room kept above the highest and below the lowest value, in pixels. */
  top: number
  bottom: number
  index: number | null
  onIndex: (index: number | null) => void
}) {
  const uid = `insight${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  const count = Math.max(2, ...series.map((s) => s.values.length))
  const last = count - 1
  const visible = series.filter((s) => !s.hidden)
  const plot = useRef<HTMLDivElement>(null)
  const inView = useInView(plot, { once: true, amount: 0.5 })
  const reduceMotion = !!useReducedMotion()
  const [landed, setLanded] = useState(false)
  const scrubbing = index !== null

  // Callers memoize `series` and `levels`, so the target changes only when the plot does.
  const target = useMemo(() => shapeOf(series, levels), [series, levels])
  const shape = useRef(target)
  const width = useRef(0)
  const drawn = useMotionValue(0),
    cursor = useMotionValue(last)

  const strokes = useRef<Array<SVGPathElement | null>>([])
  const glows = useRef<Array<SVGPathElement | null>>([])
  const areas = useRef<Array<SVGPathElement | null>>([])
  const rings = useRef<Array<SVGGElement | null>>([])
  const lines = useRef<Array<SVGLineElement | null>>([])
  const tags = useRef<Array<SVGTextElement | null>>([])
  const clip = useRef<SVGRectElement>(null)
  const beam = useRef<SVGRectElement>(null)
  const hair = useRef<SVGLineElement>(null)
  const tip = useRef<HTMLDivElement>(null)

  // One writer for every drawn attribute: the morphing shape, the pen, the cursor and the measured width all repaint through here.
  const paint = useCallback(() => {
    const w = width.current
    if (!w) return
    const xAt = (i: number) => SIDE + (i / last) * (w - SIDE * 2)
    const yAt = (u: number) => top + (1 - u) * (PLOT_HEIGHT - top - bottom)
    const floor = PLOT_HEIGHT - bottom
    shape.current.lines.forEach((ys, s) => {
      const d = smoothPath(ys.map((u, i) => [xAt(i), yAt(u)] as const))
      strokes.current[s]?.setAttribute('d', d)
      glows.current[s]?.setAttribute('d', d)
      // The area runs flat out to both edges, so the panel's rounded clip ends it rather than a hard side.
      const end = yAt(ys.at(-1) ?? 0),
        start = yAt(ys[0] ?? 0)
      areas.current[s]?.setAttribute('d', `${d}L${w} ${end}L${w} ${floor}L0 ${floor}L0 ${start}Z`)
    })
    shape.current.levels.forEach((u, l) => {
      const y = yAt(u)
      lines.current[l]?.setAttribute('y1', `${y}`)
      lines.current[l]?.setAttribute('y2', `${y}`)
      tags.current[l]?.setAttribute('y', `${y - 5}`)
    })
    clip.current?.setAttribute('width', `${drawn.get() * (w + SIDE * 2)}`)
    const cx = xAt(cursor.get())
    beam.current?.setAttribute('x', `${cx - 12}`)
    hair.current?.setAttribute('x1', `${cx}`)
    hair.current?.setAttribute('x2', `${cx}`)
    rings.current.forEach((ring, s) => {
      const path = strokes.current[s]
      if (ring && path) ring.setAttribute('transform', `translate(${cx} ${heightOn(path, cx)})`)
    })
    if (tip.current) {
      const half = tip.current.offsetWidth / 2
      const left = Math.max(4, Math.min(w - half * 2 - 4, cx - half))
      tip.current.style.transform = `translateX(${left}px)`
    }
  }, [bottom, cursor, drawn, last, top])
  useMotionValueEvent(cursor, 'change', paint)
  useMotionValueEvent(drawn, 'change', paint)

  // The plot draws in its own pixels, so strokes and rings stay round at any width.
  useLayoutEffect(() => {
    const node = plot.current
    if (!node) return
    width.current = node.clientWidth
    paint()
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(() => {
      width.current = node.clientWidth
      paint()
    })
    observer.observe(node)
    return () => observer.disconnect()
  }, [paint])

  // The lines draw left to right once they are seen, then the end rings land.
  useEffect(() => {
    // Reduced motion shows the finished plot at once; the rings land a frame later, after hydration has matched the server.
    if (reduceMotion) {
      drawn.jump(1)
      const frame = requestAnimationFrame(() => setLanded(true))
      return () => cancelAnimationFrame(frame)
    }
    if (!inView) return
    const controls = animate(drawn, 1, { ...draw, onComplete: () => setLanded(true) })
    return () => controls.stop()
  }, [drawn, inView, reduceMotion])

  // New values, another metric or a series switched off morph the plot from the shape on screen.
  useEffect(() => {
    const from = shape.current
    if (from === target) return
    if (reduceMotion) {
      shape.current = target
      paint()
      return
    }
    const controls = animate(0, 1, {
      ...motionTokens.spring.smooth,
      onUpdate: (t) => {
        shape.current = mixShape(from, target, t)
        paint()
      },
      onComplete: () => {
        shape.current = target
        paint()
      },
    })
    return () => controls.stop()
  }, [paint, reduceMotion, target])

  // The cursor springs to the scrubbed point and rides the curves between points; leaving sends it home to the latest value.
  useEffect(() => {
    const to = Math.min(index ?? last, last)
    if (reduceMotion) {
      cursor.jump(to)
      paint()
      return
    }
    const controls = animate(cursor, to, motionTokens.spring.snappy)
    return () => controls.stop()
  }, [cursor, index, last, paint, reduceMotion])

  const at = Math.min(index ?? last, last)
  const when = days?.[at] ?? (scrubbing ? `Point ${at + 1} of ${count}` : 'Latest')
  const reading =
    visible.map((s) => `${s.label} ${format(s.values[at] ?? 0)}`).join(', ') || 'No series shown'
  const pointAt = (clientX: number) => {
    const rect = plot.current?.getBoundingClientRect()
    if (!rect?.width) return last
    const share = (clientX - rect.left - SIDE) / (rect.width - SIDE * 2)
    return Math.max(0, Math.min(last, Math.round(share * last)))
  }
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape' && scrubbing) {
      event.preventDefault()
      onIndex(null)
      return
    }
    const from = index ?? last
    const next = (
      {
        ArrowLeft: from - 1,
        ArrowDown: from - 1,
        ArrowRight: from + 1,
        ArrowUp: from + 1,
        PageDown: from - 2,
        PageUp: from + 2,
        Home: 0,
        End: last,
      } as Record<string, number>
    )[event.key]
    if (next === undefined) return
    event.preventDefault()
    onIndex(Math.max(0, Math.min(last, next)))
  }
  const fade = reduceMotion ? still : quick

  return (
    <div
      ref={plot}
      className="relative isolate h-[166px] cursor-default touch-pan-y outline-none select-none [-webkit-tap-highlight-color:transparent] focus-visible:[--focus-outline-offset:-2px]"
      role="slider"
      tabIndex={0}
      aria-label={`${label}, explore values`}
      aria-orientation="horizontal"
      aria-valuemin={1}
      aria-valuemax={count}
      aria-valuenow={at + 1}
      aria-valuetext={`${when}: ${reading}`}
      onPointerDown={(event: PointerEvent<HTMLDivElement>) => onIndex(pointAt(event.clientX))}
      onPointerMove={(event: PointerEvent<HTMLDivElement>) => {
        if (event.pointerType === 'mouse' || event.buttons) onIndex(pointAt(event.clientX))
      }}
      onPointerUp={(event: PointerEvent<HTMLDivElement>) => {
        if (event.pointerType !== 'mouse') onIndex(null)
      }}
      onPointerLeave={() => onIndex(null)}
      onPointerCancel={() => onIndex(null)}
      onFocus={(event) => {
        if (event.currentTarget.matches(':focus-visible')) onIndex(index ?? last)
      }}
      onBlur={() => onIndex(null)}
      onKeyDown={onKeyDown}
    >
      <AmbientLight hues={visible.map((s) => s.color)} className="-z-1" />
      <svg
        className="absolute inset-0 block size-full overflow-visible"
        aria-hidden="true"
        focusable="false"
      >
        <defs>
          <GlowFilter id={`${uid}-glow`} blur={4} />
          <FadeMask id={`${uid}-fade`} width="100%" height={PLOT_HEIGHT} from={0.26} />
          <BeamGradient id={`${uid}-beam`} peak={0.08} />
          <clipPath id={`${uid}-draw`} clipPathUnits="userSpaceOnUse">
            <rect ref={clip} x={-SIDE} y={-16} width={0} height={PLOT_HEIGHT + 32} />
          </clipPath>
        </defs>
        {days && (
          <line
            className="stroke-line stroke-1 [shape-rendering:crispEdges]"
            x1={0}
            x2="100%"
            y1={PLOT_HEIGHT - bottom + 0.5}
            y2={PLOT_HEIGHT - bottom + 0.5}
          />
        )}
        {/* The read point stands in a soft column of light, with a fine line for its exact place. */}
        <motion.g initial={false} animate={{ opacity: scrubbing ? 1 : 0 }} transition={fade}>
          <rect ref={beam} y={0} width={24} height={PLOT_HEIGHT} fill={`url(#${uid}-beam)`} />
          <line
            ref={hair}
            className="stroke-line-strong stroke-1"
            y1={0}
            y2={PLOT_HEIGHT - bottom}
          />
        </motion.g>
        <g clipPath={`url(#${uid}-draw)`}>
          {/* Levels run perfectly flat, so they keep plain strokes: a gradient or blur on a box with no height paints nothing. */}
          {levels.map((level, l) => {
            const off = series.some((s) => s.key === level.series && s.hidden)
            return (
              <g
                key={level.key}
                className={cn(
                  'transition-opacity duration-standard ease-standard motion-reduce:transition-none',
                  off ? 'opacity-0' : 'opacity-100',
                )}
              >
                <line
                  ref={(node) => {
                    lines.current[l] = node
                  }}
                  className="stroke-1 opacity-55 [stroke-dasharray:3_4]"
                  stroke={level.color}
                  x1={0}
                  x2="100%"
                />
                {level.label && (
                  <text
                    ref={(node) => {
                      tags.current[l] = node
                    }}
                    className="text-micro font-medium"
                    fill={level.color}
                    x={SIDE}
                  >
                    {level.label}
                  </text>
                )}
              </g>
            )
          })}
          {/* The area takes the line's colour and dissolves into the surface. Only a lone line lights one: two areas would wash over each other's lines. */}
          {series.map((s, i) => (
            <path
              key={s.key}
              ref={(node) => {
                areas.current[i] = node
              }}
              className={cn(
                'stroke-none transition-opacity duration-standard ease-standard motion-reduce:transition-none',
                !s.hidden && visible.length === 1 ? 'opacity-100' : 'opacity-0',
              )}
              fill={s.color}
              mask={`url(#${uid}-fade)`}
            />
          ))}
          {series.map((s, i) => (
            <g
              key={s.key}
              className={cn(
                'transition-opacity duration-standard ease-standard motion-reduce:transition-none',
                s.hidden ? 'opacity-0' : 'opacity-100',
              )}
            >
              {/* A soft glow under the crisp line. The empty rect gives the blur room even where the line runs flat. */}
              <g filter={`url(#${uid}-glow)`} opacity={GLOW_OPACITY}>
                <rect width="100%" height={PLOT_HEIGHT} fill="none" />
                <path
                  ref={(node) => {
                    glows.current[i] = node
                  }}
                  className="fill-none stroke-[5] [stroke-linejoin:round]"
                  stroke={s.color}
                />
              </g>
              <path
                ref={(node) => {
                  strokes.current[i] = node
                }}
                className="fill-none stroke-[2.25] [stroke-linecap:round] [stroke-linejoin:round]"
                stroke={s.color}
              />
            </g>
          ))}
        </g>
        {/* Each ring rests on its series' latest point and becomes the scrub handle, in a soft halo while scrubbing. */}
        {series.map((s, i) => (
          <motion.g
            key={s.key}
            ref={(node: SVGGElement | null) => {
              rings.current[i] = node
            }}
            initial={false}
            animate={{ opacity: landed && !s.hidden ? 1 : 0 }}
            transition={fade}
          >
            <motion.circle
              fill={s.color}
              initial={false}
              animate={{ r: scrubbing ? 11 : 7, opacity: scrubbing ? 0.18 : 0 }}
              transition={reduceMotion ? still : motionTokens.spring.snappy}
            />
            <motion.circle
              className="fill-surface stroke-2"
              stroke={s.color}
              initial={false}
              animate={{ r: scrubbing ? 4.5 : 3.5 }}
              transition={reduceMotion ? still : motionTokens.spring.snappy}
            />
          </motion.g>
        ))}
      </svg>
      {days && (
        <div className="pointer-events-none absolute inset-x-0 bottom-0" aria-hidden="true">
          {days.map((day, i) =>
            (last - i) % 2 === 0 ? (
              <span
                key={day}
                className="absolute bottom-1 text-micro leading-none whitespace-nowrap text-ink-3 tabular-nums"
                style={{
                  left: `calc(${SIDE}px + (100% - ${SIDE * 2}px) * ${i / last})`,
                  translate: `${(-i / last) * 100}% 0`,
                }}
              >
                {day}
              </span>
            ) : null,
          )}
        </div>
      )}
      <div
        ref={tip}
        className={cn(
          'pointer-events-none absolute top-2 left-0 z-5 transition-opacity duration-fast ease-standard motion-reduce:transition-none',
          scrubbing && visible.length ? 'opacity-100' : 'opacity-0',
        )}
        aria-hidden="true"
      >
        <ChartTooltip
          title={days?.[at]}
          rows={visible.map((s) => ({
            label: s.key,
            value: format(s.values[at] ?? 0),
            color: s.color,
          }))}
        />
      </div>
    </div>
  )
}

/* content shape for the return-comparison card's two plotted series */
export interface CompareSeries {
  name: string
  values: number[]
  sub: string
  tone: 'red' | 'green'
  dot: string
  /** The line and tooltip colour, a CSS colour such as `var(--orange)`. */
  color: string
}

const COMPARE_SERIES: CompareSeries[] = [
  {
    name: 'capydb.dev',
    values: [-2.9, -3.4, -3.05, -3.86, -3.52, -4.1, -3.82, -4.41],
    sub: '-2,378 visitors',
    tone: 'red',
    dot: 'bg-orange',
    color: 'var(--orange)',
  },
  {
    name: 'notdocs.dev',
    values: [0.22, 0.58, 0.42, 0.91, 0.76, 1.08, 0.96, 1.15],
    sub: '+617 visitors',
    tone: 'green',
    dot: 'bg-accent',
    color: 'var(--accent)',
  },
]

/* 1 — return comparison: 2 series, legend + big deltas + line chart */
function CompareCard({ series = COMPARE_SERIES }: { series?: CompareSeries[] }) {
  const [hoverIndex, setHoverIndex] = useState<number | null>(null)
  const [hidden, setHidden] = useState<string[]>([])
  const toggle = (name: string) =>
    setHidden((current) =>
      current.includes(name) ? current.filter((item) => item !== name) : [...current, name],
    )
  const plotted = useMemo(
    () =>
      series.map((s) => ({
        key: s.name,
        label: s.name,
        color: s.color,
        values: s.values,
        hidden: hidden.includes(s.name),
      })),
    [series, hidden],
  )
  // Each series' latest value runs across the plot as a dashed level.
  const latest = useMemo(
    () =>
      series.map((s) => ({
        key: s.name,
        series: s.name,
        value: s.values.at(-1) ?? 0,
        color: s.color,
      })),
    [series],
  )

  return (
    <div className="min-h-[278px] rounded-card bg-surface p-3 shadow-hairline">
      <div className="flex items-center gap-4">
        {series.map((s) => (
          <div key={s.name} className="flex-1">
            <span className="flex items-center gap-1.5 text-caption text-ink-2">
              <span className={`size-2 rounded-full ${s.dot}`} />
              {s.name}
            </span>
            <span
              className={`block text-heading font-semibold tracking-body tabular-nums ${s.tone === 'red' ? 'text-red' : 'text-green'}`}
            >
              {formatPercent(s.values.at(-1) ?? 0)}
            </span>
            <Mono tone={s.tone}>{s.sub}</Mono>
          </div>
        ))}
      </div>
      <div className="mt-2 overflow-hidden rounded-control bg-inset shadow-hairline">
        <div className="flex items-center justify-between border-b border-line px-2.5 py-1.5">
          <span className="text-caption text-ink-3 tabular-nums">Trend snapshot</span>
          <span className="rounded-full bg-field px-2 py-0.5 text-micro font-medium text-ink-2">
            Snapshot
          </span>
        </div>
        <div className="relative">
          <TrendPlot
            label="Visitor change by website"
            series={plotted}
            levels={latest}
            format={formatPercent}
            top={40}
            bottom={14}
            index={hoverIndex}
            onIndex={setHoverIndex}
          />
          {/* Series chips sit over the plot, outside the scrubber, and step back while it reads; reaching them leaves the plot, which brings them back. */}
          <div
            className={cn(
              'absolute top-2 left-2 z-6 flex gap-1 transition-opacity duration-fast ease-standard motion-reduce:transition-none',
              hoverIndex !== null && 'opacity-0',
            )}
            role="group"
            aria-label="Series"
          >
            {series.map((s) => {
              const off = hidden.includes(s.name)
              return (
                <button
                  key={s.name}
                  type="button"
                  aria-pressed={!off}
                  onClick={() => toggle(s.name)}
                  className={cn(
                    'flex items-center gap-1 rounded-full bg-field px-1.5 py-0.5 text-micro font-medium transition-[background-color,color,transform] duration-fast active:scale-[0.96]',
                    off ? 'text-ink-3' : 'text-ink-2 hover:text-ink',
                  )}
                >
                  <span
                    className={cn(
                      'size-1.5 rounded-full transition-opacity duration-fast',
                      s.dot,
                      off && 'opacity-35',
                    )}
                  />
                  <span className={cn(off && 'line-through')}>{s.name}</span>
                </button>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}

/* content shape for the anomaly card's two toggled metric series: `spend` is
 * plotted as pageviews and `usage` as events, one point per day in `days` */
export interface AnomalyData {
  spend: number[]
  usage: number[]
  days: string[]
}

const ANOMALY_DATA: AnomalyData = {
  spend: [274, 289, 264, 307, 331, 1210, 1718, 2112],
  usage: [18, 19, 17, 21, 22, 58, 81, 96],
  days: ['6 Oct', '7 Oct', '8 Oct', '9 Oct', '10 Oct', '11 Oct', '12 Oct', '13 Oct'],
}
/* the alert threshold for each metric */
const ANOMALY_ALERT = { spend: 2000, usage: 82 } as const

/* 2 — anomaly: a pageview spike against its alert line + the week's total */
function AnomalyCard({ data: anomaly = ANOMALY_DATA }: { data?: AnomalyData }) {
  const [metric, setMetric] = useState<'spend' | 'usage'>('spend')
  const [hoverIndex, setHoverIndex] = useState<number | null>(null)

  const values = anomaly[metric]
  const format = (v: number) =>
    metric === 'spend' ? `${formatCount(v)} pageviews` : `${Math.round(v)} events`
  const totalLabel = formatCount(anomaly.spend.at(-1) ?? 2112)
  const plotted = useMemo(
    () => [
      {
        key: 'metric',
        label: metric === 'spend' ? 'Pageviews' : 'Events',
        color: 'var(--red)',
        values,
      },
    ],
    [metric, values],
  )
  const alert = useMemo(
    () => [{ key: 'alert', value: ANOMALY_ALERT[metric], color: 'var(--red)', label: 'Alert' }],
    [metric],
  )

  return (
    <div className="min-h-[278px] rounded-card bg-surface p-3 shadow-hairline">
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-1.5 text-xs leading-normal font-medium text-ink">
          <svg
            width="12"
            height="12"
            viewBox="0 0 24 24"
            fill="none"
            stroke="var(--red)"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M12 19V5M5 12l7-7 7 7" />
          </svg>
          Pageview spike
        </span>
        <span className="rounded-full bg-field px-2 py-0.5 text-micro font-medium text-ink-2">
          Snapshot
        </span>
      </div>
      <div className="mt-2 overflow-hidden rounded-control bg-inset shadow-hairline">
        <div className="flex items-center justify-between border-b border-line px-2.5 py-1.5">
          <span className="text-caption text-ink-3 tabular-nums">
            {hoverIndex !== null && values[hoverIndex] !== undefined
              ? format(values[hoverIndex])
              : `Alert at ${format(ANOMALY_ALERT[metric])}`}
          </span>
          <span className="flex rounded-button bg-field p-0.5">
            {(['spend', 'usage'] as const).map((item) => (
              <button
                key={item}
                type="button"
                aria-pressed={metric === item}
                onClick={() => setMetric(item)}
                className={`rounded-button px-2 py-0.5 text-micro font-medium transition-[background-color,color,box-shadow,transform] duration-fast active:scale-[0.96] ${
                  metric === item ? 'bg-surface text-ink shadow-btn' : 'text-ink-3 hover:text-ink-2'
                }`}
              >
                {item === 'spend' ? 'Pageviews' : 'Events'}
              </button>
            ))}
          </span>
        </div>
        <TrendPlot
          label={metric === 'spend' ? 'Daily pageviews' : 'Daily events'}
          series={plotted}
          levels={alert}
          days={anomaly.days}
          format={format}
          top={34}
          bottom={22}
          index={hoverIndex}
          onIndex={setHoverIndex}
        />
      </div>
      <div className="mt-1.5 flex items-baseline gap-2">
        <span className="text-heading font-semibold tracking-body text-ink tabular-nums">
          {totalLabel} pageviews
        </span>
        <Mono tone="red">+1,835</Mono>
        <span className="text-caption text-ink-3">vs 4-week average</span>
      </div>
    </div>
  )
}

/* content shape for one allocation segment */
export interface AllocationSegment {
  name: string
  label: string
  pct: number
  amount: string
  cls: string
  tone: string
}

const ALLOCATION_SEGMENTS: AllocationSegment[] = [
  {
    name: 'Desktop',
    label: 'Desktop',
    pct: 62,
    amount: '11,309 visitors',
    cls: 'bg-orange',
    tone: 'text-orange',
  },
  {
    name: 'Mobile',
    label: 'Mobile',
    pct: 33.3,
    amount: '6,074 visitors',
    cls: 'bg-line-strong',
    tone: 'text-ink-2',
  },
  {
    name: 'Tablet',
    label: 'Tablet',
    pct: 4.7,
    amount: '857 visitors',
    cls: 'bg-line',
    tone: 'text-ink-3',
  },
]

/* 3 — allocation: hero number + segmented bar + legend (visitors by device) */
function AllocationCard({ segments = ALLOCATION_SEGMENTS }: { segments?: AllocationSegment[] }) {
  const [selected, setSelected] = useState(segments[0]!.name)
  const active = segments.find((segment) => segment.name === selected) ?? segments[0]

  return (
    <div className="min-h-[278px] rounded-card bg-surface p-3 shadow-hairline">
      <span className="flex items-center gap-1.5 text-xs leading-normal font-medium text-ink">
        <span className="flex size-3.5 items-center justify-center rounded-full bg-orange text-[.67em] font-bold text-ink">
          D
        </span>
        Desktop share
      </span>
      <span className="mt-1 block text-title font-semibold tracking-body text-ink tabular-nums">
        {active!.amount}
      </span>
      <div
        className="mt-3 flex h-9 gap-0.5 overflow-hidden rounded-button bg-field p-0.5"
        role="group"
        aria-label="Allocation segments"
      >
        {segments.map((s) => (
          <button
            key={s.name}
            type="button"
            aria-pressed={selected === s.name}
            aria-label={`${s.label}: ${s.pct}%`}
            onClick={() => setSelected(s.name)}
            className={`relative h-full overflow-hidden rounded-button ${s.cls} transition-[opacity,transform,box-shadow] duration-standard ease-enter active:scale-[0.98]`}
            style={{
              width: `${s.pct}%`,
              opacity: selected === s.name ? 1 : 0.58,
              boxShadow:
                selected === s.name
                  ? 'inset 0 0 0 1px color-mix(in oklab, var(--on-status) 22%, transparent)'
                  : undefined,
            }}
          >
            <span
              className="absolute inset-y-1 left-1 rounded-button bg-[color-mix(in_oklab,var(--on-status)_20%,transparent)] transition-[width,opacity] duration-considered ease-enter"
              style={{
                width: selected === s.name ? 'calc(100% - 8px)' : '0%',
                opacity: selected === s.name ? 1 : 0,
              }}
            />
          </button>
        ))}
      </div>
      <div className="mt-2 flex items-center gap-1.5">
        {segments.map((s) => (
          <button
            key={s.name}
            type="button"
            aria-pressed={selected === s.name}
            onClick={() => setSelected(s.name)}
            className={`flex items-center gap-1 rounded-button px-1.5 py-0.5 text-caption transition-[background-color,color,transform] duration-fast active:scale-[0.96] ${
              selected === s.name ? 'bg-field text-ink' : 'text-ink-2 hover:bg-hover hover:text-ink'
            }`}
          >
            <span className={`size-1.5 rounded-full ${s.cls}`} />
            {s.name} <span className="tabular-nums">{s.pct}%</span>
          </button>
        ))}
      </div>
      <div className="mt-3 min-h-16 rounded-control bg-inset px-2.5 py-2 shadow-hairline">
        <span className={`block text-caption font-medium ${active!.tone}`}>{active!.label}</span>
        <span className="mt-1 block text-caption leading-relaxed text-ink-3">
          Share of this week’s 18,240 visitors. Selecting a segment changes the inspected group
          without moving the card.
        </span>
      </div>
    </div>
  )
}

/* content shape for one insight page in the carousel */
export interface InsightPage {
  key: string
  prose: React.ReactNode
  Card: React.ComponentType
  pill: string
}

const PAGES: InsightPage[] = [
  {
    key: 'compare',
    prose: (
      <>
        The weakest website this week is <Entity name="capydb.dev" tone="bg-orange" /> — down{' '}
        <Mono tone="red">-4.41%</Mono> or <Mono tone="red">-2,378</Mono> visitors.
      </>
    ),
    Card: CompareCard,
    pill: 'Which pages lost visitors?',
  },
  {
    key: 'anomaly',
    prose: (
      <>
        Unusually high traffic on <span className="font-medium text-ink">13 Oct</span> —{' '}
        <Mono tone="red">+1,835</Mono> pageviews above your average.
      </>
    ),
    Card: AnomalyCard,
    pill: 'Show where the visits came from',
  },
  {
    key: 'allocation',
    prose: (
      <>
        Most visits come from <Entity name="Desktop" tone="bg-orange" /> — it’s{' '}
        <span className="font-medium text-ink">62%</span> of this week’s traffic.
      </>
    ),
    Card: AllocationCard,
    pill: 'If we look at mobile, what changes?',
  },
]

export interface InsightCardsLabels {
  /** Carousel heading shown before the page count */
  title: string
}

const DEFAULT_INSIGHT_LABELS: InsightCardsLabels = {
  title: 'Insights',
}

export default function InsightCards({
  pages = PAGES,
  labels,
}: {
  variant?: string
  pages?: InsightPage[]
  labels?: Partial<InsightCardsLabels>
} = {}) {
  const l = { ...DEFAULT_INSIGHT_LABELS, ...labels }
  const [page, setPage] = useState(0)

  const move = (direction: -1 | 1) => {
    setPage((current) => (current + direction + pages.length) % pages.length)
  }

  const { prose, Card, pill } = pages[page]!

  return (
    <div className="min-h-[408px] w-full max-w-86">
      {/* pager header */}
      <div className="flex items-center justify-between">
        <span className="flex items-baseline gap-1.5">
          <span className="text-label font-semibold text-ink">{l.title}</span>
          <span className="text-label text-ink-3 tabular-nums">{pages.length}</span>
        </span>
        <span className="flex items-center gap-0.5">
          {(['M15 18l-6-6 6-6', 'M9 6l6 6-6 6'] as const).map((d, i) => (
            <button
              type="button"
              key={i}
              aria-label={i === 0 ? 'Previous insight' : 'Next insight'}
              onClick={() => move(i === 0 ? -1 : 1)}
              className="flex size-6 items-center justify-center rounded-button text-ink-3 transition-[background-color,color,transform] duration-instant hover:bg-hover hover:text-ink active:scale-[0.96]"
            >
              <svg
                width="13"
                height="13"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d={d} />
              </svg>
            </button>
          ))}
        </span>
      </div>

      {/* page content — blurred crossfade */}
      <div
        className="transition-[opacity,filter] duration-standard"
        style={{ opacity: 1, filter: 'blur(0)' }}
      >
        <p className="mt-1.5 text-label-sm leading-relaxed text-ink-2">{prose}</p>
        <div className="mt-2">
          <Card />
        </div>
        <button
          type="button"
          className="mt-2 rounded-button bg-surface px-3 py-1.5 text-left text-xs leading-normal text-ink shadow-btn transition-colors duration-instant hover:bg-hover"
        >
          {pill}
        </button>
      </div>
    </div>
  )
}
