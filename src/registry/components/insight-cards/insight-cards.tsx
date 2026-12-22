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

import { motionTokens } from '@/lib/motion-tokens'
import {
  FLOOD_CARD,
  RampGradient,
  TILE_RADIUS,
  floodStyle,
  rampColor,
  rampDomain,
  rampShare,
  straightPath,
} from '@/lib/tiles'
import type { ChartSurface } from '@/lib/tiles'
import { cn } from '@/lib/utils'

/* ─────────────────────────────────────────────────────────
 * INSIGHT CARDS
 * Embedded mini-visualizations in an "Insights N ‹ ›"
 * carousel.
 * ───────────────────────────────────────────────────────── */

const formatPercent = (v: number) => `${v > 0 ? '+' : ''}${v.toFixed(2)}%`
const formatCount = (v: number) => Math.round(v).toLocaleString('en-US')

/** A chart card: a plain one, or one filled with the ramp's colour at `share`. */
const cardProps = (surface: ChartSurface, share: number) =>
  surface === 'flood'
    ? { className: cn(FLOOD_CARD, 'min-h-[278px] p-3'), style: floodStyle(share) }
    : { className: 'min-h-[278px] rounded-card bg-surface p-3 shadow-hairline' }
/** The frame around a plot. A flood card holds its plot directly, so only its corners stay. */
const plotFrame = (surface: ChartSurface) =>
  cn('mt-2 overflow-hidden rounded-control', surface === 'plain' && 'bg-inset shadow-hairline')

/* inline @entity mention */
function Entity({ name, tone }: { name: string; tone: string }) {
  return (
    <span className="inline-flex items-center gap-1 align-baseline font-medium text-ink">
      <span className={`inline-block size-2.5 rounded-mark ${tone}`} />@{name}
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
  flood,
  rows,
}: {
  title?: string
  flood: boolean
  rows: Array<{ label: string; value: string; color: string }>
}) {
  return (
    <div
      className={cn(
        'flex items-center gap-3 rounded-control border px-[9px] py-[5px] text-caption whitespace-nowrap tabular-nums shadow-floating',
        flood
          ? 'border-line-strong bg-surface text-ink'
          : 'border-tooltip-border bg-tooltip-bg text-tooltip-fg',
      )}
    >
      {title && <span className="opacity-60">{title}</span>}
      {rows.map((row) => (
        <span key={row.label} className="inline-flex items-center gap-1.5">
          <span className="size-2 flex-[0_0_8px] rounded-mark" style={{ background: row.color }} />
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
  /** Any CSS colour, normally a series token. Without one the plot takes the ramp by value. */
  color?: string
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

/** Maps a value to unit space over the visible series and their levels. */
function unitOf(series: PlotSeries[], levels: PlotLevel[]) {
  const shown = series.some((s) => !s.hidden) ? series.filter((s) => !s.hidden) : series
  const keys = new Set(shown.map((s) => s.key))
  const values = [
    ...shown.flatMap((s) => s.values),
    ...levels.filter((l) => !l.series || keys.has(l.series)).map((l) => l.value),
  ]
  const low = Math.min(...values),
    high = Math.max(...values)
  const pad = (high - low) * 0.1 || 1
  return (v: number) => (v - low + pad) / (high - low + pad * 2)
}

function shapeOf(series: PlotSeries[], levels: PlotLevel[]): Shape {
  const unit = unitOf(series, levels)
  return { lines: series.map((s) => s.values.map(unit)), levels: levels.map((l) => unit(l.value)) }
}

const NO_LEVELS: PlotLevel[] = []

const mixShape = (from: Shape, to: Shape, t: number): Shape => ({
  lines: to.lines.map((line, s) => line.map((u, i) => (from.lines[s]?.[i] ?? u) * (1 - t) + u * t)),
  levels: to.levels.map((u, l) => (from.levels[l] ?? u) * (1 - t) + u * t),
})

/** A line's height at a cursor between two of its points. */
function heightAt(line: number[], cursor: number) {
  const from = Math.max(0, Math.min(line.length - 1, Math.floor(cursor)))
  const start = line[from] ?? 0
  return start + ((line[from + 1] ?? start) - start) * (cursor - from)
}

/**
 * A compact plot: a lone series is a solid area, several are bold lines in a clear channel, and
 * dashed levels mark a threshold or the latest values. Hover or drag to scrub, or focus it and use
 * the arrow keys. A ring marks the point read.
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
  surface,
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
  surface: ChartSurface
}) {
  const uid = `insight${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  const count = Math.max(2, ...series.map((s) => s.values.length))
  const last = count - 1
  const visible = series.filter((s) => !s.hidden)
  const flood = surface === 'flood'
  // A lone series fills its area, which is its own edge; on flood the area is quiet, so a line tops it.
  const lone = visible.length === 1
  const lined = flood || !lone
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
  const casings = useRef<Array<SVGPathElement | null>>([])
  const areas = useRef<Array<SVGPathElement | null>>([])
  const rings = useRef<Array<SVGGElement | null>>([])
  const lines = useRef<Array<SVGGElement | null>>([])
  const clip = useRef<SVGRectElement>(null)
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
      const d = straightPath(ys.map((u, i) => [xAt(i), yAt(u)] as const))
      strokes.current[s]?.setAttribute('d', d)
      casings.current[s]?.setAttribute('d', d)
      // The area stands on the foot of the plot with a tile's soft corners, less where the line runs low.
      const cornerAt = (u: number) => Math.max(0, Math.min(TILE_RADIUS, floor - yAt(u)))
      const l = cornerAt(ys[0] ?? 0),
        r = cornerAt(ys.at(-1) ?? 0)
      areas.current[s]?.setAttribute(
        'd',
        `${d}L${w - SIDE} ${floor - r}a${r} ${r} 0 0 1 ${-r} ${r}L${SIDE + l} ${floor}a${l} ${l} 0 0 1 ${-l} ${-l}Z`,
      )
    })
    shape.current.levels.forEach((u, l) => {
      lines.current[l]?.setAttribute('transform', `translate(0 ${yAt(u)})`)
    })
    clip.current?.setAttribute('width', `${drawn.get() * (w + SIDE * 2)}`)
    const cx = xAt(cursor.get())
    hair.current?.setAttribute('x1', `${cx}`)
    hair.current?.setAttribute('x2', `${cx}`)
    const alone = lone ? shape.current.lines[series.findIndex((s) => !s.hidden)] : undefined
    hair.current?.setAttribute('y1', `${alone ? yAt(heightAt(alone, cursor.get())) : 0}`)
    rings.current.forEach((ring, s) => {
      const line = shape.current.lines[s]
      if (ring && line)
        ring.setAttribute('transform', `translate(${cx} ${yAt(heightAt(line, cursor.get()))})`)
    })
    if (tip.current) {
      const half = tip.current.offsetWidth / 2
      const left = Math.max(4, Math.min(w - half * 2 - 4, cx - half))
      tip.current.style.transform = `translateX(${left}px)`
    }
  }, [bottom, cursor, drawn, last, lone, series, top])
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

  // The cursor springs to the scrubbed point and rides the lines between points; leaving sends it home to the latest value.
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
  const ramped = series.find((s) => !s.color)
  const ramp = rampDomain(ramped?.values ?? [])
  const rampY = (value: number) =>
    top + (1 - unitOf(series, levels)(value)) * (PLOT_HEIGHT - top - bottom)
  /** A series' area, its line, and the ring and swatch of its point being read. */
  const areaOf = (s: PlotSeries) => (flood ? rampColor(0) : (s.color ?? `url(#${uid}-ramp)`))
  const lineOf = (s: PlotSeries) =>
    flood && lone ? 'var(--ink)' : (s.color ?? `url(#${uid}-ramp)`)
  const markOf = (s: PlotSeries) =>
    flood && lone ? 'var(--ink)' : (s.color ?? rampColor(rampShare(s.values[at] ?? 0, ramp)))

  return (
    <div
      ref={plot}
      className="relative h-[166px] cursor-default touch-pan-y outline-none select-none [-webkit-tap-highlight-color:transparent] focus-visible:[--focus-outline-offset:-2px]"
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
      <svg
        className="absolute inset-0 block size-full overflow-visible"
        aria-hidden="true"
        focusable="false"
      >
        <defs>
          {ramped && (
            <RampGradient id={`${uid}-ramp`} low={rampY(ramp.low)} high={rampY(ramp.high)} />
          )}
          <clipPath id={`${uid}-draw`} clipPathUnits="userSpaceOnUse">
            <rect ref={clip} x={-SIDE} y={-16} width={0} height={PLOT_HEIGHT + 32} />
          </clipPath>
        </defs>
        {days && !lone && (
          <line
            className="stroke-line stroke-1 [shape-rendering:crispEdges]"
            x1={0}
            x2="100%"
            y1={PLOT_HEIGHT - bottom + 0.5}
            y2={PLOT_HEIGHT - bottom + 0.5}
          />
        )}
        <g clipPath={`url(#${uid}-draw)`}>
          {/* Levels run behind the data, so a value past one covers it. */}
          {levels.map((level, l) => {
            // A lone area ends at its own latest level, so only a threshold crosses it.
            const off =
              level.series !== undefined &&
              (lone || series.some((s) => s.key === level.series && s.hidden))
            return (
              <g
                key={level.key}
                ref={(node) => {
                  lines.current[l] = node
                }}
                className={cn(
                  'transition-opacity duration-standard ease-standard motion-reduce:transition-none',
                  off ? 'opacity-0' : 'opacity-100',
                )}
              >
                <line
                  className="[stroke-width:1.5] [stroke-dasharray:6_4]"
                  style={{ stroke: level.color }}
                  x2="100%"
                />
                {level.label && (
                  <text
                    className="text-micro font-semibold"
                    style={{ fill: level.color }}
                    x={SIDE}
                    y={-7}
                  >
                    {level.label}
                  </text>
                )}
              </g>
            )
          })}
          {/* Only a lone series fills its area: two would hide each other. */}
          {series.map((s, i) => (
            <path
              key={s.key}
              ref={(node) => {
                areas.current[i] = node
              }}
              className={cn(
                'stroke-none transition-opacity duration-standard ease-standard motion-reduce:transition-none',
                !s.hidden && lone ? 'opacity-100' : 'opacity-0',
              )}
              style={{ fill: areaOf(s) }}
            />
          ))}
          {/* The point read stands on a stem through its area, or on a hairline behind the lines. */}
          <motion.g initial={false} animate={{ opacity: scrubbing ? 1 : 0 }} transition={fade}>
            <line
              ref={hair}
              className={lone ? 'stroke-on-ramp stroke-2' : 'stroke-line-strong stroke-1'}
              y2={PLOT_HEIGHT - bottom}
            />
          </motion.g>
          {series.map((s, i) => (
            <g
              key={s.key}
              className={cn(
                'fill-none transition-opacity duration-standard ease-standard [stroke-linecap:round] [stroke-linejoin:round] motion-reduce:transition-none',
                s.hidden || !lined ? 'opacity-0' : 'opacity-100',
              )}
            >
              <path
                ref={(node) => {
                  casings.current[i] = node
                }}
                className={cn(
                  'stroke-6',
                  flood ? 'stroke-surface' : 'stroke-inset',
                  lone && 'opacity-0',
                )}
              />
              <path
                ref={(node) => {
                  strokes.current[i] = node
                }}
                className="stroke-3"
                style={{ stroke: lineOf(s) }}
              />
            </g>
          ))}
        </g>
        {/* Each ring rests on its line's latest point and becomes the scrub handle; a solid area shows it only while read. */}
        {series.map((s, i) => (
          <motion.g
            key={s.key}
            ref={(node: SVGGElement | null) => {
              rings.current[i] = node
            }}
            initial={false}
            animate={{ opacity: landed && !s.hidden && (lined || scrubbing) ? 1 : 0 }}
            transition={fade}
          >
            <motion.circle
              className="fill-surface"
              style={{ stroke: markOf(s) }}
              initial={false}
              animate={{ r: scrubbing ? 6 : 4, strokeWidth: scrubbing ? 4 : 3 }}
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
          flood={flood}
          rows={visible.map((s) => ({
            label: s.key,
            value: format(s.values[at] ?? 0),
            color: markOf(s),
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
  /** The line and tooltip colour, a CSS colour such as `var(--series-1)`. */
  color: string
}

const COMPARE_SERIES: CompareSeries[] = [
  {
    name: 'capydb.dev',
    values: [-2.9, -3.4, -3.05, -3.86, -3.52, -4.1, -3.82, -4.41],
    sub: '-2,378 visitors',
    tone: 'red',
    dot: 'bg-series-1',
    color: 'var(--series-1)',
  },
  {
    name: 'notdocs.dev',
    values: [0.22, 0.58, 0.42, 0.91, 0.76, 1.08, 0.96, 1.15],
    sub: '+617 visitors',
    tone: 'green',
    dot: 'bg-series-2',
    color: 'var(--series-2)',
  },
]

/* 1 — return comparison: 2 series, legend + big deltas + line chart */
function CompareCard({
  series = COMPARE_SERIES,
  surface = 'plain',
}: {
  series?: CompareSeries[]
  surface?: ChartSurface
}) {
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

  // A flood card follows the first series shown.
  const lead = plotted.find((s) => !s.hidden) ?? plotted[0]
  const share = rampShare(
    lead?.values[hoverIndex ?? lead.values.length - 1] ?? 0,
    rampDomain(series.flatMap((s) => s.values)),
  )

  return (
    <div {...cardProps(surface, share)}>
      <div className="flex items-center gap-4">
        {series.map((s) => (
          <div key={s.name} className="flex-1">
            <span className="flex items-center gap-1.5 text-caption text-ink-2">
              <span className={`size-2 rounded-mark ${s.dot}`} />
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
      <div className={plotFrame(surface)}>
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
            surface={surface}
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
                      'size-1.5 rounded-mark transition-opacity duration-fast',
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
function AnomalyCard({
  data: anomaly = ANOMALY_DATA,
  surface = 'plain',
}: {
  data?: AnomalyData
  surface?: ChartSurface
}) {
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
        values,
      },
    ],
    [metric, values],
  )
  const alert = useMemo(
    () => [{ key: 'alert', value: ANOMALY_ALERT[metric], color: 'var(--red)', label: 'Alert' }],
    [metric],
  )

  const share = rampShare(values[hoverIndex ?? values.length - 1] ?? 0, rampDomain(values))

  return (
    <div {...cardProps(surface, share)}>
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
      <div className={plotFrame(surface)}>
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
          surface={surface}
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
}

const ALLOCATION_SEGMENTS: AllocationSegment[] = [
  {
    name: 'Desktop',
    label: 'Desktop',
    pct: 62,
    amount: '11,309 visitors',
  },
  {
    name: 'Mobile',
    label: 'Mobile',
    pct: 33.3,
    amount: '6,074 visitors',
  },
  {
    name: 'Tablet',
    label: 'Tablet',
    pct: 4.7,
    amount: '857 visitors',
  },
]

/* 3 — allocation: hero number + segmented bar + legend (visitors by device) */
function AllocationCard({
  segments = ALLOCATION_SEGMENTS,
  surface = 'plain',
}: {
  segments?: AllocationSegment[]
  surface?: ChartSurface
}) {
  const [selected, setSelected] = useState(segments[0]!.name)
  const active = segments.find((segment) => segment.name === selected) ?? segments[0]
  const ramp = rampDomain(segments.map((segment) => segment.pct))
  const shareOf = (segment: AllocationSegment) => rampShare(segment.pct, ramp)
  // The selected segment is ink; the rest take the ramp's colour of their share.
  const paintOf = (segment: AllocationSegment) =>
    segment.name === selected
      ? { backgroundColor: 'var(--ink)', color: 'var(--surface)' }
      : { backgroundColor: rampColor(shareOf(segment)), color: 'var(--on-ramp)' }

  return (
    <div {...cardProps(surface, shareOf(active!))}>
      <span className="flex items-center gap-1.5 text-xs leading-normal font-medium text-ink">
        <span className="flex size-3.5 items-center justify-center rounded-full bg-ink text-[.67em] font-bold text-surface">
          D
        </span>
        Desktop share
      </span>
      <span className="mt-1 block text-title font-semibold tracking-body text-ink tabular-nums">
        {active!.amount}
      </span>
      <div className="mt-3 flex h-10 gap-1" role="group" aria-label="Allocation segments">
        {segments.map((s) => (
          <button
            key={s.name}
            type="button"
            aria-pressed={selected === s.name}
            aria-label={`${s.label}: ${s.pct}%`}
            onClick={() => setSelected(s.name)}
            className="@container h-full min-w-0 overflow-hidden transition-[background-color,color,transform] duration-standard ease-standard active:scale-[0.98] motion-reduce:transition-none"
            style={{
              ...paintOf(s),
              width: `${s.pct}%`,
              borderRadius: `min(${TILE_RADIUS}px, 30%)`,
            }}
          >
            <span className="hidden font-display text-label-sm font-semibold tabular-nums @min-[44px]:inline">
              {s.pct}%
            </span>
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
            <span className="size-2 rounded-mark" style={paintOf(s)} />
            {s.name} <span className="tabular-nums">{s.pct}%</span>
          </button>
        ))}
      </div>
      <div
        className={cn(
          'mt-3 min-h-16 rounded-control bg-inset px-2.5 py-2',
          surface === 'plain' && 'shadow-hairline',
        )}
      >
        <span className="block text-caption font-medium text-ink">{active!.label}</span>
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
  /** The page's chart card. It receives the carousel's `surface`, as every Iris chart takes one. */
  Card: React.ComponentType<{ surface?: ChartSurface }>
  pill: string
}

const PAGES: InsightPage[] = [
  {
    key: 'compare',
    prose: (
      <>
        The weakest website this week is <Entity name="capydb.dev" tone="bg-series-1" /> — down{' '}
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
        Most visits come from <Entity name="Desktop" tone="bg-ink" /> — it’s{' '}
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
  surface = 'plain',
}: {
  variant?: string
  pages?: InsightPage[]
  labels?: Partial<InsightCardsLabels>
  /** `flood` makes each page's chart a coloured card that takes the colour of the value being read. */
  surface?: ChartSurface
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
          <Card surface={surface} />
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
