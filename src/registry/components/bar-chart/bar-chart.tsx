'use client'

import {
  AnimatePresence,
  animate,
  cancelFrame,
  frame,
  motion,
  motionValue,
  useInView,
  useMotionValue,
  usePresence,
  useReducedMotion,
  useTransform,
} from 'motion/react'
import type { MotionValue, Variants } from 'motion/react'
import {
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react'
import type { KeyboardEvent, PointerEvent } from 'react'

import { AmbientLight, SweepGradient } from '@/lib/aurora'
import { motionTokens } from '@/lib/motion-tokens'
import { cn } from '@/lib/utils'

export interface BarChartDatum {
  /**
   * Stable identity, such as an ISO date. A bar whose key survives a data change keeps its place,
   * so switching ranges morphs instead of redrawing.
   */
  key: string
  /** Full label for the headline and screen readers, such as "Tue, Sep 15". */
  label: string
  /** Short label under the bar, such as "T" or "Sep 14". Leave it out to keep the axis quiet. */
  axisLabel?: string
  value: number
}

/** A bar made of several measures, one for each series. */
export interface BarChartSeriesDatum {
  /** Stable identity, such as an ISO date or a minute. See `BarChartDatum.key`. */
  key: string
  /** Full label for the headline and screen readers. */
  label: string
  /** Short label under the bar. */
  axisLabel?: string
  /** The value of each series, by series key. A missing value counts as zero. */
  values: Record<string, number | undefined>
}

export interface BarChartSeries {
  /** The key the values of this series are stored under in each datum. */
  key: string
  /** Name in the legend and the data table, such as "Pageviews". */
  label: string
  /** Any CSS color. Defaults to the series palette (`--series-1` to `--series-4`), in order. */
  color?: string
}

interface BarChartCommonProps {
  /** What is measured, such as "Active minutes". Names the chart for assistive technology. */
  label: string
  /** The range on show, such as "Sep 15–21, 2026". It rests under the headline. */
  period: string
  /** Unit after each value, such as "min". */
  unit?: string
  /** Headline label at rest, above the average. */
  averageLabel?: string
  /** Headline label while a bar is scrubbed. */
  valueLabel?: string
  /** Header of the first column in the data table read by screen readers. */
  categoryLabel?: string
  /** Draws the average as a reference line that springs to each new range. */
  showAverage?: boolean
  /** Plot height in pixels. */
  height?: number
  formatValue?: (value: number) => string
}

/**
 * Use a bar chart for one measure across a run of days, weeks, or months, when people compare each
 * period against the rest and against the average.
 *
 * With `series`, each bar holds several measures. `stacked` (the default) piles them into one
 * column whose height and headline are their total, such as events per day by event name. `grouped`
 * sets them side by side; the headline and the average then follow the first series, such as
 * visitors beside pageviews. A legend under the headline reads every series.
 *
 * A bar whose key is new joins on the right while the one whose key is gone leaves on the left, so
 * a live window (the last 30 minutes, refreshed) slides instead of redrawing.
 */
export type BarChartProps = BarChartCommonProps &
  (
    | { data: BarChartDatum[]; series?: undefined; layout?: undefined }
    | {
        data: BarChartSeriesDatum[]
        series: BarChartSeries[]
        /** How the series share a bar. */
        layout?: 'stacked' | 'grouped'
      }
  )

/** A bar as the chart draws it: one part per series, and the value the headline reads. */
interface Row {
  key: string
  label: string
  axisLabel?: string
  parts: number[]
  value: number
}

/** A series as the chart draws it. `null` color is the single measure, drawn in the accent. */
interface Lane {
  key: string
  label: string
  color: string | null
}

const { spring, duration, ease, blur, stagger } = motionTokens
/**
 * Motion drops inherited velocity on time-defined springs, so values that retarget mid-flight run
 * the same springs written as stiffness and damping.
 */
const physical = (
  { visualDuration, bounce }: { visualDuration: number; bounce: number },
  restDelta = 0.01,
) => {
  const root = (2 * Math.PI) / (visualDuration * 1.2)
  return {
    type: 'spring' as const,
    stiffness: root * root,
    damping: 2 * (1 - bounce) * root,
    restDelta,
    restSpeed: restDelta * 2,
  }
}
const settle = physical(spring.smooth)
const grow = physical(spring.morph)
const glide = physical(spring.snappy)
/** The zoom runs in fractions of the plot, so it rests far below a pixel. */
const zoom = physical(spring.smooth, 0.00001)
const collapse = physical({ visualDuration: duration.standard, bounce: 0 })
const fadeFast = { duration: duration.instant, ease: [...ease.standard] } as const
/**
 * Starts animations on the next frame, so the render that caused them never swallows a spring's
 * first frames. Returns a cleanup.
 */
function soon(start: () => { stop: () => void }) {
  let controls: { stop: () => void } | null = null
  const run = () => {
    controls = start()
  }
  frame.update(run)
  return () => {
    cancelFrame(run)
    controls?.stop()
  }
}

/**
 * Room above the top gridline, the share of each slot a bar fills, its widest size, and the radius
 * of its data end.
 */
const TOP = 12,
  FILL = 0.58,
  MAX_BAR = 28,
  RADIUS = 4
/** Grouped bars take more of their slot, and widen a little for each series past the first. */
const GROUP_FILL = 0.74,
  GROUP_EXTRA = 8
const PALETTE = ['var(--series-1)', 'var(--series-2)', 'var(--series-3)', 'var(--series-4)']
const grouped = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 })
const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value))
/** Splits text into user-perceived characters, so a digit or letter never splits into code points. */
const graphemes = (text: string) =>
  Array.from(new Intl.Segmenter().segment(text), (part) => part.segment)

/**
 * Clean gridlines: the smallest step of 1, 2, 3, or 5 that covers the data in four rows or fewer,
 * so shared steps survive a range change.
 */
function scaleFor(max: number) {
  const safe = Math.max(max, 1)
  const magnitude = 10 ** Math.floor(Math.log10(safe / 4))
  for (const factor of [1, 2, 3, 5, 10]) {
    const step = factor * magnitude,
      rows = Math.ceil(safe / step)
    if (rows <= 4)
      return { top: rows * step, ticks: Array.from({ length: rows + 1 }, (_, row) => row * step) }
  }
  return { top: safe, ticks: [0, safe] }
}

/**
 * The value axis: how far it reaches above zero (`top`) and below it (`floor`, zero unless some
 * value is negative). Both ride springs, so a new range slides the zero line and gridlines.
 */
interface Scale {
  top: MotionValue<number>
  floor: MotionValue<number>
}
/** Pixels per unit of value, and where zero sits, for a plot of this height. */
const ppuOf = (scale: Scale, height: number) =>
  (height - TOP) / Math.max(1e-9, scale.top.get() + scale.floor.get())
const yOf = (scale: Scale, height: number, value: number) =>
  TOP + (scale.top.get() - value) * ppuOf(scale, height)

/**
 * A column that hangs from zero to a softly rounded end below it: a negative value, such as churned
 * users. A segment over another one in a stack keeps square corners.
 */
function barPathDown(x: number, w: number, h: number, base: number, round = true) {
  if (w <= 0 || h <= 0.01) return `M${x.toFixed(2)} ${base}H${(x + Math.max(w, 0)).toFixed(2)}Z`
  const r = round ? Math.min(RADIUS, w / 2, h) : 0,
    bottom = base + h,
    f = (value: number) => value.toFixed(2)
  return `M${f(x)} ${f(base)}V${f(bottom - r)}A${f(r)} ${f(r)} 0 0 0 ${f(x + r)} ${f(bottom)}H${f(x + w - r)}A${f(r)} ${f(r)} 0 0 0 ${f(x + w)} ${f(bottom - r)}V${f(base)}Z`
}

/**
 * A column that grows from a square baseline to a softly rounded data end. A segment under another
 * one in a stack keeps square corners.
 */
function barPath(x: number, w: number, h: number, base: number, round = true) {
  if (w <= 0 || h <= 0.01) return `M${x.toFixed(2)} ${base}H${(x + Math.max(w, 0)).toFixed(2)}Z`
  const r = round ? Math.min(RADIUS, w / 2, h) : 0,
    top = base - h,
    f = (value: number) => value.toFixed(2)
  return `M${f(x)} ${f(base)}V${f(top + r)}A${f(r)} ${f(r)} 0 0 1 ${f(x + r)} ${f(top)}H${f(x + w - r)}A${f(r)} ${f(r)} 0 0 1 ${f(x + w)} ${f(top + r)}V${f(base)}Z`
}

/**
 * Slots count back from the latest bar, so the newest day stays pinned right while a longer range
 * zooms out to the left.
 */
function usePlace(place: number, reduced: boolean) {
  const value = useMotionValue(place)
  useEffect(() => {
    if (value.get() === place) return
    if (reduced) {
      value.jump(place)
      return
    }
    return soon(() => animate(value, place, settle))
  }, [place, reduced, value])
  return value
}

interface Frame {
  width: MotionValue<number>
  unit: MotionValue<number>
  /**
   * Slots the bars that stayed moved by in the last data change: 1 when a live window advanced by
   * one. A leaving bar keeps moving by as much, so it slides out instead of sinking in place.
   */
  drift: MotionValue<number>
}
const centerOf = ({ width, unit }: Frame, place: number) =>
  width.get() - (place + 0.5) * width.get() * unit.get()

function Bar({
  id,
  uid,
  place,
  parts,
  lanes,
  layout,
  delay,
  shown,
  active,
  scrubbing,
  frame,
  scale,
  height,
  reduced,
  net,
}: {
  id: string
  /** Prefix of the chart's gradient ids, which each segment's light is painted with. */
  uid: string
  place: number
  parts: number[]
  lanes: Lane[]
  layout: 'stacked' | 'grouped'
  delay: number
  shown: boolean
  active: boolean
  scrubbing: boolean
  frame: Frame
  scale: Scale
  height: number
  reduced: boolean
  /** Marks the bar's net, the sum of its parts of both signs, across the bar. */
  net: boolean
}) {
  const [isPresent, safeToRemove] = usePresence()
  // One amount per series. The parent keys a bar by its series count, so this list never changes length.
  const [amounts] = useState(() => parts.map(() => motionValue(0)))
  const slot = usePlace(place, reduced)
  const [firstDelay] = useState(delay)
  const grown = useRef(false)
  const remove = useRef(safeToRemove)
  useEffect(() => {
    remove.current = safeToRemove
  }, [safeToRemove])
  const targets = parts.join(',')

  // A bar grows once it is seen, each a beat after its neighbour; later values settle without a delay.
  useEffect(() => {
    if (!isPresent) return
    const values = targets.split(',').map(Number)
    if (reduced) {
      amounts.forEach((amount, at) => amount.jump(values[at] ?? 0))
      grown.current = true
      return
    }
    if (!shown) return
    const first = !grown.current
    grown.current = true
    return soon(() => {
      const controls = amounts.map((amount, at) =>
        animate(amount, values[at] ?? 0, first ? { ...grow, delay: firstDelay } : settle),
      )
      return { stop: () => controls.forEach((control) => control.stop()) }
    })
  }, [amounts, firstDelay, isPresent, reduced, shown, targets])

  // A leaving bar sinks into the baseline, faster than a bar grows, while the zoom or the window's slide carries it out of the plot.
  useEffect(() => {
    if (isPresent) return
    if (reduced) {
      remove.current?.()
      return
    }
    return soon(() => {
      const drift = frame.drift.get()
      const controls = [
        ...amounts.map((amount, at) =>
          animate(
            amount,
            0,
            at === 0 ? { ...collapse, onComplete: () => remove.current?.() } : collapse,
          ),
        ),
        ...(drift ? [animate(slot, slot.get() + drift, settle)] : []),
      ]
      return { stop: () => controls.forEach((control) => control.stop()) }
    })
  }, [amounts, frame, isPresent, reduced, slot])

  return (
    <g data-key={id} data-active={active || undefined}>
      {lanes.map((lane, at) => (
        <Segment
          key={lane.key}
          uid={uid}
          amounts={amounts}
          at={at}
          lane={lane}
          layout={layout}
          slot={slot}
          frame={frame}
          scale={scale}
          height={height}
          active={active}
          scrubbing={scrubbing}
        />
      ))}
      {net && <NetMark amounts={amounts} slot={slot} frame={frame} scale={scale} height={height} />}
    </g>
  )
}

/** The net of a bar whose parts rise and fall, as a short ink line across it. */
function NetMark({
  amounts,
  slot,
  frame: plot,
  scale,
  height,
}: {
  amounts: Array<MotionValue<number>>
  slot: MotionValue<number>
  frame: Frame
  scale: Scale
  height: number
}) {
  const d = useTransform(() => {
    const sum = amounts.reduce((total, amount) => total + amount.get(), 0)
    const w = Math.min(plot.width.get() * plot.unit.get() * FILL, MAX_BAR) + 6,
      center = centerOf(plot, slot.get()),
      y = Math.round(yOf(scale, height, sum)) + 0.5
    return `M${(center - w / 2).toFixed(2)} ${y}H${(center + w / 2).toFixed(2)}`
  })
  return <motion.path d={d} className="fill-none stroke-ink stroke-2 [stroke-linecap:round]" />
}

/** Below this the part of a stack counts as empty, so the part under it takes the rounded end. */
const EMPTY = 0.001

function Segment({
  uid,
  amounts,
  at,
  lane,
  layout,
  slot,
  frame: plot,
  scale,
  height,
  active,
  scrubbing,
}: {
  uid: string
  amounts: Array<MotionValue<number>>
  at: number
  lane: Lane
  layout: 'stacked' | 'grouped'
  slot: MotionValue<number>
  frame: Frame
  scale: Scale
  height: number
  active: boolean
  scrubbing: boolean
}) {
  // Where the part sits: its left edge and width, the edge it grows from, its length, whether it
  // hangs below zero, and whether it is the outermost part of its sign, which takes the rounded end.
  const place = () => {
    // Every amount is read on every run, so the shapes follow each of them.
    const values = amounts.map((amount) => amount.get())
    const w = plot.width.get() * plot.unit.get(),
      ratio = ppuOf(scale, height),
      zero = yOf(scale, height, 0),
      center = centerOf(plot, slot.get()),
      count = values.length,
      value = values[at] ?? 0,
      own = Math.abs(value) * ratio,
      down = value < 0
    if (layout === 'grouped' && count > 1) {
      const total = Math.min(w * GROUP_FILL, MAX_BAR + GROUP_EXTRA * (count - 1)),
        gap = Math.min(2, total * 0.08),
        size = (total - gap * (count - 1)) / count
      return {
        x: center - total / 2 + at * (size + gap),
        size,
        base: zero,
        h: own,
        down,
        outer: true,
      }
    }
    // A stacked part rests on the parts of its sign before it, a hairline apart: positive parts rise
    // from zero and negative ones hang below it, and only the outermost of each is rounded.
    const size = Math.min(w * FILL, MAX_BAR),
      x = center - size / 2
    if (down) {
      const below = values.slice(0, at).reduce((sum, v) => sum + Math.max(0, -v), 0)
      const gap = below > EMPTY && own > 1 ? 1 : 0
      const outer = values.slice(at + 1).every((v) => v >= -EMPTY)
      return { x, size, base: zero + below * ratio + gap, h: own - gap, down, outer }
    }
    const below = values.slice(0, at).reduce((sum, v) => sum + Math.max(0, v), 0)
    const gap = below > EMPTY && own > 1 ? 1 : 0
    const outer = values.slice(at + 1).every((v) => v <= EMPTY)
    return { x, size, base: zero - below * ratio - gap, h: own - gap, down, outer }
  }
  const d = useTransform(() => {
    const { x, size, base, h, down, outer } = place()
    return down ? barPathDown(x, size, h, base, outer) : barPath(x, size, h, base, outer)
  })
  // Aurora: each part is a pillar of light, full at its data end and fading toward zero, so its
  // gradient turns over with the sign of its value.
  const fill = useTransform(() =>
    (amounts[at]?.get() ?? 0) < 0 ? `url(#${uid}-${at}-down)` : `url(#${uid}-${at}-up)`,
  )
  // A bright cap across the data end of the outermost part; none on an empty bar.
  const cap = useTransform(() => {
    const { x, size, base, h, down, outer } = place()
    if (!outer || h < 1.5 || size <= 0) return 'M0 0'
    const r = Math.min(RADIUS, size / 2, h),
      y = down ? base + h - 1 : base - h + 1
    return `M${(x + r).toFixed(2)} ${y.toFixed(2)}H${(x + size - r).toFixed(2)}`
  })
  const color = lane.color ?? 'var(--accent)'
  // The scrubbed bar brightens while its neighbours step back; the glow is stronger on a dark surface.
  return (
    <g
      className={cn(
        'transition-opacity duration-fast ease-standard motion-reduce:transition-none',
        active ? 'opacity-100' : scrubbing ? 'opacity-35' : 'opacity-85 dark:opacity-90',
      )}
    >
      <motion.path style={{ fill }} d={d} />
      <motion.path
        className={cn(
          'fill-none stroke-6 transition-opacity duration-fast ease-standard [stroke-linecap:round] motion-reduce:transition-none',
          active ? 'opacity-45 dark:opacity-60' : 'opacity-20 dark:opacity-35',
        )}
        style={{ stroke: color }}
        d={cap}
      />
      <motion.path
        className="fill-none stroke-2 [stroke-linecap:round]"
        style={{ stroke: color }}
        d={cap}
      />
    </g>
  )
}

/**
 * A value on the axis: its gridline and label ride the scale, so a taller range slides them down
 * while new rows fade in above.
 */
function useRowY(value: number, scale: Scale, height: number) {
  return useTransform(() => Math.round(yOf(scale, height, value)) + 0.5)
}

function Gridline({ value, scale, height }: { value: number; scale: Scale; height: number }) {
  const y = useRowY(value, scale, height)
  if (value === 0) return null
  return (
    <motion.line
      className="stroke-line stroke-1 [shape-rendering:crispEdges]"
      x1={0}
      x2="100%"
      y1={y}
      y2={y}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: fadeFast }}
      transition={{ duration: duration.standard, ease: [...ease.standard] }}
    />
  )
}

function TickLabel({
  value,
  scale,
  height,
  avoid,
  format,
}: {
  value: number
  scale: Scale
  height: number
  avoid: MotionValue<number> | null
  format: (value: number) => string
}) {
  const y = useRowY(value, scale, height)
  // A tick label makes way where the average label sits beside it.
  const opacity = useTransform(() =>
    avoid ? clamp((Math.abs(y.get() - avoid.get()) - 10) / 6, 0, 1) : 1,
  )
  return (
    <motion.span
      className="pointer-events-none absolute top-0 left-[10px] block h-0 whitespace-nowrap"
      style={{ y }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: fadeFast }}
      transition={{ duration: duration.standard, ease: [...ease.standard] }}
    >
      <motion.span
        className="block -translate-y-1/2 text-(length:--text-xs) leading-none text-ink-3 tabular-nums"
        style={{ opacity }}
      >
        {format(value)}
      </motion.span>
    </motion.span>
  )
}

function AxisLabel({
  text,
  size,
  shift,
  place,
  frame,
  reduced,
}: {
  text: string
  size: number
  shift: number
  place: number
  frame: Frame
  reduced: boolean
}) {
  const slot = usePlace(place, reduced)
  // Centred under its bar and carried by the zoom. A label at either end keeps the nudge that holds it inside the settled plot.
  const x = useTransform(() => centerOf(frame, slot.get()) - size / 2 + shift)
  return (
    <motion.span
      className="absolute top-2 left-0 text-(length:--text-xs) leading-none whitespace-nowrap text-ink-3 tabular-nums"
      style={{ x }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: fadeFast }}
      transition={{ duration: duration.standard, ease: [...ease.standard] }}
    >
      {text}
    </motion.span>
  )
}

/**
 * Axis labels that fit once the range has settled: every label, else every second, third, and so
 * on, counted back from the latest so the newest date always shows and spacing stays even.
 */
function fittingLabels(data: Row[], width: number, sizes: Record<string, number>) {
  const fitting = new Map<string, number>()
  if (!width) return fitting
  const count = Math.max(1, data.length)
  const labels = data
    .flatMap((item, index) => {
      const size = item.axisLabel ? sizes[item.axisLabel] : undefined
      if (size === undefined) return []
      const natural = width - (data.length - 1 - index + 0.5) * (width / count) - size / 2
      return [{ key: item.key, size, natural, left: clamp(natural, 0, Math.max(0, width - size)) }]
    })
    .toReversed()
  for (let stride = 1; stride <= labels.length; stride++) {
    const picked = labels.filter((_, rank) => rank % stride === 0)
    if (
      stride === labels.length ||
      picked.every(
        (label, rank) => rank === 0 || label.left + label.size + 10 <= picked[rank - 1]!.left,
      )
    ) {
      picked.forEach((label) => fitting.set(label.key, label.left - label.natural))
      break
    }
  }
  return fitting
}

/**
 * Changed text rises from a soft blur in the direction it moved, and leaves a little faster than it
 * arrives.
 */
const rise: Variants = {
  hidden: (direction: number) => ({
    opacity: 0,
    y: `${0.3 * direction}em`,
    filter: `blur(${blur.soft}px)`,
  }),
  shown: {
    opacity: 1,
    y: 0,
    filter: 'blur(0px)',
    transition: { duration: duration.standard, ease: [...ease.enter] },
  },
  gone: (direction: number) => ({
    opacity: 0,
    y: `${-0.3 * direction}em`,
    filter: `blur(${blur.subtle}px)`,
    transition: { duration: duration.instant, ease: [...ease.standard] },
  }),
}
const fade: Variants = {
  hidden: { opacity: 0, y: 0, filter: 'blur(0px)' },
  shown: { opacity: 1, y: 0, filter: 'blur(0px)', transition: { duration: duration.fast } },
  gone: { opacity: 0, y: 0, filter: 'blur(0px)', transition: { duration: duration.instant } },
}

function Swap({ text, direction, reduced }: { text: string; direction: number; reduced: boolean }) {
  return (
    <span className="relative block min-w-0">
      <AnimatePresence mode="popLayout" initial={false} custom={direction}>
        <motion.span
          key={text}
          className="block truncate"
          custom={direction}
          variants={reduced ? fade : rise}
          initial="hidden"
          animate="shown"
          exit="gone"
        >
          {text}
        </motion.span>
      </AnimatePresence>
    </span>
  )
}

/**
 * A number rolls digit by digit, keyed by place from the right, so unchanged digits hold still. Its
 * width springs to fit, so the unit beside it glides instead of jumping.
 */
function Roll({ text, direction, reduced }: { text: string; direction: number; reduced: boolean }) {
  const sizer = useRef<HTMLSpanElement>(null)
  const width = useMotionValue<number | 'auto'>('auto')
  useLayoutEffect(() => {
    const node = sizer.current
    if (!node || typeof ResizeObserver === 'undefined') return
    let measured: string | null = null
    // Only a new value springs; a late web font or a resize jumps straight to fit.
    const observer = new ResizeObserver(() => {
      const next = node.offsetWidth
      if (measured !== null && measured !== node.textContent && !reduced) animate(width, next, grow)
      else width.jump(next)
      measured = node.textContent
    })
    observer.observe(node)
    return () => observer.disconnect()
  }, [reduced, width])
  const chars = graphemes(text)
  const variants = reduced ? fade : rise
  return (
    <motion.span
      className="relative inline-flex justify-end overflow-x-clip overflow-y-visible whitespace-pre"
      style={{ width }}
    >
      <span
        ref={sizer}
        className="pointer-events-none invisible absolute top-0 left-0 whitespace-pre"
        aria-hidden="true"
      >
        {text}
      </span>
      <span className="relative inline-flex flex-none">
        <AnimatePresence mode="popLayout" initial={false} custom={direction} anchorX="right">
          {chars.map((char, index) => (
            <motion.span
              key={`p${chars.length - index}`}
              className="relative inline-block whitespace-pre"
              custom={direction}
              variants={variants}
              initial="hidden"
              animate="shown"
              exit="gone"
            >
              <AnimatePresence mode="popLayout" initial={false} custom={direction} anchorX="right">
                <motion.span
                  key={char}
                  className="relative inline-block whitespace-pre"
                  custom={direction}
                  variants={variants}
                  initial="hidden"
                  animate="shown"
                  exit="gone"
                >
                  {char}
                </motion.span>
              </AnimatePresence>
            </motion.span>
          ))}
        </AnimatePresence>
      </span>
    </motion.span>
  )
}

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

const DEFAULT_FORMAT_VALUE: NonNullable<BarChartProps['formatValue']> = (value) =>
  grouped.format(value)

/** The bars and series as the chart draws them, from either shape of props. */
function useRows(props: BarChartProps, label: string) {
  const { data, series, layout } = props
  return useMemo(() => {
    if (series === undefined) {
      const lanes: Lane[] = [{ key: 'value', label, color: null }]
      return {
        lanes,
        layout: 'stacked' as const,
        rows: data.map((item): Row => ({
          ...item,
          parts: [item.value],
          value: item.value,
        })),
      }
    }
    const lanes: Lane[] = series.map((item, at) => ({
      key: item.key,
      label: item.label,
      color: item.color ?? PALETTE[at % PALETTE.length]!,
    }))
    const shape = layout ?? 'stacked'
    return {
      lanes,
      layout: shape,
      rows: data.map((item): Row => {
        const parts = lanes.map((lane) => item.values[lane.key] ?? 0)
        return {
          key: item.key,
          label: item.label,
          axisLabel: item.axisLabel,
          parts,
          value: shape === 'grouped' ? (parts[0] ?? 0) : parts.reduce((sum, part) => sum + part, 0),
        }
      }),
    }
  }, [data, label, layout, series])
}

export function BarChart(props: BarChartProps) {
  const {
    label,
    period,
    unit = '',
    averageLabel = 'Daily average',
    valueLabel = 'Total',
    categoryLabel = 'Day',
    showAverage = true,
    height = 176,
    formatValue = DEFAULT_FORMAT_VALUE,
  } = props
  const { rows: data, lanes, layout } = useRows(props, label)
  const multi = lanes[0]?.color !== null
  const reduced = useReducedMotionSafe()
  const figure = useRef<HTMLElement>(null)
  const plot = useRef<HTMLDivElement>(null)
  const inView = useInView(figure, { once: true, amount: 0.35 })
  const titleId = useId()
  // SVG ids are referenced from url(#…), so they keep to letters, digits and dashes.
  const uid = `bc${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  const count = Math.max(data.length, 1),
    last = data.length - 1
  const average = data.length ? data.reduce((sum, item) => sum + item.value, 0) / data.length : 0
  const laneAverages = lanes.map((_, at) =>
    data.length ? data.reduce((sum, item) => sum + (item.parts[at] ?? 0), 0) / data.length : 0,
  )
  // Grouped bars stand side by side, so the scale covers the tallest single part; stacked bars, the
  // sum of their parts of each sign. Negative values hang below a zero line.
  const reach = (item: Row, sign: 1 | -1) =>
    layout === 'grouped'
      ? Math.max(0, ...item.parts.map((part) => part * sign))
      : item.parts.reduce((sum, part) => sum + Math.max(0, part * sign), 0)
  const peak = data.reduce((max, item) => Math.max(max, reach(item, 1)), 0)
  const trough = data.reduce((max, item) => Math.max(max, reach(item, -1)), 0)
  const diverging = trough > 0
  const { top, floor, ticks } = useMemo(() => {
    if (trough <= 0) return { ...scaleFor(peak), floor: 0 }
    // One step for both sides, chosen from the larger, so gridlines are evenly spaced through zero.
    const both = scaleFor(Math.max(peak, trough))
    const step = both.ticks[1] ?? both.top
    const up = Math.ceil(peak / step) * step,
      down = Math.ceil(trough / step) * step
    const marks: number[] = []
    for (let t = -down; t <= up + step / 2; t += step) marks.push(Number(t.toPrecision(12)))
    return { top: up, floor: down, ticks: marks }
  }, [peak, trough])
  const signature = data.map((item) => item.key).join('|')
  const suffix = unit ? ` ${unit}` : ''

  // Bars that join an existing chart grow outward from the ones that stayed; the first reveal runs left to right.
  const [known, setKnown] = useState(() => ({
    signature,
    order: data.map((item) => item.key),
    fresh: new Map<string, number>(),
    shift: 0,
  }))
  const [active, setActive] = useState<number | null>(null)
  if (known.signature !== signature) {
    const before = new Map(known.order.map((key, at) => [key, known.order.length - 1 - at]))
    const incoming = data
      .map((item, index) => ({ key: item.key, place: last - index }))
      .filter((item) => !before.has(item.key))
      .toSorted((a, b) => a.place - b.place)
    const step = Math.min(stagger.item, 0.32 / Math.max(1, incoming.length))
    // How far the bars that stayed moved: a live window that advanced by one minute moves them one slot left.
    const stayed = data.findIndex((item) => before.has(item.key))
    const shift = stayed === -1 ? 0 : last - stayed - before.get(data[stayed]!.key)!
    // A scrubbed bar that stays keeps the readout as the window moves under it.
    const scrubbedKey = active === null ? null : known.order[active]
    const kept =
      scrubbedKey === undefined || scrubbedKey === null
        ? -1
        : data.findIndex((item) => item.key === scrubbedKey)
    setKnown({
      signature,
      order: data.map((item) => item.key),
      fresh: new Map(incoming.map((item, rank) => [item.key, rank * step])),
      shift,
    })
    setActive(kept === -1 ? null : kept)
  }
  // A new range is announced once, when the period it covers changes; a live window that only moves stays quiet.
  const [announced, setAnnounced] = useState({ period, text: '' })
  if (announced.period !== period)
    setAnnounced({
      period,
      text: `${period}. ${averageLabel} ${formatValue(Math.round(average))}${suffix}.`,
    })
  const revealStep = Math.min(stagger.item, 0.36 / count)
  const index = active === null ? null : Math.min(active, last)
  const scrubbing = index !== null && last >= 0
  const shownValue = scrubbing ? data[index]!.value : average
  // Headline copy moves the way the data did: a larger value rises from below, a later day arrives from below too.
  const [trend, setTrend] = useState({ value: shownValue, index, valueWay: 1, indexWay: 1 })
  if (trend.value !== shownValue || trend.index !== index)
    setTrend({
      value: shownValue,
      index,
      valueWay: shownValue === trend.value ? trend.valueWay : shownValue > trend.value ? 1 : -1,
      indexWay: index === null || trend.index === null ? 1 : Math.sign(index - trend.index) || 1,
    })

  const width = useMotionValue(0)
  const unitShare = useMotionValue(1 / count)
  const scaleTop = useMotionValue(top)
  const scaleFloor = useMotionValue(floor)
  const scale = useMemo<Scale>(() => ({ top: scaleTop, floor: scaleFloor }), [scaleTop, scaleFloor])
  const mean = useMotionValue(0)
  const cursor = useMotionValue(0)
  const drift = useMotionValue(0)
  const frame = useMemo(() => ({ width, unit: unitShare, drift }), [width, unitShare, drift])
  // Read by the bars that leave in this change, before their exit starts on the next frame.
  useLayoutEffect(() => {
    drift.set(known.shift)
  }, [drift, known])

  // The chart draws in its own pixels; the width is read before paint and followed on resize. Axis labels wait for it, then thin out where they would collide.
  const [plotWidth, setPlotWidth] = useState(0)
  const [labelSizes, setLabelSizes] = useState<Record<string, number>>({})
  const measure = useRef<HTMLSpanElement>(null)
  const labelTexts = [
    ...new Set(data.map((item) => item.axisLabel).filter((text): text is string => !!text)),
  ].join('\n')
  useLayoutEffect(() => {
    const node = plot.current,
      ruler = measure.current
    if (!node || !ruler) return
    const read = () => {
      width.set(node.clientWidth)
      setPlotWidth(node.clientWidth)
      const sizes: Record<string, number> = {}
      ruler.querySelectorAll<HTMLElement>('[data-text]').forEach((item) => {
        sizes[item.dataset.text ?? ''] = item.offsetWidth
      })
      setLabelSizes((current) =>
        Object.keys(sizes).every((text) => current[text] === sizes[text]) ? current : sizes,
      )
    }
    read()
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(read)
    observer.observe(node)
    observer.observe(ruler)
    return () => observer.disconnect()
  }, [labelTexts, width])
  const shownLabels = useMemo(
    () => fittingLabels(data, plotWidth, labelSizes),
    [data, plotWidth, labelSizes],
  )

  // A new range zooms the time axis around the latest bar, rescales the gridlines, and moves the average, all on springs that can be retargeted mid-flight.
  useEffect(() => {
    if (reduced) {
      unitShare.jump(1 / count)
      scaleTop.jump(top)
      scaleFloor.jump(floor)
      return
    }
    return soon(() => {
      const controls = [
        animate(unitShare, 1 / count, zoom),
        animate(scaleTop, top, settle),
        animate(scaleFloor, floor, settle),
      ]
      return { stop: () => controls.forEach((control) => control.stop()) }
    })
  }, [count, floor, reduced, scaleFloor, scaleTop, top, unitShare])
  // The average rises with the first bars, then springs to each new range.
  const meanStarted = useRef(false)
  useEffect(() => {
    if (reduced) {
      mean.jump(average)
      return
    }
    if (!inView) return
    const first = !meanStarted.current
    meanStarted.current = true
    return soon(() => animate(mean, average, first ? { ...settle, delay: 0.12 } : settle))
  }, [average, inView, mean, reduced])

  // The cursor appears on the first scrubbed bar and glides between the ones after it.
  const wasScrubbing = useRef(false)
  useEffect(() => {
    if (index === null) {
      wasScrubbing.current = false
      return
    }
    const place = last - index
    if (reduced || !wasScrubbing.current) cursor.jump(place)
    wasScrubbing.current = true
    if (reduced) return
    const controls = animate(cursor, place, glide)
    return () => controls.stop()
  }, [cursor, index, last, reduced])

  const cursorX = useTransform(() => Math.round(centerOf(frame, cursor.get())) + 0.5)
  // The scrubbed bar stands in a soft column of light as wide as its slot.
  const beamWidth = useTransform(() => frame.width.get() * frame.unit.get())
  const beamX = useTransform(() => centerOf(frame, cursor.get()) - beamWidth.get() / 2)
  const meanY = useTransform(() => Math.round(yOf(scale, height, mean.get())) + 0.5)
  const zeroY = useTransform(() => Math.round(yOf(scale, height, 0)) + 0.5)
  const meanText = useTransform(() => `Avg ${formatValue(Math.round(mean.get()))}`)

  const pointAt = (clientX: number) => {
    const rect = plot.current?.getBoundingClientRect()
    if (!rect?.width) return last
    const place = Math.floor(((rect.right - clientX) / rect.width) * count)
    return clamp(last - place, 0, last)
  }
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape' && scrubbing) {
      event.preventDefault()
      setActive(null)
      return
    }
    const from = index ?? last + 1,
      page = Math.min(7, count)
    const next = (
      {
        ArrowLeft: from - 1,
        ArrowDown: from - 1,
        ArrowRight: index === null ? last : from + 1,
        ArrowUp: index === null ? last : from + 1,
        PageDown: from - page,
        PageUp: from + page,
        Home: 0,
        End: last,
      } as Record<string, number>
    )[event.key]
    if (next === undefined || last < 0) return
    event.preventDefault()
    setActive(clamp(next, 0, last))
  }
  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== 'mouse') event.currentTarget.setPointerCapture?.(event.pointerId)
    setActive(pointAt(event.clientX))
  }
  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'mouse' || event.buttons) setActive(pointAt(event.clientX))
  }
  const release = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== 'mouse') setActive(null)
  }

  const scrubbed = scrubbing ? data[index] : null
  const reading = scrubbed ?? data[last]
  const partsText = (item: Row) =>
    lanes.map((lane, at) => `${lane.label} ${formatValue(item.parts[at] ?? 0)}${suffix}`).join(', ')
  const valueText = reading
    ? multi
      ? `${reading.label}: ${partsText(reading)}`
      : `${reading.label}: ${formatValue(reading.value)}${suffix}`
    : 'No data'
  const highest = data.reduce<Row | null>(
    (best, item) => (!best || item.value > best.value ? item : best),
    null,
  )
  const lowest = data.reduce<Row | null>(
    (best, item) => (!best || item.value < best.value ? item : best),
    null,
  )
  const summary = `${label}, ${period}. ${averageLabel} ${formatValue(Math.round(average))}${suffix}.${highest ? ` Highest ${highest.label}, ${formatValue(highest.value)}${suffix}.` : ''}${lowest && lowest !== highest ? ` Lowest ${lowest.label}, ${formatValue(lowest.value)}${suffix}.` : ''}`
  const shown = inView || reduced
  const avoid = showAverage ? meanY : null

  return (
    <figure ref={figure} className="m-0 grid min-w-0 gap-5 text-ink" aria-labelledby={titleId}>
      <figcaption id={titleId} className="sr-only">
        {label}, {period}
      </figcaption>
      <div className="grid min-w-0 gap-0.5" aria-hidden="true">
        <span className="block min-h-[calc(1em*var(--leading-body))] text-sm leading-body text-ink-2">
          <Swap text={scrubbing ? valueLabel : averageLabel} direction={1} reduced={reduced} />
        </span>
        <span className="flex min-w-0 items-baseline gap-[6px] font-display text-3xl leading-display font-medium tracking-display tabular-nums">
          <Roll
            text={formatValue(scrubbing ? data[index]!.value : Math.round(average))}
            direction={trend.valueWay}
            reduced={reduced}
          />
          {unit && (
            <span className="font-body text-(length:--text-base) font-normal tracking-body text-ink-2">
              {unit}
            </span>
          )}
        </span>
        <span className="block min-h-[calc(1em*var(--leading-body))] text-sm leading-body text-ink-3">
          <Swap
            text={scrubbed ? scrubbed.label : period}
            direction={scrubbing ? trend.indexWay : 1}
            reduced={reduced}
          />
        </span>
        {multi && (
          <span className="mt-2 flex min-w-0 flex-wrap gap-x-4 gap-y-1 text-sm leading-body">
            {lanes.map((lane, at) => (
              <span key={lane.key} className="inline-flex min-w-0 items-baseline gap-[6px]">
                <span
                  className="size-2 flex-none -translate-y-px self-center rounded-full"
                  style={{ backgroundColor: lane.color ?? undefined }}
                />
                <span className="truncate text-ink-2">{lane.label}</span>
                <span className="font-medium text-ink tabular-nums">
                  <Roll
                    text={formatValue(
                      scrubbed ? (scrubbed.parts[at] ?? 0) : Math.round(laneAverages[at] ?? 0),
                    )}
                    direction={trend.valueWay}
                    reduced={reduced}
                  />
                </span>
              </span>
            ))}
          </span>
        )}
      </div>
      <div
        className="relative isolate grid min-w-0 grid-cols-[minmax(0,1fr)_52px] grid-rows-[auto_26px]"
        data-scrubbing={scrubbing || undefined}
      >
        <AmbientLight hues={lanes.map((lane) => lane.color ?? 'var(--accent)')} className="-z-1" />
        <div ref={plot} className="relative min-w-0 [grid-area:1/1]" style={{ height }}>
          <svg
            className="block overflow-hidden"
            width="100%"
            height={height}
            role="img"
            aria-label={summary}
          >
            {/* Aurora: one pillar of light per series and direction, full at the data end and faint at zero. Stacked parts fade less, so each part stays legible. */}
            <defs>
              {lanes.flatMap((lane, at) => {
                const color = lane.color ?? 'var(--accent)'
                const faint = `color-mix(in oklab, ${color} ${layout === 'stacked' && lanes.length > 1 ? 50 : 22}%, transparent)`
                return [
                  <SweepGradient
                    key={`u${lane.key}`}
                    id={`${uid}-${at}-up`}
                    vertical
                    stops={[color, faint]}
                  />,
                  <SweepGradient
                    key={`d${lane.key}`}
                    id={`${uid}-${at}-down`}
                    vertical
                    stops={[faint, color]}
                  />,
                ]
              })}
              <linearGradient id={`${uid}-beam`} x1="0" y1="0" x2="0" y2="1">
                <stop
                  offset="0"
                  stopColor={multi ? 'var(--ink)' : 'var(--accent)'}
                  stopOpacity={0}
                />
                <stop
                  offset="1"
                  stopColor={multi ? 'var(--ink)' : 'var(--accent)'}
                  stopOpacity={multi ? 0.08 : 0.14}
                />
              </linearGradient>
            </defs>
            <AnimatePresence initial={false}>
              {ticks.map((value) => (
                <Gridline key={value} value={value} scale={scale} height={height} />
              ))}
            </AnimatePresence>
            <motion.rect
              x={beamX}
              y={0}
              width={beamWidth}
              height={height}
              fill={`url(#${uid}-beam)`}
              initial={false}
              animate={{ opacity: scrubbing ? 1 : 0 }}
              transition={reduced ? { duration: 0 } : fadeFast}
            />
            <motion.line
              className="stroke-line-strong stroke-1 [shape-rendering:crispEdges]"
              x1={cursorX}
              x2={cursorX}
              y1={TOP}
              y2={height}
              initial={false}
              animate={{ opacity: scrubbing ? 1 : 0 }}
              transition={reduced ? { duration: 0 } : fadeFast}
            />
            <AnimatePresence initial={false}>
              {data.map((item, at) => (
                <Bar
                  key={`${item.key}:${lanes.length}`}
                  id={item.key}
                  uid={uid}
                  place={last - at}
                  parts={item.parts}
                  lanes={lanes}
                  layout={layout}
                  net={diverging && layout === 'stacked' && lanes.length > 1}
                  delay={known.fresh.get(item.key) ?? at * revealStep}
                  shown={shown}
                  active={index === at}
                  scrubbing={scrubbing}
                  frame={frame}
                  scale={scale}
                  height={height}
                  reduced={reduced}
                />
              ))}
            </AnimatePresence>
            {/* The zero line: the foot of the plot, or its middle when some values are negative. */}
            <motion.line
              className="stroke-line-strong stroke-1 [shape-rendering:crispEdges]"
              x1={0}
              x2="100%"
              y1={zeroY}
              y2={zeroY}
            />
            {showAverage && (
              <motion.line
                className="stroke-ink-2 stroke-1 [shape-rendering:crispEdges] [stroke-dasharray:3_3]"
                x1={0}
                x2="100%"
                y1={meanY}
                y2={meanY}
                initial={false}
                animate={{ opacity: shown ? 1 : 0 }}
                transition={
                  reduced ? { duration: 0 } : { duration: duration.standard, delay: 0.12 }
                }
              />
            )}
          </svg>
        </div>
        <div className="relative min-w-0 [grid-area:1/2]" aria-hidden="true">
          <AnimatePresence initial={false}>
            {ticks.map((value) => (
              <TickLabel
                key={value}
                value={value}
                scale={scale}
                height={height}
                avoid={avoid}
                format={formatValue}
              />
            ))}
          </AnimatePresence>
          {showAverage && (
            <motion.span
              className="pointer-events-none absolute top-0 left-[10px] block h-0 whitespace-nowrap"
              style={{ y: meanY }}
              initial={false}
              animate={{ opacity: shown ? 1 : 0 }}
              transition={reduced ? { duration: 0 } : { duration: duration.standard, delay: 0.12 }}
            >
              <motion.span className="block -translate-y-1/2 text-(length:--text-xs) leading-none font-medium text-ink tabular-nums">
                {meanText}
              </motion.span>
            </motion.span>
          )}
        </div>
        <div className="relative min-w-0 overflow-hidden [grid-area:2/1]" aria-hidden="true">
          <AnimatePresence initial={false}>
            {data.map((item, at) =>
              item.axisLabel && shownLabels.has(item.key) ? (
                <AxisLabel
                  key={`${item.key}:${item.axisLabel}`}
                  text={item.axisLabel}
                  size={labelSizes[item.axisLabel] ?? 0}
                  shift={shownLabels.get(item.key) ?? 0}
                  place={last - at}
                  frame={frame}
                  reduced={reduced}
                />
              ) : null,
            )}
          </AnimatePresence>
          <span ref={measure} className="pointer-events-none invisible absolute top-0 left-0 flex">
            {labelTexts
              .split('\n')
              .filter(Boolean)
              .map((text) => (
                <span
                  key={text}
                  className="flex-none text-(length:--text-xs) leading-none whitespace-nowrap tabular-nums"
                  data-text={text}
                >
                  {text}
                </span>
              ))}
          </span>
        </div>
        {/* The scrubber lies over the plot: hover or drag across it, or focus it and use the arrow keys. Vertical swipes still scroll the page. */}
        <div
          className="absolute inset-0 touch-pan-y rounded-[calc(var(--radius-control)/2)] outline-none select-none [-webkit-tap-highlight-color:transparent]"
          role="slider"
          tabIndex={0}
          aria-label={`${label}, explore by ${categoryLabel.toLowerCase()}`}
          aria-orientation="horizontal"
          aria-valuemin={1}
          aria-valuemax={Math.max(1, data.length)}
          aria-valuenow={(index ?? last) + 1}
          aria-valuetext={valueText}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={release}
          onPointerCancel={() => setActive(null)}
          onPointerLeave={(event) => {
            if (event.pointerType === 'mouse') setActive(null)
          }}
          onKeyDown={onKeyDown}
          onBlur={() => setActive(null)}
          onFocus={(event) => {
            if (event.currentTarget.matches(':focus-visible') && last >= 0)
              setActive((current) => current ?? last)
          }}
        />
      </div>
      <div className="sr-only">
        <table>
          <caption>
            {label}, {period}
          </caption>
          <thead>
            <tr>
              <th scope="col">{categoryLabel}</th>
              {multi ? (
                lanes.map((lane) => (
                  <th key={lane.key} scope="col">
                    {lane.label}
                  </th>
                ))
              ) : (
                <th scope="col">{label}</th>
              )}
              {multi && layout === 'stacked' && <th scope="col">{valueLabel}</th>}
            </tr>
          </thead>
          <tbody>
            {data.map((item) => (
              <tr key={item.key}>
                <th scope="row">{item.label}</th>
                {multi ? (
                  lanes.map((lane, at) => (
                    <td key={lane.key}>
                      {formatValue(item.parts[at] ?? 0)}
                      {suffix}
                    </td>
                  ))
                ) : (
                  <td>
                    {formatValue(item.value)}
                    {suffix}
                  </td>
                )}
                {multi && layout === 'stacked' && (
                  <td>
                    {formatValue(item.value)}
                    {suffix}
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {announced.text}
      </p>
    </figure>
  )
}

export default BarChart
