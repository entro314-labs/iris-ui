'use client'

import { CircleAlert, TriangleAlert } from 'lucide-react'
import {
  AnimatePresence,
  animate,
  cancelFrame,
  frame,
  motion,
  motionValue,
  useInView,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from 'motion/react'
import type { AnimationPlaybackControls, MotionValue, Variants } from 'motion/react'
import { useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react'
import type { KeyboardEvent, PointerEvent } from 'react'

import { motionTokens } from '@/lib/motion-tokens'
import { FLOOD_CARD, SERIES_HUES, floodStyle } from '@/lib/tiles'
import type { ChartSurface } from '@/lib/tiles'
import { cn } from '@/lib/utils'

export interface UsageMeterSegment {
  /**
   * Stable identity. Keep it the same while the value changes, so the segment re-flows instead of
   * being replaced.
   */
  id: string
  label: string
  value: number
}

/**
 * The meter's own words, for an interface that is not in English. Amounts arrive formatted, with
 * the unit when there is one ("3.4 GB").
 */
export interface UsageMeterLabels {
  /** Beside the headline at rest, given the unit and the limit: "GB of 100 GB used". */
  used: (unit: string, limit: string) => string
  /** Beside the headline while the free item is looked at: "GB free" or "GB over the limit". */
  remaining: (unit: string, over: boolean) => string
  /** Beside the headline while a category is looked at: "GB in Photos · 12% of plan". */
  category: (unit: string, category: string, percent: number) => string
  /** The badge over the limit, given the overage. */
  badgeOver: (amount: string) => string
  /** The badge when almost full. */
  badgeNear: string
  /** The badge under the limit, given what is free. */
  badgeFree: (amount: string) => string
  /** The headline as a sentence, for screen readers: "40.0 GB of 100 GB used". */
  usedOf: (total: string, limit: string) => string
  /** Ends the bar's description over the limit. */
  summaryOver: (amount: string) => string
  /** Ends the bar's description under the limit; `near` when almost full. */
  summaryFree: (amount: string, near: boolean) => string
  /** Announced when the meter goes over the limit, or the overage grows. */
  announceOver: (amount: string) => string
  /** Announced when the meter becomes almost full. */
  announceNear: (free: string) => string
  /** Announced when the meter drops back under the limit. */
  announceUnder: (free: string) => string
  /** Names the legend, given the meter's `label`. */
  byCategory: (label: string) => string
}

const defaultLabels: UsageMeterLabels = {
  used: (unit, limit) => `${unit} of ${limit} used`,
  remaining: (unit, over) => `${unit} ${over ? 'over the limit' : 'free'}`,
  category: (unit, category, percent) => `${unit} in ${category} · ${percent}% of plan`,
  badgeOver: (amount) => `${amount} over`,
  badgeNear: 'Almost full',
  badgeFree: (amount) => `${amount} free`,
  usedOf: (total, limit) => `${total} of ${limit} used`,
  summaryOver: (amount) => `Over the limit by ${amount}.`,
  summaryFree: (amount, near) => `${amount} free${near ? ', almost full' : ''}.`,
  announceOver: (amount) => `Over the plan limit by ${amount}.`,
  announceNear: (free) => `Almost full. ${free} free.`,
  announceUnder: (free) => `Under the limit. ${free} free.`,
  byCategory: (label) => `${label} by category`,
}

/**
 * Use a usage meter for a fixed allowance, such as storage or seats, when people need to see what
 * takes the space and how close they are to the limit.
 */
export interface UsageMeterProps {
  /** What is measured, such as "Workspace storage". */
  label: string
  /** Used amounts in display order. Up to four read clearly. */
  segments: UsageMeterSegment[]
  /** The plan limit, in the same unit as the segments. */
  limit: number
  unit?: string
  /** Digits after the decimal point. */
  decimals?: number
  freeLabel?: string
  overLabel?: string
  /** Share of the limit at which the meter warns that it is almost full. */
  warnAt?: number
  /**
   * Locale for every number, with its grouping and decimal sign. Without it the rolling figures use
   * en-US and the amounts in the words are written plainly ("1234.5").
   */
  locale?: string
  labels?: Partial<UsageMeterLabels>
  /** `flood` makes the meter a coloured card that takes the colour of the value being read. */
  surface?: ChartSurface
}

const { spring, duration, ease, blur } = motionTokens
/**
 * Motion drops inherited velocity on time-defined springs, so values that retarget mid-flight run
 * the same springs written as stiffness and damping.
 */
const physical = (
  { visualDuration, bounce }: { visualDuration: number; bounce: number },
  restDelta = 0.001,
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
const reveal = physical({ visualDuration: duration.considered + 0.1, bounce: 0 })
const turn = physical(spring.smooth)
const fit = physical(spring.morph, 0.01)
/** A segment stops two pixels short of the next, so neighbours read as separate tiles. */
const GAP = 2
const segmentHue = (index: number) => SERIES_HUES[index % SERIES_HUES.length]
/** Free space is the track itself. */
const trackFill = 'bg-[color-mix(in_oklab,var(--ink)_9%,var(--surface))]'
const srOnly = 'absolute size-px overflow-hidden whitespace-nowrap [clip-path:inset(50%)]'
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
  return { reduced: !!useReducedMotion() && hydrated, hydrated }
}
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
 * Changed text rises from a soft blur and leaves a little faster than it arrives. Icons cross
 * through a small scale instead.
 */
const rise: Variants = {
  hidden: (direction: number) => ({
    opacity: 0,
    y: `${0.3 * direction}em`,
    scale: 1,
    filter: `blur(${blur.soft}px)`,
  }),
  shown: {
    opacity: 1,
    y: 0,
    scale: 1,
    filter: 'blur(0px)',
    transition: { duration: duration.standard, ease: [...ease.enter] },
  },
  gone: (direction: number) => ({
    opacity: 0,
    y: `${-0.3 * direction}em`,
    scale: 1,
    filter: `blur(${blur.subtle}px)`,
    transition: { duration: duration.instant, ease: [...ease.standard] },
  }),
}
const pop: Variants = {
  hidden: { opacity: 0, y: 0, scale: 0.6, filter: `blur(${blur.subtle + 1}px)` },
  shown: {
    opacity: 1,
    y: 0,
    scale: 1,
    filter: 'blur(0px)',
    transition: {
      ...spring.snappy,
      opacity: { duration: duration.fast, ease: [...ease.enter] },
      filter: { duration: duration.fast, ease: [...ease.enter] },
    },
  },
  gone: {
    opacity: 0,
    y: 0,
    scale: 0.6,
    filter: `blur(${blur.subtle + 1}px)`,
    transition: { duration: duration.instant, ease: [...ease.standard] },
  },
}
const fade: Variants = {
  hidden: { opacity: 0, y: 0, scale: 1, filter: 'blur(0px)' },
  shown: {
    opacity: 1,
    y: 0,
    scale: 1,
    filter: 'blur(0px)',
    transition: { duration: duration.fast },
  },
  gone: {
    opacity: 0,
    y: 0,
    scale: 1,
    filter: 'blur(0px)',
    transition: { duration: duration.instant },
  },
}

function Swap({
  text,
  reduced,
  direction = 1,
}: {
  text: string
  reduced: boolean
  direction?: number
}) {
  return (
    <span className="relative block min-w-0">
      <AnimatePresence mode="popLayout" initial={false} custom={direction}>
        <motion.span
          key={text}
          className="block overflow-hidden text-ellipsis whitespace-nowrap"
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

type Part = { key: string; digit: number } | { key: string; text: string }
const formats = new Map<string, Intl.NumberFormat>()
function formatFor(locale: string, decimals: number): Intl.NumberFormat {
  const key = `${locale}:${decimals}`
  let format = formats.get(key)
  if (!format) {
    format = new Intl.NumberFormat(locale, {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    })
    formats.set(key, format)
  }
  return format
}
/**
 * Split a number into columns keyed by place value, so 9.8 → 10.4 keeps the ones column the ones
 * column and a new tens column slides in.
 */
function partsFor(value: number, decimals: number, locale: string): Part[] {
  const parts = formatFor(locale, decimals).formatToParts(value)
  let place = parts.reduce(
      (count, part) => count + (part.type === 'integer' ? part.value.length : 0),
      0,
    ),
    fraction = 0
  return parts.flatMap((part, index): Part[] => {
    if (part.type === 'integer')
      return part.value.split('').map((char) => ({ key: `i${--place}`, digit: Number(char) }))
    if (part.type === 'fraction')
      return part.value.split('').map((char) => ({ key: `f${fraction++}`, digit: Number(char) }))
    return [
      {
        key:
          part.type === 'group'
            ? `g${place}`
            : part.type === 'decimal'
              ? 'd'
              : `${part.type}${index}`,
        text: part.value,
      },
    ]
  })
}
const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]

/**
 * One digit on a wheel; its distance from the wheel position sets where it sits and how clearly it
 * shows.
 */
function Glyph({ position, digit }: { position: MotionValue<number>; digit: number }) {
  const offset = useTransform(position, (current) => ((((digit - current) % 10) + 15) % 10) - 5)
  const y = useTransform(offset, (current) => `${current}em`)
  const opacity = useTransform(offset, (current) => Math.max(0, 1 - Math.abs(current)))
  const filter = useTransform(offset, (current) =>
    Math.abs(current) < 0.02 || Math.abs(current) >= 1
      ? 'none'
      : `blur(${(Math.abs(current) * blur.subtle).toFixed(2)}px)`,
  )
  return (
    <motion.span
      className="absolute inset-x-0 inset-y-(--feather) text-center"
      style={{ y, opacity, filter }}
    >
      {digit}
    </motion.span>
  )
}

const column = {
  initial: { width: 0, opacity: 0 },
  animate: { width: 'auto', opacity: 1 },
  exit: { width: 0, opacity: 0 },
}

/** A digit wheel that always turns the way the whole number moved, wrapping 9 → 0 like an odometer. */
function Column({
  digit,
  direction,
  reduced,
}: {
  digit: number
  direction: number
  reduced: boolean
}) {
  const position = useMotionValue(digit)
  const wheel = useRef({ digit, target: digit })
  const running = useRef<(() => void) | null>(null)
  useEffect(() => () => running.current?.(), [])
  useEffect(() => {
    const state = wheel.current
    if (state.digit === digit) return
    state.target +=
      direction < 0 ? -((state.digit - digit + 10) % 10) : (digit - state.digit + 10) % 10
    state.digit = digit
    running.current?.()
    if (reduced) {
      position.jump(state.target)
      running.current = null
      return
    }
    const target = state.target
    running.current = soon(() => animate(position, target, turn))
  }, [digit, direction, position, reduced])
  return (
    <motion.span
      className="relative -my-(--feather) inline-block overflow-hidden mask-[linear-gradient(to_bottom,transparent,#000_calc(var(--feather)*1.5),#000_calc(100%-var(--feather)*1.5),transparent)] py-(--feather) [--feather:.16em]"
      {...column}
      transition={reduced ? { duration: 0 } : fit}
    >
      <span className="invisible">0</span>
      {DIGITS.map((item) => (
        <Glyph key={item} position={position} digit={item} />
      ))}
    </motion.span>
  )
}

/**
 * A number that rolls to each new value. It is decoration over text that screen readers get
 * elsewhere.
 */
function Ticker({
  value,
  decimals,
  locale,
  reduced,
}: {
  value: number
  decimals: number
  locale: string
  reduced: boolean
}) {
  const [trend, setTrend] = useState({ value, direction: 1 })
  if (trend.value !== value) setTrend({ value, direction: value > trend.value ? 1 : -1 })
  return (
    <span
      className="relative inline-flex items-start whitespace-nowrap tabular-nums select-none"
      aria-hidden="true"
    >
      <AnimatePresence initial={false}>
        {partsFor(value, decimals, locale).map((part) =>
          'digit' in part ? (
            <Column
              key={part.key}
              digit={part.digit}
              direction={trend.direction}
              reduced={reduced}
            />
          ) : (
            <motion.span
              key={part.key}
              className="inline-block overflow-x-clip"
              {...column}
              transition={reduced ? { duration: 0 } : fit}
            >
              {part.text}
            </motion.span>
          ),
        )}
      </AnimatePresence>
    </span>
  )
}

type Status = 'ok' | 'near' | 'over'

/**
 * The plan status as a compact mark. Its width springs to each new message and the warning icon
 * grows in beside the words.
 */
function StatusBadge({
  status,
  text,
  reduced,
}: {
  status: Status
  text: string
  reduced: boolean
}) {
  const inner = useRef<HTMLSpanElement>(null)
  const width = useMotionValue<number | 'auto'>('auto')
  useLayoutEffect(() => {
    const node = inner.current
    if (!node || typeof ResizeObserver === 'undefined') return
    let measured = false
    const observer = new ResizeObserver(() => {
      const next = node.offsetWidth
      if (measured && !reduced) animate(width, next, fit)
      else width.jump(next)
      measured = next > 0
    })
    observer.observe(node)
    return () => observer.disconnect()
  }, [reduced, width])
  const Icon = status === 'over' ? TriangleAlert : CircleAlert
  return (
    <motion.span
      className={cn(
        'inline-flex h-7 flex-none justify-end overflow-hidden rounded-full text-(length:--text-xs) leading-none font-medium transition-[background-color,color] duration-standard ease-standard motion-reduce:transition-none',
        status === 'over'
          ? 'bg-[color-mix(in_oklab,var(--red)_12%,var(--surface))] text-ink'
          : status === 'near'
            ? 'bg-[color-mix(in_oklab,var(--orange)_14%,var(--surface))] text-ink'
            : 'bg-hover text-ink-2',
      )}
      data-status={status}
      style={{ width }}
    >
      <span
        ref={inner}
        className="inline-flex flex-none items-center gap-1.5 px-3 py-0 whitespace-nowrap"
      >
        <AnimatePresence mode="popLayout" initial={false}>
          {status !== 'ok' && (
            <motion.span
              key={status}
              className={cn(
                'grid place-items-center',
                status === 'over' ? 'text-red' : 'text-orange',
              )}
              variants={reduced ? fade : pop}
              initial="hidden"
              animate="shown"
              exit="gone"
            >
              <Icon size={14} strokeWidth={2} aria-hidden="true" />
            </motion.span>
          )}
        </AnimatePresence>
        <Swap text={text} reduced={reduced} />
      </span>
    </motion.span>
  )
}

function Segment({
  index,
  amounts,
  span,
  width,
  highlight,
}: {
  index: number
  amounts: Array<MotionValue<number>>
  span: MotionValue<number>
  width: MotionValue<number>
  highlight: 'on' | 'off' | undefined
}) {
  // Each segment starts where the ones before it end, so growth in any of them pushes the rest along in the same frame.
  const x = useTransform(() => {
    let start = 0
    for (let at = 0; at < index; at++) start += amounts[at]!.get()
    return (start / span.get()) * width.get()
  })
  const filled = useTransform(() => {
    const w = width.get()
    const size = (amounts[index]!.get() / span.get()) * w,
      rest = w - x.get() - size
    return Math.max(0, size - Math.min(GAP, size, Math.max(0, rest)))
  })
  return (
    <motion.span
      className="absolute inset-y-0 left-0 rounded-full transition-opacity duration-fast ease-standard data-[highlight=off]:opacity-35 motion-reduce:transition-none"
      data-index={index}
      data-highlight={highlight}
      style={{ x, width: filled, backgroundColor: segmentHue(index) }}
    />
  )
}

export function UsageMeter({
  label,
  segments,
  limit,
  unit = '',
  decimals = 1,
  freeLabel = 'Free',
  overLabel = 'Over limit',
  warnAt = 0.9,
  locale,
  labels: givenLabels,
  surface = 'plain',
}: UsageMeterProps) {
  const labels = { ...defaultLabels, ...givenLabels }
  const { reduced, hydrated } = useReducedMotionSafe()
  const root = useRef<HTMLDivElement>(null)
  const trackRef = useRef<HTMLDivElement>(null)
  const inView = useInView(root, { once: true, amount: 0.4 })
  const titleId = useId()
  const hatchId = `hatch${titleId.replace(/[^a-zA-Z0-9_-]/g, '')}`
  const ready = hydrated && (inView || reduced)
  const round = (value: number) => Math.round(value * 10 ** decimals) / 10 ** decimals
  const total = round(segments.reduce((sum, segment) => sum + segment.value, 0))
  const free = round(Math.max(0, limit - total)),
    over = round(Math.max(0, total - limit))
  const status: Status = total > limit ? 'over' : total >= limit * warnAt ? 'near' : 'ok'
  const format = (value: number, places = decimals) =>
    `${locale ? formatFor(locale, places).format(value) : value.toFixed(places)}${unit ? ` ${unit}` : ''}`
  // A whole limit drops its decimals: "100 GB", not "100.0 GB".
  const limitWhole = locale
    ? formatFor(locale, decimals)
        .formatToParts(limit)
        .every((part) => part.type !== 'fraction' || /^0+$/.test(part.value))
    : false
  const limitText = locale
    ? format(limit, limitWhole ? 0 : decimals)
    : format(limit).replace(/\.0+(?= |$)/, '')

  // One motion value per segment id, kept across renders so a changed value springs from where it is.
  const [store] = useState(() => new Map<string, MotionValue<number>>())
  const amounts = segments.map((segment) => {
    let value = store.get(segment.id)
    if (!value) {
      value = motionValue(0)
      store.set(segment.id, value)
    }
    return value
  })
  const shownLimit = useMotionValue(limit)
  const width = useMotionValue(0)
  const used = useTransform(() => amounts.reduce((sum, amount) => sum + amount.get(), 0))
  // The bar spans the limit, or everything used once that is more; both follow their springs, so crossing the limit is continuous.
  const span = useTransform(() => Math.max(shownLimit.get(), used.get(), 1e-6))
  const limitX = useTransform(() => Math.round((shownLimit.get() / span.get()) * width.get()))
  // The limit marker and the hatch fade on their own short tween whenever usage crosses the limit, so a limit that jumps past usage never blinks them out in one frame.
  const markerOpacity = useMotionValue(0)
  useEffect(() => {
    let over = used.get() > shownLimit.get()
    markerOpacity.jump(over ? 1 : 0)
    let fading: AnimationPlaybackControls | undefined
    const check = () => {
      const next = used.get() > shownLimit.get()
      if (next === over) return
      over = next
      fading?.stop()
      if (reduced) markerOpacity.jump(next ? 1 : 0)
      else
        fading = animate(markerOpacity, next ? 1 : 0, {
          duration: duration.fast,
          ease: [...ease.standard],
        })
    }
    const stops = [used.on('change', check), shownLimit.on('change', check)]
    return () => {
      stops.forEach((stop) => stop())
      fading?.stop()
    }
  }, [markerOpacity, reduced, shownLimit, used])
  const overClip = useTransform(() => `inset(0 0 0 ${limitX.get() + GAP}px)`)

  useLayoutEffect(() => {
    const node = trackRef.current
    if (!node) return
    width.set(node.clientWidth)
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(() => width.set(node.clientWidth))
    observer.observe(node)
    return () => observer.disconnect()
  }, [width])

  // Segments grow into place once seen, left to right; later changes re-flow every segment on one spring each.
  const values = segments.map((segment) => `${segment.id}:${segment.value}`).join('|')
  const revealed = useRef(false)
  useEffect(() => {
    if (!ready) return
    const first = !revealed.current
    revealed.current = true
    const stops = segments.map((segment, index) => {
      const amount = store.get(segment.id)
      if (!amount || amount.get() === segment.value) return null
      if (reduced) {
        amount.jump(segment.value)
        return null
      }
      return soon(() =>
        animate(amount, segment.value, first ? { ...reveal, delay: index * 0.07 } : settle),
      )
    })
    return () => stops.forEach((stop) => stop?.())
    // `values` carries every segment id and value.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [values, ready, reduced, store])
  useEffect(() => {
    if (shownLimit.get() === limit) return
    if (reduced) {
      shownLimit.jump(limit)
      return
    }
    return soon(() => animate(shownLimit, limit, settle))
  }, [limit, reduced, shownLimit])

  // Hover previews a category, focus previews it too, and a press pins it until pressed again or Escape.
  const [hovered, setHovered] = useState<string | null>(null)
  const [focused, setFocused] = useState<string | null>(null)
  const [pinned, setPinned] = useState<string | null>(null)
  const [roving, setRoving] = useState(0)
  const items = [
    ...segments.map((segment) => ({ id: segment.id, label: segment.label, value: segment.value })),
    {
      id: 'free',
      label: status === 'over' ? overLabel : freeLabel,
      value: status === 'over' ? over : free,
    },
  ]
  const active = hovered ?? focused ?? pinned
  const activeItem = items.find((item) => item.id === active) ?? null
  const legend = useRef<HTMLDivElement>(null)

  const idAt = (clientX: number) => {
    const rect = trackRef.current?.getBoundingClientRect()
    if (!rect?.width) return null
    const at = ((clientX - rect.left) / rect.width) * Math.max(limit, total)
    // Past the limit the hatch stands for the overage, so pointing there highlights it rather than the category beneath.
    if (at > limit) return 'free'
    let end = 0
    for (const segment of segments) {
      end += segment.value
      if (at <= end) return segment.id
    }
    return 'free'
  }
  const onTrackMove = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'mouse') setHovered(idAt(event.clientX))
  }
  const onTrackTap = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== 'mouse') {
      const id = idAt(event.clientX)
      setPinned((current) => (current === id ? null : id))
    }
  }
  const onLegendKey = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      if (pinned || focused) {
        event.preventDefault()
        setPinned(null)
      }
      return
    }
    const next = (
      {
        ArrowRight: roving + 1,
        ArrowDown: roving + 1,
        ArrowLeft: roving - 1,
        ArrowUp: roving - 1,
        Home: 0,
        End: items.length - 1,
      } as Record<string, number>
    )[event.key]
    if (next === undefined) return
    event.preventDefault()
    const index = (next + items.length) % items.length
    setRoving(index)
    legend.current?.querySelectorAll<HTMLButtonElement>('button')[index]?.focus()
  }

  const headline = ready ? (activeItem ? activeItem.value : total) : 0
  const share = activeItem ? Math.round((activeItem.value / limit) * 100) : 0
  const caption = !activeItem
    ? labels.used(unit, limitText)
    : activeItem.id === 'free'
      ? labels.remaining(unit, status === 'over')
      : labels.category(unit, activeItem.label, share)
  const badge =
    status === 'over'
      ? labels.badgeOver(format(over))
      : status === 'near'
        ? labels.badgeNear
        : labels.badgeFree(format(free))
  const summary = `${label}: ${labels.usedOf(format(total), limitText)}. ${segments.map((segment) => `${segment.label} ${format(segment.value)}`).join(', ')}. ${status === 'over' ? labels.summaryOver(format(over)) : labels.summaryFree(format(free), status === 'near')}`
  // Status changes are announced, and so is a growing overage; routine changes inside a status stay quiet.
  const notice = status === 'over' ? `over:${over}` : status
  const [announced, setAnnounced] = useState({ notice, message: '' })
  if (announced.notice !== notice)
    setAnnounced({
      notice,
      message:
        status === 'over'
          ? labels.announceOver(format(over))
          : status === 'near'
            ? labels.announceNear(format(free))
            : labels.announceUnder(format(free)),
    })

  return (
    <div
      ref={root}
      className={cn('grid min-w-0 gap-4 text-ink', surface === 'flood' && FLOOD_CARD)}
      style={
        surface === 'flood'
          ? floodStyle(Math.min(1, (activeItem ? activeItem.value : total) / limit))
          : undefined
      }
      role="group"
      aria-labelledby={titleId}
      data-status={status}
    >
      <div className="flex min-h-7 min-w-0 items-center justify-between gap-3">
        <span
          id={titleId}
          className="min-w-0 text-(length:--text-base) leading-body font-medium tracking-body text-balance text-ink"
        >
          {label}
        </span>
        <StatusBadge status={status} text={badge} reduced={reduced} />
      </div>
      <p className="m-0 flex min-w-0 items-baseline gap-2">
        <span className={srOnly}>{labels.usedOf(format(total), limitText)}</span>
        <span
          className="flex-none font-display text-(length:--text-3xl) leading-display font-semibold tracking-display"
          aria-hidden="true"
        >
          <Ticker
            value={headline}
            decimals={decimals}
            locale={locale ?? 'en-US'}
            reduced={reduced}
          />
        </span>
        <span className="min-w-0 flex-1 text-(length:--text-sm) text-ink-2" aria-hidden="true">
          <Swap text={caption} reduced={reduced} />
        </span>
      </p>
      <div className="relative py-[5px]">
        <div
          ref={trackRef}
          className={cn(
            'relative isolate h-3 overflow-hidden rounded-full [-webkit-tap-highlight-color:transparent]',
            trackFill,
          )}
          role="img"
          aria-label={summary}
          data-active={active ?? undefined}
          onPointerMove={onTrackMove}
          onPointerLeave={() => setHovered(null)}
          onPointerUp={onTrackTap}
        >
          {segments.map((segment, index) => (
            <Segment
              key={segment.id}
              index={index}
              amounts={amounts}
              span={span}
              width={width}
              highlight={active ? (active === segment.id ? 'on' : 'off') : undefined}
            />
          ))}
          {/* Past the limit the bar is struck through: the overflow keeps its colours, hatched so it reads as over without colour. */}
          <motion.svg
            className="pointer-events-none absolute inset-0 size-full"
            data-highlight={active ? (active === 'free' ? 'on' : 'off') : undefined}
            style={{ clipPath: overClip, opacity: markerOpacity }}
            aria-hidden="true"
            focusable="false"
          >
            <defs>
              <pattern
                id={hatchId}
                width={6}
                height={6}
                patternUnits="userSpaceOnUse"
                patternTransform="rotate(45)"
              >
                <rect width={2.5} height={6} className="fill-surface" />
              </pattern>
            </defs>
            <rect
              className={cn(
                'fill-red transition-opacity duration-fast ease-standard motion-reduce:transition-none',
                active === 'free' ? 'opacity-100' : 'opacity-0',
              )}
              width="100%"
              height="100%"
            />
            <rect width="100%" height="100%" fill={`url(#${hatchId})`} />
          </motion.svg>
        </div>
        <motion.span
          className="pointer-events-none absolute top-0 bottom-0 -left-px w-0.5 rounded-mark bg-ink ring-2 ring-surface"
          style={{ x: limitX, opacity: markerOpacity }}
          aria-hidden="true"
        />
      </div>
      {/* oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- a group of legend buttons with delegated arrow-key navigation, not a form */}
      <div
        ref={legend}
        className="-mx-2 my-0 grid grid-cols-[repeat(auto-fit,minmax(108px,1fr))] gap-0.5"
        role="group"
        aria-label={labels.byCategory(label)}
        onKeyDown={onLegendKey}
      >
        {items.map((item, index) => {
          const warning = item.id === 'free' && status === 'over'
          return (
            <button
              key={item.id}
              type="button"
              className="grid min-w-0 cursor-pointer justify-items-start gap-0.5 rounded-button border-0 bg-transparent p-2 text-left text-inherit transition-[background-color,opacity] duration-fast ease-standard [-webkit-tap-highlight-color:transparent] hover:bg-hover aria-pressed:bg-hover data-[highlight=off]:opacity-45 motion-reduce:transition-none"
              data-highlight={active ? (active === item.id ? 'on' : 'off') : undefined}
              aria-pressed={pinned === item.id}
              aria-label={`${item.label}, ${format(item.value)}`}
              tabIndex={index === roving ? 0 : -1}
              onClick={() => {
                setRoving(index)
                setPinned((current) => (current === item.id ? null : item.id))
              }}
              onFocus={() => {
                setRoving(index)
                setFocused(item.id)
              }}
              onBlur={() => setFocused(null)}
              onPointerEnter={(event) => {
                if (event.pointerType === 'mouse') setHovered(item.id)
              }}
              onPointerLeave={(event) => {
                if (event.pointerType === 'mouse') setHovered(null)
              }}
            >
              <span className="flex max-w-full min-w-0 items-center gap-2 text-(length:--text-sm) leading-body text-ink-2">
                <span className="grid size-3 flex-none place-items-center" aria-hidden="true">
                  <AnimatePresence mode="popLayout" initial={false}>
                    {warning ? (
                      <motion.span
                        key="alert"
                        className="grid place-items-center text-red [grid-area:1/1]"
                        variants={reduced ? fade : pop}
                        initial="hidden"
                        animate="shown"
                        exit="gone"
                      >
                        <TriangleAlert size={12} strokeWidth={2} />
                      </motion.span>
                    ) : (
                      <motion.span
                        key="swatch"
                        className={cn(
                          'size-2.5 rounded-mark [grid-area:1/1]',
                          item.id === 'free' &&
                            cn(trackFill, 'shadow-[inset_0_0_0_1px_var(--line-strong)]'),
                        )}
                        style={
                          item.id === 'free' ? undefined : { backgroundColor: segmentHue(index) }
                        }
                        data-index={item.id === 'free' ? 'free' : index}
                        variants={reduced ? fade : pop}
                        initial="hidden"
                        animate="shown"
                        exit="gone"
                      />
                    )}
                  </AnimatePresence>
                </span>
                <span className="min-w-0 flex-1">
                  <Swap text={item.label} reduced={reduced} />
                </span>
              </span>
              <span className="flex items-baseline gap-1 pl-5 text-(length:--text-base) leading-body font-medium text-ink">
                <Ticker
                  value={item.value}
                  decimals={decimals}
                  locale={locale ?? 'en-US'}
                  reduced={reduced}
                />
                {unit && (
                  <span className="text-(length:--text-sm) font-normal text-ink-2">{unit}</span>
                )}
              </span>
            </button>
          )
        })}
      </div>
      <p className={srOnly} aria-live="polite" aria-atomic="true">
        {announced.message}
      </p>
    </div>
  )
}

export default UsageMeter
