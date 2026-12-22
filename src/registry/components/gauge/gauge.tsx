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
import type { MotionValue, Variants } from 'motion/react'
import { useEffect, useRef, useState } from 'react'

import { motionTokens } from '@/lib/motion-tokens'
import { FLOOD_CARD, floodStyle, rampColor } from '@/lib/tiles'
import type { ChartSurface } from '@/lib/tiles'
import { cn } from '@/lib/utils'

type GaugeTone = 'accent' | 'success' | 'warning' | 'danger'
/**
 * A band that starts at `from`: the highest band the value reaches sets the tone and names the
 * state, so it never rests on color alone.
 */
export interface GaugeThreshold {
  from: number
  tone: GaugeTone
  label: string
}
export interface GaugeProps {
  value: number
  min?: number
  max?: number
  label: string
  detail?: string
  /**
   * Color of the ring when no threshold applies. `accent` takes the chart ramp, from cool at `min`
   * to warm at `max`.
   */
  tone?: GaugeTone
  thresholds?: GaugeThreshold[]
  /** `flood` makes the gauge a coloured card that takes the colour of its value. */
  surface?: ChartSurface
}

/**
 * Copy enters from the side the value moved toward: a rise comes up from below, a fall drops from
 * above.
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
// Same keys as `rise` so the settled style is identical whichever branch renders on the server.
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
/** The colour of each tone's blocks, and of the state named in the readout. */
const TONES = {
  accent: { block: 'var(--accent)', text: 'text-accent-ink' },
  success: { block: 'var(--green)', text: 'text-green' },
  warning: { block: 'var(--orange)', text: 'text-orange' },
  danger: { block: 'var(--red)', text: 'text-red' },
} as const
/** The first fill is slower and never overshoots, like a ring closing when the view opens. */
const reveal = {
  ...motionTokens.spring.smooth,
  visualDuration: motionTokens.duration.considered * 1.6,
}

/** New copy rises in while the old copy leaves, popped out of flow so the line never holds both. */
function Swap({ text, direction = 1 }: { text: string; direction?: number }) {
  const reduceMotion = !!useReducedMotion()
  return (
    <span className="relative block">
      <AnimatePresence mode="popLayout" initial={false} custom={direction}>
        <motion.span
          key={text}
          className="inline-block"
          custom={direction}
          variants={reduceMotion ? fade : rise}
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
 * A 270 degree ring open at the bottom, filled clockwise from its lower left end, in the units of a
 * 100 wide drawing. The ring is a row of blocks: one per band, or ten equal steps without bands.
 */
const OUTER = 48,
  INNER = 32,
  GAP = 2.4,
  CORNER = 3.4,
  START = (-225 * Math.PI) / 180,
  SPAN = (270 * Math.PI) / 180,
  STEPS = 10,
  /** The least of a band that shows once it is reached, as a share of the range. */
  TIP = (3 + GAP) / (SPAN * INNER)

interface Block {
  /** Where the block begins and ends, as shares of the range. */
  from: number
  to: number
  color: string
  /** A band names the state, so a value that has only just reached it still shows a tip in it. */
  band: boolean
}

/**
 * A block of the ring between two shares of the range. It is drawn a corner's width inside its
 * edges and stroked back out with round joins, which softens all four corners; the sides keep the
 * same gap from the inner edge to the outer one. A block too short for its corners takes smaller
 * ones.
 */
function blockOf(from: number, to: number) {
  const length = (to - from) * SPAN * INNER - GAP
  if (length <= 0.2) return { d: '', join: 0 }
  const corner = Math.min(CORNER, length / 2 - 0.05)
  const at = (radius: number, share: number, side: 1 | -1) => {
    const angle = START + SPAN * share + (side * (GAP / 2 + corner)) / radius
    return `${(50 + radius * Math.cos(angle)).toFixed(3)} ${(50 + radius * Math.sin(angle)).toFixed(3)}`
  }
  const outer = OUTER - corner,
    inner = INNER + corner
  const large = (to - from) * SPAN > Math.PI ? 1 : 0
  return {
    d: `M${at(outer, from, 1)}A${outer} ${outer} 0 ${large} 1 ${at(outer, to, -1)}L${at(inner, to, -1)}A${inner} ${inner} 0 ${large} 0 ${at(inner, from, 1)}Z`,
    join: corner * 2,
  }
}

/** The part of a block the value has filled. */
function filledOf({ from, to, band }: Block, value: number) {
  const past = value - from + (band && from > 0 ? 0.003 : 0)
  if (past <= 0) return blockOf(from, from)
  const tip = band ? TIP * Math.min(1, past / 0.005) : 0
  return blockOf(from, Math.min(to, Math.max(value, from + tip)))
}

/** One block: its resting track, and the part of it the value has filled. */
function RingBlock({
  block,
  track,
  sweep,
}: {
  block: Block
  track: string
  sweep: MotionValue<number>
}) {
  const rest = blockOf(block.from, block.to)
  const d = useTransform(() => filledOf(block, sweep.get()).d)
  const join = useTransform(() => filledOf(block, sweep.get()).join)
  const shape =
    '[stroke-linejoin:round] transition-[fill,stroke] duration-standard ease-standard motion-reduce:transition-none'
  return (
    <>
      <path
        className={shape}
        style={{ fill: track, stroke: track }}
        d={rest.d}
        strokeWidth={rest.join}
      />
      <motion.path
        className={shape}
        style={{ fill: block.color, stroke: block.color, strokeWidth: join }}
        d={d}
      />
    </>
  )
}

export function Gauge({
  value,
  min = 0,
  max = 100,
  label,
  detail,
  tone = 'accent',
  thresholds,
  surface = 'plain',
}: GaugeProps) {
  const safeMax = max > min ? max : min + 1
  const percentage = Math.min(1, Math.max(0, (value - min) / (safeMax - min)))
  const displayValue = Math.round(percentage * 100)
  const bands = [...(thresholds ?? [])].toSorted((a, b) => a.from - b.from)
  const bandAt = (at: number) => bands.findLast((threshold) => at >= threshold.from - 1e-6)
  const band = bandAt(value)
  const ref = useRef<HTMLElement>(null)
  const sizer = useRef<HTMLSpanElement>(null)
  const inView = useInView(ref, { once: true, amount: 0.5 })
  const reduceMotion = !!useReducedMotion()
  const sweep = useMotionValue(0)
  const count = useMotionValue(0)
  const digitsWidth = useMotionValue<number | 'auto'>('auto')
  const [filled, setFilled] = useState(false)
  const [live, setLive] = useState(band)
  const digits = useTransform(count, (current) =>
    String(Math.round(Math.min(100, Math.max(0, current)))),
  )
  const [moved, setMoved] = useState({ value: displayValue, direction: 1 })
  if (moved.value !== displayValue)
    setMoved({ value: displayValue, direction: displayValue < moved.value ? -1 : 1 })

  // The ring fills once it is seen, then springs to each new value with a little life; the count follows without overshooting.
  useEffect(() => {
    // Reduced motion lands on the value at once; the state appears a frame later, after hydration has matched the server.
    if (reduceMotion) {
      sweep.jump(percentage)
      count.jump(percentage * 100)
      const frame = requestAnimationFrame(() => setFilled(true))
      return () => cancelAnimationFrame(frame)
    }
    if (!inView) return
    const arc = animate(sweep, percentage, filled ? motionTokens.spring.morph : reveal)
    const number = animate(count, percentage * 100, {
      ...(filled ? motionTokens.spring.smooth : reveal),
      onComplete: () => setFilled(true),
    })
    return () => {
      arc.stop()
      number.stop()
    }
  }, [count, filled, inView, percentage, reduceMotion, sweep])

  // The state arrives as the first fill lands. After that it follows the number on screen, so the label changes exactly as the count crosses a threshold.
  useMotionValueEvent(count, 'change', (current) => {
    const next = bandAt(min + (current / 100) * (safeMax - min))
    const changed = next?.from !== live?.from || next?.label !== live?.label
    if (filled) {
      if (changed) setLive(next)
    } else if (inView && Math.abs(current - percentage * 100) < 1) {
      if (changed) setLive(next)
      setFilled(true)
    }
  })
  const shown = reduceMotion || !filled ? band : live
  const activeTone = shown?.tone ?? tone

  // Bands split the ring where they begin; the stretch before the first one keeps the plain tone.
  const flood = surface === 'flood'
  const track = flood ? rampColor(0) : 'var(--hover-2)'
  const shareOf = (at: number) => Math.min(1, Math.max(0, (at - min) / (safeMax - min)))
  const edges = bands.length
    ? [...new Set([0, ...bands.map((threshold) => shareOf(threshold.from)), 1])]
    : Array.from({ length: STEPS + 1 }, (_, step) => step / STEPS)
  const blocks = edges.slice(1).map((to, at): Block => {
    const from = edges[at]!
    const own = bandAt(min + from * (safeMax - min))?.tone ?? tone
    const color = flood
      ? 'var(--ink)'
      : own === 'accent' && !bands.length
        ? rampColor(at / (STEPS - 1))
        : TONES[own].block
    return { from, to, color, band: bands.length > 0 }
  })

  // Digits are right aligned in a box sized to the target number, so the ones column never jumps while counting and the group recentres on a spring.
  useEffect(() => {
    const node = sizer.current
    if (!node || typeof ResizeObserver === 'undefined') return
    let measured: string | null = null
    const observer = new ResizeObserver(([entry]) => {
      if (!entry) return
      const next = entry.borderBoxSize?.[0]?.inlineSize ?? node.offsetWidth
      if (measured !== null && measured !== node.textContent && !reduceMotion)
        animate(digitsWidth, next, motionTokens.spring.smooth)
      else digitsWidth.jump(next)
      measured = node.textContent
    })
    observer.observe(node)
    return () => observer.disconnect()
  }, [digitsWidth, reduceMotion])

  return (
    <figure
      ref={ref}
      className={cn(
        'm-0 grid min-w-0 justify-items-center gap-[10px] text-center',
        flood && FLOOD_CARD,
      )}
      style={flood ? floodStyle(percentage) : undefined}
      aria-label={`${label}: ${value} of ${safeMax}${band ? `, ${band.label}` : ''}`}
    >
      <div
        className="relative aspect-100/90 w-[min(100%,176px)]"
        role="meter"
        aria-label={label}
        aria-valuemin={min}
        aria-valuemax={safeMax}
        aria-valuenow={Math.min(safeMax, Math.max(min, value))}
        aria-valuetext={`${displayValue}%${band ? `, ${band.label}` : ''}`}
      >
        <svg
          className="block size-full overflow-visible"
          viewBox="0 0 100 90"
          aria-hidden="true"
          focusable="false"
        >
          {blocks.map((block) => (
            <RingBlock key={block.from} block={block} track={track} sweep={sweep} />
          ))}
        </svg>
        {/* The readout sits on the ring's true centre, which is the middle of a square as wide as the ring. */}
        <div
          className="pointer-events-none absolute top-0 left-0 grid aspect-square w-full place-content-center justify-items-center gap-1"
          aria-hidden="true"
        >
          <span className="relative inline-flex items-baseline font-display text-(length:--text-3xl) leading-none font-semibold tracking-display text-ink tabular-nums">
            <motion.span
              className="inline-flex justify-end whitespace-nowrap"
              style={{ width: digitsWidth }}
            >
              {digits}
            </motion.span>
            <span className="ml-px font-body text-[.5em] tracking-normal text-ink-2">%</span>
            <span
              ref={sizer}
              className="pointer-events-none invisible absolute top-0 left-0 whitespace-nowrap"
            >
              {displayValue}
            </span>
          </span>
          {thresholds && (
            <span
              className={cn(
                'min-h-[1.4em] min-w-[100px] text-(length:--text-xs) leading-body font-medium transition-[color] duration-standard ease-standard motion-reduce:transition-none',
                TONES[activeTone].text,
              )}
            >
              <Swap text={filled ? (shown?.label ?? '') : ''} direction={moved.direction} />
            </span>
          )}
        </div>
      </div>
      <figcaption className="grid min-w-0 gap-[3px]">
        <strong className="text-(length:--text-sm) font-medium">
          <Swap text={label} />
        </strong>
        {detail && (
          <span className="text-(length:--text-xs) text-ink-3 tabular-nums">
            <Swap text={detail} direction={moved.direction} />
          </span>
        )}
      </figcaption>
    </figure>
  )
}

export default Gauge
