'use client'

import { AnimatePresence, motion, useInView, useReducedMotion } from 'motion/react'
import { useId, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import type { KeyboardEvent, PointerEvent } from 'react'

import { motionTokens } from '@/lib/motion-tokens'
import { FLOOD_CARD, SERIES_HUES, floodStyle, rampColor, rampDomain, rampShare } from '@/lib/tiles'
import type { ChartSurface } from '@/lib/tiles'
import { cn } from '@/lib/utils'

export interface ScatterPoint {
  /** Stable identity; a point that keeps its key glides to its new place when the data changes. */
  key: string
  /** Name in the readout and the table, such as a feature or a page. */
  label: string
  x: number
  y: number
  /**
   * A third measure drawn as the point's area, which makes the plot a bubble chart. Without
   * `series` it colours the bubble too, along the chart ramp.
   */
  size?: number
  /** The key of the series the point belongs to. */
  series?: string
}

export interface ScatterSeries {
  key: string
  label: string
  /** Any CSS color. Defaults to the series palette, in order. */
  color?: string
}

/** Lines that split the plot into four labelled quadrants. */
export interface ScatterQuadrants {
  /** Where the vertical line stands: a value, or the median of the points' x. */
  x?: number | 'median'
  /** Where the horizontal line stands: a value, or the median of the points' y. */
  y?: number | 'median'
  /** Names of the quadrants: top left, top right, bottom left, bottom right. */
  labels?: [string, string, string, string]
}

/** The words the chart draws and reads out, for a language other than English. */
export interface ScatterPlotLabels {
  explore: (label: string) => string
  reset: string
  columnPoint: string
}

const DEFAULT_LABELS: ScatterPlotLabels = {
  explore: (label) => `${label}, explore each point`,
  reset: 'Reset zoom',
  columnPoint: 'Point',
}

/**
 * Use a scatter plot for the relationship between two measures, such as how many users adopt a
 * feature against how often they use it. Give points a `size` for a third measure (a bubble chart)
 * and `quadrants` to name the four corners the relationship falls into.
 */
export interface ScatterPlotProps {
  points: ScatterPoint[]
  series?: ScatterSeries[]
  /** What the plot shows, such as "Feature adoption against frequency". Names the chart. */
  label: string
  xLabel: string
  yLabel: string
  /** What `size` measures, such as "Users". Shown in the size legend and the readout. */
  sizeLabel?: string
  xScale?: 'linear' | 'log'
  formatX?: (value: number) => string
  formatY?: (value: number) => string
  formatSize?: (value: number) => string
  quadrants?: ScatterQuadrants
  /** Names the points with the largest size (or, without sizes, the furthest out) beside them. */
  labelPoints?: number
  height?: number
  locale?: string
  labels?: Partial<ScatterPlotLabels>
  /** `flood` makes the chart a coloured card that takes the colour of the value being read. */
  surface?: ChartSurface
  className?: string
}

const { spring, duration, ease, stagger } = motionTokens
const PAD = { top: 24, right: 16, bottom: 34, left: 48 }
const MIN_R = 4,
  MAX_R = 26,
  DOT_R = 6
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

const median = (values: number[]) => {
  const sorted = values.toSorted((a, b) => a - b)
  if (!sorted.length) return 0
  const mid = Math.floor(sorted.length / 2)
  return sorted.length % 2 ? sorted[mid]! : (sorted[mid - 1]! + sorted[mid]!) / 2
}

/** Nice ticks for a range: steps of 1, 2 or 5 per decade, about five of them. */
function niceTicks(low: number, high: number, log: boolean) {
  if (log) {
    const a = Math.floor(Math.log10(Math.max(low, 1e-9))),
      b = Math.ceil(Math.log10(Math.max(high, 1e-9)))
    const ticks: number[] = []
    for (let e = a; e <= b; e++)
      for (const m of b - a > 3 ? [1] : [1, 2, 5]) ticks.push(m * 10 ** e)
    return { min: 10 ** a, max: 10 ** b, ticks: ticks.filter((t) => t >= 10 ** a && t <= 10 ** b) }
  }
  const span = Math.max(high - low, Math.abs(high) || 1)
  const raw = span / 5,
    magnitude = 10 ** Math.floor(Math.log10(raw))
  const step = ([1, 2, 5, 10].find((f) => f * magnitude >= raw) ?? 10) * magnitude
  const min = Math.floor(low / step) * step,
    max = Math.ceil(high / step) * step
  const ticks: number[] = []
  for (let t = min; t <= max + step / 2; t += step) ticks.push(Number(t.toPrecision(12)))
  return { min, max: max === min ? min + step : max, ticks }
}

interface Domain {
  x: [number, number]
  y: [number, number]
}

export function ScatterPlot({
  points,
  series,
  label,
  xLabel,
  yLabel,
  sizeLabel,
  xScale = 'linear',
  formatX,
  formatY,
  formatSize,
  quadrants,
  labelPoints = 0,
  height = 320,
  locale = 'en-US',
  labels: labelsProp,
  surface = 'plain',
  className,
}: ScatterPlotProps) {
  const labels = { ...DEFAULT_LABELS, ...labelsProp }
  const reduced = useReducedMotionSafe()
  const id = useId()
  const rootRef = useRef<HTMLElement>(null)
  const plotRef = useRef<HTMLDivElement>(null)
  const inView = useInView(rootRef, { once: true, amount: 0.3 })
  const shown = inView || reduced
  const number = useMemo(
    () => new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }),
    [locale],
  )
  const compact = useMemo(
    () => new Intl.NumberFormat(locale, { notation: 'compact', maximumFractionDigits: 1 }),
    [locale],
  )
  const fx = formatX ?? ((v: number) => number.format(v))
  const fy = formatY ?? ((v: number) => number.format(v))
  const fs = formatSize ?? ((v: number) => number.format(v))
  const log = xScale === 'log'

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

  const valid = points.filter(
    (p) => Number.isFinite(p.x) && Number.isFinite(p.y) && (!log || p.x > 0),
  )
  const sizes = valid.flatMap((p) => (p.size !== undefined && p.size > 0 ? [p.size] : []))
  const maxSize = Math.max(0, ...sizes)
  const flood = surface === 'flood'
  const grouped = !!series?.length
  const hueOf = (at: number) => series?.[at]?.color ?? SERIES_HUES[at % SERIES_HUES.length]!
  // Area, not radius, follows the size, so a bubble twice the value looks twice as big.
  const radiusOf = (point: ScatterPoint) =>
    sizes.length && point.size !== undefined && maxSize > 0
      ? Math.max(MIN_R, Math.sqrt(point.size / maxSize) * MAX_R)
      : DOT_R

  const full = useMemo<Domain>(() => {
    const xs = valid.map((p) => p.x),
      ys = valid.map((p) => p.y)
    const nx = niceTicks(Math.min(...xs, log ? Infinity : 0), Math.max(...xs, log ? 1 : 0), log)
    const ny = niceTicks(Math.min(...ys, 0), Math.max(...ys, 1), false)
    return { x: [nx.min, nx.max], y: [ny.min, ny.max] }
  }, [valid, log])
  // Dragging a box zooms into it; the domain springs between ranges and Reset returns to the full view.
  const [zoom, setZoom] = useState<Domain | null>(null)
  const domain = zoom ?? full
  const xTicks = useMemo(() => {
    const t = niceTicks(domain.x[0], domain.x[1], log).ticks
    return t.filter((v) => v >= domain.x[0] && v <= domain.x[1])
  }, [domain, log])
  const yTicks = useMemo(
    () =>
      niceTicks(domain.y[0], domain.y[1], false).ticks.filter(
        (v) => v >= domain.y[0] && v <= domain.y[1],
      ),
    [domain],
  )
  const innerW = Math.max(0, width - PAD.left - PAD.right),
    innerH = height - PAD.top - PAD.bottom
  const tx = (v: number) => {
    const [a, b] = log ? domain.x.map((d) => Math.log10(Math.max(d, 1e-9))) : domain.x
    const t = ((log ? Math.log10(Math.max(v, 1e-9)) : v) - a!) / Math.max(1e-9, b! - a!)
    return PAD.left + t * innerW
  }
  const ty = (v: number) =>
    PAD.top + innerH - ((v - domain.y[0]) / Math.max(1e-9, domain.y[1] - domain.y[0])) * innerH
  const fromX = (px: number) => {
    const [a, b] = log ? domain.x.map((d) => Math.log10(Math.max(d, 1e-9))) : domain.x
    const v = a! + ((px - PAD.left) / Math.max(1, innerW)) * (b! - a!)
    return log ? 10 ** v : v
  }
  const fromY = (py: number) =>
    domain.y[0] + ((PAD.top + innerH - py) / Math.max(1, innerH)) * (domain.y[1] - domain.y[0])

  const qx = quadrants?.x === 'median' ? median(valid.map((p) => p.x)) : quadrants?.x
  const qy = quadrants?.y === 'median' ? median(valid.map((p) => p.y)) : quadrants?.y

  // A quadrant's name stands in its outer corner, or in the first of its other corners clear of points.
  const cornerOf = (name: string, at: number) => {
    const left = at % 2 === 0,
      top = at < 2
    const x0 = left || qx === undefined ? PAD.left : tx(qx),
      x1 = left && qx !== undefined ? tx(qx) : PAD.left + innerW
    const y0 = top || qy === undefined ? PAD.top : ty(qy),
      y1 = top && qy !== undefined ? ty(qy) : PAD.top + innerH
    const w = name.length * 9
    const corners = [
      { left, top },
      { left, top: !top },
      { left: !left, top },
      { left: !left, top: !top },
    ].map((corner) => ({
      x: corner.left ? x0 + 8 : x1 - 8,
      y: corner.top ? y0 + 14 : y1 - 8,
      left: corner.left,
    }))
    const clear = corners.find((corner) => {
      const from = corner.left ? corner.x : corner.x - w
      return valid.every((p) => {
        const dx = tx(p.x) - clamp(tx(p.x), from, from + w),
          dy = ty(p.y) - clamp(ty(p.y), corner.y - 10, corner.y)
        return Math.hypot(dx, dy) > radiusOf(p) + 2
      })
    })
    return clear ?? corners[0]!
  }

  // The points named beside them: the biggest bubbles, or the points furthest from the middle.
  const named = useMemo(() => {
    if (labelPoints <= 0) return new Set<string>()
    const mx = median(valid.map((p) => p.x)),
      my = median(valid.map((p) => p.y))
    const sx = Math.max(1e-9, Math.max(...valid.map((p) => Math.abs(p.x - mx)))),
      sy = Math.max(1e-9, Math.max(...valid.map((p) => Math.abs(p.y - my))))
    const rank = (p: ScatterPoint) =>
      sizes.length ? (p.size ?? 0) : Math.hypot((p.x - mx) / sx, (p.y - my) / sy)
    return new Set(
      valid
        .toSorted((a, b) => rank(b) - rank(a))
        .slice(0, labelPoints)
        .map((p) => p.key),
    )
  }, [labelPoints, valid, sizes.length])

  // The readout: the point nearest the pointer within reach, or the one the keyboard is on.
  const ordered = useMemo(() => valid.toSorted((a, b) => a.x - b.x || a.y - b.y), [valid])
  const [active, setActive] = useState<string | null>(null)
  const current = active ? valid.find((p) => p.key === active) : undefined
  // The flood surface follows the size of the point being read, or its y without sizes; at rest, the average.
  const readValues = sizes.length ? sizes : valid.map((p) => p.y)
  const shownValue =
    (sizes.length ? current?.size : current?.y) ??
    readValues.reduce((sum, value) => sum + value, 0) / Math.max(1, readValues.length)
  const ramp = rampDomain(readValues)
  // A group's colour names it. Bubbles without groups take the colour of their size instead.
  const colorOf = (point: ScatterPoint) =>
    !grouped && sizes.length && point.size !== undefined
      ? rampColor(rampShare(point.size, ramp))
      : hueOf(Math.max(0, series?.findIndex((s) => s.key === point.series) ?? 0))
  const [drag, setDrag] = useState<{ x0: number; y0: number; x1: number; y1: number } | null>(null)
  const local = (event: PointerEvent<HTMLDivElement>) => {
    const rect = plotRef.current?.getBoundingClientRect()
    return rect ? { x: event.clientX - rect.left, y: event.clientY - rect.top } : { x: 0, y: 0 }
  }
  const nearest = (x: number, y: number) => {
    let best: ScatterPoint | undefined,
      bestD = Infinity
    for (const p of valid) {
      const d = Math.hypot(tx(p.x) - x, ty(p.y) - y) - radiusOf(p)
      if (d < bestD) {
        bestD = d
        best = p
      }
    }
    return bestD < 28 ? best : undefined
  }
  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const { x, y } = local(event)
    if (drag) {
      setDrag({
        ...drag,
        x1: clamp(x, PAD.left, PAD.left + innerW),
        y1: clamp(y, PAD.top, PAD.top + innerH),
      })
      return
    }
    if (event.pointerType === 'mouse') setActive(nearest(x, y)?.key ?? null)
  }
  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    const { x, y } = local(event)
    if (event.pointerType !== 'mouse') {
      setActive(nearest(x, y)?.key ?? null)
      return
    }
    event.currentTarget.setPointerCapture(event.pointerId)
    setDrag({ x0: x, y0: y, x1: x, y1: y })
  }
  const onPointerUp = () => {
    if (!drag) return
    const w = Math.abs(drag.x1 - drag.x0),
      h = Math.abs(drag.y1 - drag.y0)
    // A box of a few pixels is a click, not a zoom.
    if (w > 12 && h > 12) {
      const xs = [fromX(Math.min(drag.x0, drag.x1)), fromX(Math.max(drag.x0, drag.x1))] as [
        number,
        number,
      ]
      const ys = [fromY(Math.max(drag.y0, drag.y1)), fromY(Math.min(drag.y0, drag.y1))] as [
        number,
        number,
      ]
      setZoom({ x: xs, y: ys })
    }
    setDrag(null)
  }
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const at = current ? ordered.indexOf(current) : -1
    const moves: Partial<Record<string, number>> = {
      ArrowRight: at + 1,
      ArrowUp: at + 1,
      ArrowLeft: at - 1,
      ArrowDown: at - 1,
      Home: 0,
      End: ordered.length - 1,
    }
    const next = moves[event.key]
    if (event.key === 'Escape') {
      event.preventDefault()
      if (zoom) setZoom(null)
      else setActive(null)
    } else if (next !== undefined && ordered.length) {
      event.preventDefault()
      setActive(ordered[clamp(next, 0, ordered.length - 1)]!.key)
    }
  }

  const readout = (p: ScatterPoint) =>
    `${p.label}: ${xLabel} ${fx(p.x)}, ${yLabel} ${fy(p.y)}${p.size !== undefined && sizeLabel ? `, ${sizeLabel} ${fs(p.size)}` : ''}`
  const step = reduced ? 0 : Math.min(stagger.item, 0.4 / Math.max(1, valid.length))
  const pointTransition = (at: number) =>
    reduced
      ? { duration: 0 }
      : {
          cx: spring.smooth,
          cy: spring.smooth,
          r: spring.smooth,
          opacity: { duration: duration.fast },
          scale: { ...spring.snappy, delay: shown ? at * step : 0 },
        }
  const inside = (p: ScatterPoint) =>
    p.x >= domain.x[0] && p.x <= domain.x[1] && p.y >= domain.y[0] && p.y <= domain.y[1]

  return (
    <figure
      ref={rootRef}
      className={cn(
        'm-0 grid min-w-0 grid-cols-[minmax(0,1fr)] gap-3 text-ink',
        flood && FLOOD_CARD,
        className,
      )}
      style={flood ? floodStyle(rampShare(shownValue, ramp)) : undefined}
      aria-labelledby={`${id}-t`}
    >
      <figcaption id={`${id}-t`} className="sr-only">
        {label}
      </figcaption>
      {(series && series.length > 1) || sizes.length ? (
        <div
          className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs leading-snug text-ink-2"
          aria-hidden="true"
        >
          {series &&
            series.length > 1 &&
            series.map((s, at) => (
              <span key={s.key} className="inline-flex items-center gap-1.5">
                <span className="size-2.5 rounded-full" style={{ backgroundColor: hueOf(at) }} />
                {s.label}
              </span>
            ))}
          {sizes.length > 0 && sizeLabel && (
            <span className="inline-flex items-center gap-2">
              {sizeLabel}
              <svg width={62} height={MAX_R} className="overflow-visible">
                {[0.15, 0.5, 1].map((f, at) => {
                  const r = Math.max(MIN_R, Math.sqrt(f) * MAX_R) / 2
                  return (
                    <circle
                      key={f}
                      cx={[5, 23, 49][at]}
                      cy={MAX_R / 2}
                      r={r}
                      className={cn(grouped && 'fill-ink-3')}
                      style={
                        grouped ? undefined : { fill: rampColor(rampShare(f * maxSize, ramp)) }
                      }
                    />
                  )
                })}
              </svg>
              <span className="tabular-nums">{compact.format(maxSize)}</span>
            </span>
          )}
        </div>
      ) : null}

      <div className="relative isolate min-w-0">
        <div
          ref={plotRef}
          className={cn(
            'relative min-w-0 touch-pan-y select-none',
            drag ? 'cursor-crosshair' : 'cursor-default',
          )}
          style={{ height }}
          onPointerMove={onPointerMove}
          onPointerDown={onPointerDown}
          onPointerUp={onPointerUp}
          onPointerCancel={() => setDrag(null)}
          onPointerLeave={() => {
            if (!drag) setActive(null)
          }}
          onDoubleClick={() => setZoom(null)}
          aria-hidden="true"
        >
          <svg className="block" width="100%" height={height}>
            <defs>
              <clipPath id={`${id}-clip`}>
                {/* Wide enough that a bubble at the edge of the domain is never cut. */}
                <rect
                  x={PAD.left - MAX_R}
                  y={PAD.top - MAX_R}
                  width={innerW + MAX_R * 2}
                  height={innerH + MAX_R}
                />
              </clipPath>
            </defs>
            {yTicks.map((t) => (
              <g key={`y${t}`}>
                <line
                  x1={PAD.left}
                  x2={PAD.left + innerW}
                  y1={Math.round(ty(t)) + 0.5}
                  y2={Math.round(ty(t)) + 0.5}
                  className="stroke-line stroke-1 [shape-rendering:crispEdges]"
                />
                <text
                  x={PAD.left - 8}
                  y={ty(t)}
                  textAnchor="end"
                  dominantBaseline="middle"
                  className="fill-ink-3 text-[length:var(--text-xs)] tabular-nums"
                >
                  {compact.format(t)}
                </text>
              </g>
            ))}
            {xTicks.map((t) => (
              <text
                key={`x${t}`}
                x={tx(t)}
                y={PAD.top + innerH + 16}
                textAnchor="middle"
                className="fill-ink-3 text-[length:var(--text-xs)] tabular-nums"
              >
                {compact.format(t)}
              </text>
            ))}
            <text
              x={PAD.left + innerW}
              y={height - 2}
              textAnchor="end"
              className="fill-ink-2 text-[length:var(--text-xs)]"
            >
              {xLabel} →
            </text>
            <text
              x={PAD.left}
              y={12}
              textAnchor="start"
              className="fill-ink-2 text-[length:var(--text-xs)]"
            >
              ↑ {yLabel}
            </text>
            <line
              x1={PAD.left}
              x2={PAD.left + innerW}
              y1={PAD.top + innerH + 0.5}
              y2={PAD.top + innerH + 0.5}
              className="stroke-line-strong stroke-1 [shape-rendering:crispEdges]"
            />
            <g clipPath={`url(#${id}-clip)`}>
              {/* Quadrant lines; the names stand over the guides, cased in the surface colour. */}
              {qx !== undefined && (
                <line
                  x1={tx(qx)}
                  x2={tx(qx)}
                  y1={PAD.top}
                  y2={PAD.top + innerH}
                  className="stroke-ink-3 stroke-1 [stroke-dasharray:4_4]"
                />
              )}
              {qy !== undefined && (
                <line
                  x1={PAD.left}
                  x2={PAD.left + innerW}
                  y1={ty(qy)}
                  y2={ty(qy)}
                  className="stroke-ink-3 stroke-1 [stroke-dasharray:4_4]"
                />
              )}
              {current && (
                <g className="pointer-events-none">
                  <line
                    x1={tx(current.x)}
                    x2={tx(current.x)}
                    y1={ty(current.y)}
                    y2={PAD.top + innerH}
                    className="stroke-ink stroke-[1.5] [stroke-dasharray:3_3]"
                  />
                  <line
                    x1={PAD.left}
                    x2={tx(current.x)}
                    y1={ty(current.y)}
                    y2={ty(current.y)}
                    className="stroke-ink stroke-[1.5] [stroke-dasharray:3_3]"
                  />
                </g>
              )}
              {quadrants?.labels?.map((name, at) => {
                const corner = cornerOf(name, at)
                return (
                  <text
                    key={name}
                    x={corner.x}
                    y={corner.y}
                    textAnchor={corner.left ? 'start' : 'end'}
                    className="fill-ink-3 stroke-surface stroke-4 text-[length:var(--text-xs)] font-medium tracking-wide uppercase [paint-order:stroke]"
                  >
                    {name}
                  </text>
                )
              })}
              {/* Largest first, so small points stay on top of big bubbles, each cut out by a 2px ring of the surface. */}
              {valid
                .toSorted((a, b) => radiusOf(b) - radiusOf(a))
                .map((p) => {
                  const on = current?.key === p.key
                  const dim = current !== undefined && !on
                  const color = on ? 'var(--ink)' : colorOf(p)
                  return (
                    <motion.circle
                      key={p.key}
                      className="stroke-surface stroke-4 [paint-order:stroke]"
                      style={{
                        fill: color,
                        originX: '50%',
                        originY: '50%',
                        transformBox: 'fill-box',
                      }}
                      initial={{ cx: tx(p.x), cy: ty(p.y), r: radiusOf(p), scale: 0, opacity: 0 }}
                      animate={{
                        cx: tx(p.x),
                        cy: ty(p.y),
                        r: radiusOf(p),
                        scale: shown ? (on ? 1.15 : 1) : 0,
                        opacity: shown ? (dim && grouped ? 0.35 : 1) : 0,
                      }}
                      transition={pointTransition(ordered.indexOf(p))}
                    />
                  )
                })}
              {valid
                .filter((p) => named.has(p.key) && inside(p))
                .map((p) => (
                  <motion.text
                    key={`n${p.key}`}
                    // A name past the middle of the plot reads leftward, so it stays inside.
                    textAnchor={tx(p.x) > PAD.left + innerW * 0.62 ? 'end' : 'start'}
                    dominantBaseline="middle"
                    className="pointer-events-none fill-ink stroke-surface stroke-[3px] text-[length:var(--text-xs)] font-medium [paint-order:stroke]"
                    initial={false}
                    animate={{
                      x:
                        tx(p.x) > PAD.left + innerW * 0.62
                          ? tx(p.x) - radiusOf(p) - 5
                          : tx(p.x) + radiusOf(p) + 5,
                      y: ty(p.y),
                      opacity: shown ? 1 : 0,
                    }}
                    transition={
                      reduced
                        ? { duration: 0 }
                        : {
                            x: spring.smooth,
                            y: spring.smooth,
                            opacity: { duration: duration.standard, delay: 0.3 },
                          }
                    }
                  >
                    {p.label}
                  </motion.text>
                ))}
            </g>
            {drag && (
              <rect
                x={Math.min(drag.x0, drag.x1)}
                y={Math.min(drag.y0, drag.y1)}
                width={Math.abs(drag.x1 - drag.x0)}
                height={Math.abs(drag.y1 - drag.y0)}
                className="fill-[color-mix(in_oklab,var(--accent)_10%,transparent)] stroke-accent stroke-1"
              />
            )}
          </svg>
        </div>

        {/* The readout sits in the corner away from the point, so it never covers what it describes. */}
        <AnimatePresence>
          {current && (
            <motion.div
              key="tip"
              className={cn(
                'pointer-events-none absolute z-5 rounded-control border border-tooltip-border bg-tooltip-bg px-3 pt-[7px] pb-2 text-tooltip-fg shadow-floating',
                tx(current.x) > width / 2 ? 'left-14' : 'right-4',
                ty(current.y) > height / 2 ? 'top-3' : 'bottom-12',
              )}
              initial={{ opacity: 0, scale: reduced ? 1 : 0.96 }}
              animate={{
                opacity: 1,
                scale: 1,
                transition: { duration: duration.fast, ease: [...ease.enter] },
              }}
              exit={{ opacity: 0, transition: { duration: duration.instant } }}
            >
              <span className="block text-sm leading-snug font-medium">{current.label}</span>
              <span className="grid grid-cols-[auto_auto] gap-x-3 text-xs leading-snug text-tooltip-muted tabular-nums">
                <span>{xLabel}</span>
                <span className="text-right text-tooltip-fg">{fx(current.x)}</span>
                <span>{yLabel}</span>
                <span className="text-right text-tooltip-fg">{fy(current.y)}</span>
                {current.size !== undefined && sizeLabel && (
                  <>
                    <span>{sizeLabel}</span>
                    <span className="text-right text-tooltip-fg">{fs(current.size)}</span>
                  </>
                )}
              </span>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {zoom && (
            <motion.button
              type="button"
              className="absolute top-1 right-1 rounded-control border border-line bg-surface px-2.5 py-1 text-xs font-medium text-ink-2 shadow-floating hover:bg-hover hover:text-ink"
              onClick={() => setZoom(null)}
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={reduced ? { duration: 0 } : spring.snappy}
            >
              {labels.reset}
            </motion.button>
          )}
        </AnimatePresence>

        {/* Keyboard reading: a slider over the points from left to right. */}
        <div
          className="pointer-events-none absolute inset-0 rounded-control outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
          role="slider"
          tabIndex={0}
          aria-label={labels.explore(label)}
          aria-orientation="horizontal"
          aria-valuemin={Math.min(1, ordered.length)}
          aria-valuemax={ordered.length}
          aria-valuenow={current ? ordered.indexOf(current) + 1 : Math.min(1, ordered.length)}
          aria-valuetext={current ? readout(current) : label}
          onKeyDown={onKeyDown}
          onBlur={() => setActive(null)}
        />
      </div>

      <div className="sr-only">
        <table>
          <caption>{label}</caption>
          <thead>
            <tr>
              <th scope="col">{labels.columnPoint}</th>
              <th scope="col">{xLabel}</th>
              <th scope="col">{yLabel}</th>
              {sizes.length > 0 && sizeLabel && <th scope="col">{sizeLabel}</th>}
            </tr>
          </thead>
          <tbody>
            {ordered.map((p) => (
              <tr key={p.key}>
                <th scope="row">{p.label}</th>
                <td>{fx(p.x)}</td>
                <td>{fy(p.y)}</td>
                {sizes.length > 0 && sizeLabel && <td>{p.size === undefined ? '' : fs(p.size)}</td>}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </figure>
  )
}

export default ScatterPlot
