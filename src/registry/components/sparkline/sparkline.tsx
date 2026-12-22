'use client'

import {
  AnimatePresence,
  animate,
  motion,
  useInView,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useTransform,
} from 'motion/react'
import type { Variants } from 'motion/react'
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
} from '@/lib/tiles'
import type { ChartSurface } from '@/lib/tiles'
import { cn } from '@/lib/utils'

export interface SparklineProps {
  data: number[]
  label: string
  value?: string
  change?: string
  /**
   * Color of the plot and the change. `accent` colors the plot by value, along the chart ramp from
   * the lowest point to the highest; the others are one solid hue.
   */
  tone?: 'accent' | 'success' | 'warning' | 'danger'
  width?: number
  height?: number
  /** One label per point, such as a date. It replaces the change while that point is scrubbed. */
  labels?: string[]
  /** Formats a scrubbed point for the headline. Defaults to a grouped number. */
  formatValue?: (value: number, index: number) => string
  /** Fills the plot under the line with a solid block. */
  area?: boolean
  /** Pointer and keyboard scrubbing through the points. */
  interactive?: boolean
  /** `flood` makes the sparkline a coloured card that takes the colour of the value being read. */
  surface?: ChartSurface
}

/**
 * Copy that holds a number enters from the side it moved toward: a larger value rises from below, a
 * smaller one drops from above.
 */
const rise: Variants = {
  hidden: (direction: number) => ({
    opacity: 0,
    y: `${0.3 * direction}em`,
    filter: `blur(${motionTokens.blur.soft}px)`,
  }),
  shown: {
    opacity: 1,
    y: 0,
    filter: 'blur(0px)',
    transition: { duration: motionTokens.duration.standard, ease: [...motionTokens.ease.enter] },
  },
  gone: (direction: number) => ({
    opacity: 0,
    y: `${-0.3 * direction}em`,
    filter: `blur(${motionTokens.blur.subtle}px)`,
    transition: { duration: motionTokens.duration.fast, ease: [...motionTokens.ease.standard] },
  }),
}
const fade: Variants = {
  hidden: { opacity: 0, y: 0, filter: 'blur(0px)' },
  shown: {
    opacity: 1,
    y: 0,
    filter: 'blur(0px)',
    transition: { duration: motionTokens.duration.instant },
  },
  gone: {
    opacity: 0,
    y: 0,
    filter: 'blur(0px)',
    transition: { duration: motionTokens.duration.instant },
  },
}
const amountIn = (text: string) =>
  Number(/-?\d+(?:\.\d+)?/.exec(text.replace(/,/g, '').replace(/−/g, '-'))?.[0] ?? Number.NaN)
const grouped = new Intl.NumberFormat('en-US')
/** The first draw: one smooth stroke, slow at both ends like a pen. */
const draw = {
  duration: motionTokens.duration.considered * 1.75,
  ease: [...motionTokens.ease.inOut],
} as const
const quick = {
  duration: motionTokens.duration.fast,
  ease: [...motionTokens.ease.standard],
} as const

/** Tone colours for the change beside the headline. */
const toneText = {
  accent: 'text-accent-ink',
  success: 'text-green',
  warning: 'text-orange',
  danger: 'text-red',
} as const
/** The plot's colour for each tone but the accent, which takes the ramp. */
const toneColor = {
  success: 'var(--green)',
  warning: 'var(--orange)',
  danger: 'var(--red)',
} as const

/** Splits text into user-perceived characters, so a digit or letter never splits into code points. */
const graphemes = (text: string) =>
  Array.from(new Intl.Segmenter().segment(text), (part) => part.segment)

interface Chunk {
  slot: string
  key: string
  text: string
}
/**
 * A number keeps its unchanged digits still, keyed by place from the right. Words key on everything
 * up to them, so only the first changed word and what follows it roll.
 */
function chunksOf(text: string, whole: boolean): Chunk[] {
  if (!text) return []
  if (whole) return [{ slot: 'all', key: text, text }]
  if (!/\p{L}/u.test(text))
    return graphemes(text).map((char, index, all) => ({
      slot: `n${all.length - index}`,
      key: char,
      text: char,
    }))
  const words = text.split(/(?<=\s)/)
  return words.map((word, index) => ({
    slot: `w${index}`,
    key: words.slice(0, index + 1).join(''),
    text: word,
  }))
}

/**
 * Text that changes rolls in place, like a numeric content transition; `morph` springs the wrapper
 * to the new width so nothing beside it jumps.
 */
function Roll({
  text,
  direction,
  whole = false,
  morph = false,
  tone,
}: {
  text: string
  direction?: number
  whole?: boolean
  morph?: boolean
  tone?: string
}) {
  const reduceMotion = !!useReducedMotion()
  const sizer = useRef<HTMLSpanElement>(null)
  const width = useMotionValue<number | 'auto'>('auto')
  const [shown, setShown] = useState({ text, direction: 1 })
  if (shown.text !== text)
    setShown({ text, direction: direction ?? (amountIn(text) < amountIn(shown.text) ? -1 : 1) })
  useEffect(() => {
    const node = sizer.current
    if (!node || typeof ResizeObserver === 'undefined') return
    let measured: string | null = null
    // Layout size, not the transformed rect, so a scaling parent never leaves the text clipped. Only a new text springs; font loads jump.
    const observer = new ResizeObserver(([entry]) => {
      if (!entry) return
      const next = entry.borderBoxSize?.[0]?.inlineSize ?? node.offsetWidth
      if (measured !== null && measured !== node.textContent && !reduceMotion)
        animate(width, next, motionTokens.spring.morph)
      else width.jump(next)
      measured = node.textContent
    })
    observer.observe(node)
    return () => observer.disconnect()
  }, [morph, reduceMotion, width])
  const numeric = !whole && !/\p{L}/u.test(text)
  const variants = reduceMotion ? fade : rise
  const anchor = numeric ? 'right' : 'left'
  const piece = cn(
    'relative inline-block whitespace-pre',
    whole && 'max-w-full overflow-hidden align-top text-ellipsis',
  )
  return (
    <motion.span
      className="relative inline-flex max-w-full overflow-x-clip align-top whitespace-pre data-end:justify-end"
      data-end={numeric || undefined}
      data-whole={whole || undefined}
      style={morph ? { width } : undefined}
    >
      {morph && (
        <span
          ref={sizer}
          className="pointer-events-none invisible absolute top-0 left-0 whitespace-pre"
          aria-hidden="true"
        >
          {text}
        </span>
      )}
      {/* One flex item holds the pieces, so they stay inline and the text reads and copies as one string. */}
      <span className={piece}>
        <AnimatePresence mode="popLayout" initial={false} custom={shown.direction} anchorX={anchor}>
          {chunksOf(text, whole).map((chunk) => (
            <motion.span
              key={chunk.slot}
              className={piece}
              custom={shown.direction}
              variants={variants}
              initial="hidden"
              animate="shown"
              exit="gone"
            >
              <AnimatePresence
                mode="popLayout"
                initial={false}
                custom={shown.direction}
                anchorX={anchor}
              >
                <motion.span
                  key={`${tone ?? ''}${chunk.key}`}
                  className={cn(piece, tone)}
                  custom={shown.direction}
                  variants={variants}
                  initial="hidden"
                  animate="shown"
                  exit="gone"
                >
                  {chunk.text}
                </motion.span>
              </AnimatePresence>
            </motion.span>
          ))}
        </AnimatePresence>
      </span>
    </motion.span>
  )
}

type Point = [number, number]
/** Space kept above the highest and below the lowest point, so the end ring shows whole. */
const INSET = 6
/** The share of the plot an area keeps under its lowest point, so it stands as one solid block. */
const FOOT = 0.24

/**
 * The line in unit space: x runs 0 to 1, y is 0 at the lowest point and 1 at the highest. A flat
 * series runs through the middle.
 */
function shapeOf(data: number[]): Point[] {
  const min = Math.min(...data),
    span = Math.max(...data) - min
  return data.map((value, index) => [index / (data.length - 1), span ? (value - min) / span : 0.5])
}

/** Height of the line at x, straight between its points. */
function heightAt(shape: Point[], x: number) {
  let low = 0,
    high = shape.length - 1
  if (x <= shape[low]![0]) return shape[low]![1]
  if (x >= shape[high]![0]) return shape[high]![1]
  while (high - low > 1) {
    const middle = (low + high) >> 1
    if (shape[middle]![0] < x) low = middle
    else high = middle
  }
  const [x0, y0] = shape[low]!,
    [x1, y1] = shape[high]!
  return x1 === x0 ? y1 : y0 + ((y1 - y0) * (x - x0)) / (x1 - x0)
}

/** A height in unit space as a pixel position in a plot this tall. */
const yOn = (y: number, h: number, area: boolean) => {
  const foot = area ? h * FOOT : INSET
  return INSET + (1 - y) * (h - INSET - foot)
}

/** Everything drawn for one frame, in the chart's own pixels so strokes and rings stay round. */
function geometryOf(shape: Point[], w: number, h: number, at: number, area: boolean) {
  const points = shape.map(([x, y]): Point => [x * w, yOn(y, h, area)])
  const pairs = points.map(([x, y]) => `${x.toFixed(2)},${y.toFixed(2)}`)
  const corner = Math.min(TILE_RADIUS, h * FOOT)
  return {
    points,
    line: pairs.join(' '),
    fill: `M${pairs.join('L')}L${w},${h - corner}a${corner},${corner} 0 0 1 ${-corner},${corner}L${corner},${h}a${corner},${corner} 0 0 1 ${-corner},${-corner}Z`,
    cx: at * w,
    cy: yOn(heightAt(shape, at), h, area),
  }
}

/**
 * Where the pen is along the line once `progress` of its length is drawn, so the fill follows the
 * tip.
 */
function tipAt(points: Point[], progress: number) {
  const steps = points
    .slice(1)
    .map(([x, y], index) => Math.hypot(x - points[index]![0], y - points[index]![1]))
  let left = progress * steps.reduce((sum, step) => sum + step, 0)
  for (let index = 0; index < steps.length; index++) {
    const step = steps[index],
      from = points[index]![0]
    if (left <= step!) return from + (points[index + 1]![0] - from) * (step ? left / step : 1)
    left -= step!
  }
  return points.at(-1)![0]
}

export function Sparkline({
  data,
  label,
  value,
  change,
  tone = 'accent',
  width = 160,
  height = 52,
  labels,
  formatValue,
  area = true,
  interactive = true,
  surface = 'plain',
}: SparklineProps) {
  const safeData = data.length > 1 ? data : [data[0] ?? 0, data[0] ?? 0]
  const last = safeData.length - 1
  const key = safeData.join(',')
  const target = useMemo(() => shapeOf(key.split(',').map(Number)), [key])
  const description = `${label}: ${value ?? safeData[last]}. ${change ?? ''}`.trim()
  const uid = `sparkline${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  const ref = useRef<HTMLElement>(null)
  const plot = useRef<HTMLDivElement>(null)
  const inView = useInView(ref, { once: true, amount: 0.5 })
  const reduceMotion = !!useReducedMotion()
  const [box, setBox] = useState({ w: width, h: height })
  const [active, setActive] = useState<number | null>(null)
  const [landed, setLanded] = useState(false)
  const index = active === null ? null : Math.min(active, last)
  const [moved, setMoved] = useState({ index, direction: 1 })
  if (moved.index !== index)
    setMoved({
      index,
      direction: index === null || moved.index === null ? 1 : Math.sign(index - moved.index) || 1,
    })

  const [first] = useState(() => geometryOf(target, width, height, 1, area))
  const shape = useRef(target)
  const size = useRef(box)
  const drawn = useMotionValue(0),
    cursor = useMotionValue(1)
  const line = useMotionValue(first.line),
    fill = useMotionValue(first.fill),
    cursorX = useMotionValue(first.cx),
    cursorY = useMotionValue(first.cy),
    lit = useMotionValue(first.cx + 32),
    reveal = useMotionValue(0)
  const lineOpacity = useTransform(drawn, (progress) => (progress > 0.001 ? 1 : 0))

  // One writer for every drawn attribute: the morphing shape, the cursor, the pen and the measured size all repaint through here.
  const paint = useCallback(() => {
    const { w, h } = size.current,
      progress = drawn.get()
    const next = geometryOf(shape.current, w, h, cursor.get(), area)
    line.set(next.line)
    fill.set(next.fill)
    cursorX.set(next.cx)
    cursorY.set(next.cy)
    // The clip starts 16px left of the plot; at rest it also clears the line's end.
    lit.set(next.cx + (cursor.get() >= 1 ? 32 : 16))
    reveal.set(progress >= 1 ? w + 32 : tipAt(next.points, progress) + 16)
  }, [area, cursor, cursorX, cursorY, drawn, fill, line, lit, reveal])
  useMotionValueEvent(cursor, 'change', paint)
  useMotionValueEvent(drawn, 'change', paint)

  // The chart draws in its own pixels: measure the width, keep the height in proportion.
  useLayoutEffect(() => {
    const node = plot.current
    if (!node || typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(() => {
      const w = node.clientWidth
      if (w)
        setBox((current) =>
          Math.abs(current.w - w) < 0.5 ? current : { w, h: (w * height) / width },
        )
    })
    observer.observe(node)
    return () => observer.disconnect()
  }, [height, width])
  useLayoutEffect(() => {
    size.current = box
    paint()
  }, [box, paint])

  // The line draws left to right once it is seen, the fill follows the pen, then the end ring lands.
  useEffect(() => {
    // Reduced motion shows the finished line at once; the ring lands a frame later, after hydration has matched the server.
    if (reduceMotion) {
      drawn.jump(1)
      const frame = requestAnimationFrame(() => setLanded(true))
      return () => cancelAnimationFrame(frame)
    }
    if (!inView) return
    const controls = animate(drawn, 1, { ...draw, onComplete: () => setLanded(true) })
    return () => controls.stop()
  }, [drawn, inView, reduceMotion])

  // New data morphs the line from the shape on screen, on the x positions of both so a series that gains or loses points still flows.
  useEffect(() => {
    const from = shape.current
    if (from === target) return
    if (reduceMotion) {
      shape.current = target
      paint()
      return
    }
    const xs = [...new Set([...from, ...target].map(([x]) => x))].toSorted((a, b) => a - b)
    const start = xs.map((x) => heightAt(from, x)),
      goal = xs.map((x) => heightAt(target, x))
    const controls = animate(0, 1, {
      ...motionTokens.spring.smooth,
      onUpdate: (progress) => {
        shape.current = xs.map((x, at): Point => [
          x,
          start[at]! + (goal[at]! - start[at]!) * progress,
        ])
        paint()
      },
      onComplete: () => {
        shape.current = target
        paint()
      },
    })
    return () => controls.stop()
  }, [paint, reduceMotion, target])

  // The cursor springs to the scrubbed point and rides the line between points; leaving sends it home to the latest value.
  useEffect(() => {
    const to = index === null ? 1 : index / last
    if (reduceMotion) {
      cursor.jump(to)
      return
    }
    const controls = animate(cursor, to, motionTokens.spring.snappy)
    return () => controls.stop()
  }, [cursor, index, last, reduceMotion])

  const scrubbing = index !== null
  const format = (at: number) =>
    formatValue ? formatValue(safeData[at]!, at) : grouped.format(safeData[at]!)
  const point = format(index ?? last),
    when = labels?.[index ?? last]
  const headline = value === undefined ? undefined : scrubbing ? point : value
  const aside =
    index === null
      ? (change ?? '')
      : value === undefined
        ? [point, when].filter(Boolean).join(' · ')
        : (when ?? `${index + 1} of ${last + 1}`)
  const pointAt = (clientX: number) => {
    const rect = plot.current?.getBoundingClientRect()
    return rect?.width
      ? Math.max(0, Math.min(last, Math.round(((clientX - rect.left) / rect.width) * last)))
      : last
  }
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape' && scrubbing) {
      event.preventDefault()
      setActive(null)
      return
    }
    const from = index ?? last,
      page = Math.max(1, Math.round((last + 1) / 6))
    const next = (
      {
        ArrowLeft: from - 1,
        ArrowDown: from - 1,
        ArrowRight: from + 1,
        ArrowUp: from + 1,
        PageDown: from - page,
        PageUp: from + page,
        Home: 0,
        End: last,
      } as Record<string, number>
    )[event.key]
    if (next === undefined) return
    event.preventDefault()
    setActive(Math.max(0, Math.min(last, next)))
  }
  const scrub = interactive
    ? {
        role: 'slider',
        tabIndex: 0,
        'aria-label': `${label}, explore values`,
        'aria-valuemin': 1,
        'aria-valuemax': last + 1,
        'aria-valuenow': (index ?? last) + 1,
        'aria-valuetext': `${when ?? (index === null ? 'Latest' : `Point ${index + 1} of ${last + 1}`)}: ${point}`,
        onPointerDown: (event: PointerEvent<HTMLDivElement>) => setActive(pointAt(event.clientX)),
        onPointerMove: (event: PointerEvent<HTMLDivElement>) => {
          if (event.pointerType === 'mouse' || event.buttons) setActive(pointAt(event.clientX))
        },
        onPointerUp: (event: PointerEvent<HTMLDivElement>) => {
          if (event.pointerType !== 'mouse') setActive(null)
        },
        onPointerLeave: () => setActive(null),
        onPointerCancel: () => setActive(null),
        onBlur: () => setActive(null),
        onKeyDown,
      }
    : {}
  const flood = surface === 'flood'
  const ramp = rampDomain(safeData)
  const share = rampShare(safeData[index ?? last]!, ramp)
  const low = Math.min(...safeData),
    span = Math.max(...safeData) - low
  const rampY = (value: number, end: number) => yOn(span ? (value - low) / span : end, box.h, area)
  const plotColor = tone === 'accent' ? `url(#${uid}-ramp)` : toneColor[tone]
  // On the flood surface the area is a quiet tile, so the line along its top draws in ink.
  const lineColor = flood ? 'var(--ink)' : plotColor
  const markColor = flood ? 'var(--ink)' : tone === 'accent' ? rampColor(share) : toneColor[tone]
  // A solid area is its own edge; without one, and on flood, a line carries the shape.
  const lined = flood || !area
  const ringed = landed && (scrubbing || lined)
  const marks = (
    <>
      {area && (
        <motion.path
          className="transition-[fill] duration-standard ease-standard motion-reduce:transition-none"
          style={{ fill: flood ? rampColor(0) : plotColor }}
          d={fill}
          clipPath={`url(#${uid}-fill)`}
        />
      )}
      {lined && (
        <motion.polyline
          className="fill-none stroke-3 transition-[stroke] duration-standard ease-standard [stroke-linecap:round] [stroke-linejoin:round] motion-reduce:transition-none"
          points={line}
          style={{ stroke: lineColor, pathLength: drawn, opacity: lineOpacity }}
        />
      )}
    </>
  )
  return (
    <figure
      ref={ref}
      className={cn('m-0 grid min-w-0 gap-3 text-ink', flood && FLOOD_CARD)}
      style={flood ? floodStyle(share) : undefined}
      aria-label={description}
    >
      <figcaption className="flex min-w-0 items-baseline gap-2 text-(length:--text-sm) text-ink-2">
        <span className="min-w-0 overflow-hidden whitespace-nowrap">
          <Roll text={label} whole />
        </span>
        {headline !== undefined && (
          <strong className="ml-auto text-(length:--text-lg) font-medium tracking-body text-ink tabular-nums">
            <Roll text={headline} morph />
          </strong>
        )}
        {/* The scrubbed date is context, not a change, so it stays neutral whatever the tone. */}
        <small
          className={cn(
            'flex-none text-(length:--text-xs) font-medium tabular-nums transition-[color] duration-standard ease-standard motion-reduce:transition-none',
            toneText[tone],
          )}
        >
          <Roll
            text={aside}
            direction={scrubbing ? moved.direction : undefined}
            tone={scrubbing ? 'text-ink-2' : undefined}
            morph
          />
        </small>
      </figcaption>
      {/* The plot is the scrubber: hover or drag across it, or focus it and use the arrow keys. Vertical swipes still scroll the page. */}
      <div
        ref={plot}
        className="relative min-w-0 rounded-[calc(var(--radius-control)/2)] outline-none [-webkit-tap-highlight-color:transparent] focus-visible:[--focus-outline-offset:8px] data-interactive:cursor-default data-interactive:touch-pan-y data-interactive:select-none"
        data-interactive={interactive || undefined}
        {...scrub}
      >
        <svg
          className="block h-auto w-full overflow-visible"
          viewBox={`0 0 ${box.w} ${box.h}`}
          aria-hidden="true"
          focusable="false"
        >
          <defs>
            <clipPath id={`${uid}-lit`} clipPathUnits="userSpaceOnUse">
              <motion.rect x={-16} y={-16} width={lit} height={box.h + 32} />
            </clipPath>
            <clipPath id={`${uid}-fill`} clipPathUnits="userSpaceOnUse">
              <motion.rect x={-16} y={-16} width={reveal} height={box.h + 32} />
            </clipPath>
            {tone === 'accent' && (
              <RampGradient
                id={`${uid}-ramp`}
                low={rampY(ramp.low, 0)}
                high={rampY(ramp.high, 1)}
              />
            )}
          </defs>
          {!area && (
            <line
              className="stroke-line stroke-1"
              x1="0"
              y1={box.h - 0.5}
              x2={box.w}
              y2={box.h - 0.5}
            />
          )}
          {/* While scrubbing, the stretch after the cursor steps back, as if the later points have not happened yet. */}
          <motion.g
            initial={false}
            animate={{ opacity: scrubbing && landed ? 0.35 : 1 }}
            transition={reduceMotion ? { duration: 0 } : quick}
          >
            {marks}
          </motion.g>
          <g clipPath={`url(#${uid}-lit)`}>{marks}</g>
          {/* The scrubbed point stands on a stem through the area, or on a hairline without one. */}
          <motion.line
            className={area ? 'stroke-on-ramp stroke-2' : 'stroke-line-strong stroke-1'}
            x1={cursorX}
            x2={cursorX}
            y1={area ? cursorY : 0}
            y2={box.h}
            initial={false}
            animate={{ opacity: scrubbing ? 1 : 0 }}
            transition={reduceMotion ? { duration: 0 } : quick}
          />
          {/* The scrub handle. At rest it marks the latest point of a line; a solid area ends in its own edge. */}
          <motion.circle
            className="fill-surface transition-[stroke] duration-fast ease-standard motion-reduce:transition-none"
            style={{ stroke: markColor }}
            cx={cursorX}
            cy={cursorY}
            initial={false}
            animate={{
              opacity: ringed ? 1 : 0,
              r: ringed ? (scrubbing ? 6 : 4) : 0,
              strokeWidth: scrubbing ? 4 : 3,
            }}
            transition={
              reduceMotion ? { duration: 0 } : { ...motionTokens.spring.snappy, opacity: quick }
            }
          />
        </svg>
      </div>
    </figure>
  )
}

export default Sparkline
