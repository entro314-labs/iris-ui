'use client'

import {
  animate,
  motion,
  useInView,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useSpring,
  useTransform,
} from 'motion/react'
import type { MotionValue } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import type { KeyboardEvent, PointerEvent } from 'react'

import { motionTokens } from '@/lib/motion-tokens'
import { FLOOD_CARD, floodStyle, rampColor } from '@/lib/tiles'
import type { ChartSurface } from '@/lib/tiles'
import { cn } from '@/lib/utils'

import { AnimatedCounter } from '../animated-counter/animated-counter'

export interface GoalTrackerGoal {
  /** Stable identity. */
  id: string
  /** What the goal counts, such as "Pieces published". */
  label: string
  /** The target for the whole period. */
  goal: number
  /** Running total at the end of each day so far, oldest first. */
  series: number[]
  /** Formats the running total and the target. Defaults to a grouped whole number. */
  format?: (value: number) => string
}

/**
 * Use a goal tracker for a few targets over the same period, read on any day: each goal is a solid
 * tile with its share set large, and one scrubber moves every bar through the period together.
 */
export interface GoalTrackerProps {
  goals: GoalTrackerGoal[]
  /** Days in the period, such as 31 for October. */
  days: number
  /** Index of today within the period; the scrubber reads from day 0 up to here. */
  today: number
  /** Names the goals for assistive technology, such as "Polaris goals, October 2026". */
  label: string
  /** Name for a day index. Defaults to "Day 1", "Day 2"… */
  dayLabel?: (day: number) => string
  /** Called with the day being read, and with null when the reading returns to today. */
  onDayChange?: (day: number | null) => void
  /** `flood` makes the goals a coloured card that takes the colour of the progress being read. */
  surface?: ChartSurface
  className?: string
}

const grouped = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 })
const DEFAULT_FORMAT = (value: number) => grouped.format(value)
const DEFAULT_DAY_LABEL = (day: number) => `Day ${day + 1}`
const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value))

/** Running total at a fractional day, straight between days. */
function totalAt(series: number[], day: number) {
  if (!series.length) return 0
  const at = clamp(day, 0, series.length - 1)
  const low = Math.floor(at)
  const high = Math.min(series.length - 1, low + 1)
  return series[low]! + (series[high]! - series[low]!) * (at - low)
}

/**
 * How far past the goal a drag has to push before the bar gives way: about a day and a half of the
 * progress made on the day the goal was reached, and never less than 1.8% of the goal.
 */
function wallFor(goal: GoalTrackerGoal) {
  const crossed = goal.series.findIndex((value) => value >= goal.goal)
  const daily = crossed > 0 ? goal.series[crossed]! - goal.series[crossed - 1]! : 0
  return Math.max(0.018, (daily / goal.goal) * 1.5)
}

/** Most the track stretches while it holds at 100%, as a share of its width. */
const GIVE = 0.032

function GoalRow({
  goal,
  position,
  rise,
  day,
  pace,
  holding,
  pointed,
  flood,
  onPoint,
}: {
  goal: GoalTrackerGoal
  position: MotionValue<number>
  rise: MotionValue<number>
  day: number
  pace: number
  holding: boolean
  /** The goal the pointer is on, if any. */
  pointed: string | null
  flood: boolean
  onPoint: (id: string | null) => void
}) {
  const reduceMotion = !!useReducedMotion()
  const format = goal.format ?? DEFAULT_FORMAT
  const wall = wallFor(goal)
  const share = useTransform(() => (totalAt(goal.series, position.get()) / goal.goal) * rise.get())
  // Under the goal, holding at it, or past the wall. A goal breaks through once the reading settles past it, or once a moving hand pushes past its wall.
  const zoneOf = (value: number) => (value <= 1 ? 0 : value <= 1 + wall ? 1 : 2)
  const [zone, setZone] = useState(() => zoneOf(share.get()))
  useMotionValueEvent(share, 'change', (value) => {
    if (zoneOf(value) !== zone) setZone(zoneOf(value))
  })
  const over = zone === 2 || (zone === 1 && !holding)
  const push = useTransform(share, (value) =>
    !over && value > 1 && !reduceMotion ? 1 + GIVE * (1 - 1 / (1 + ((value - 1) / wall) * 2.2)) : 1,
  )
  const stretch = useSpring(push, motionTokens.spring.snappy)
  const fill = useTransform(share, (value) => `${(Math.min(1, value) - 1) * 100}%`)
  // The fill slides in from the left with its own copy of the row's text, held still against it, so
  // the text changes colour exactly at the fill's end. The copy also undoes the stretch.
  const hold = useTransform(share, (value) => `${(1 - Math.min(1, value)) * 100}%`)
  const level = useTransform(stretch, (value) => 1 / value)
  const color = useTransform(share, (value) => rampColor(clamp(value, 0, 1)))

  const total = goal.series[Math.min(day, goal.series.length - 1)] ?? 0
  const ratio = total / goal.goal
  const percent = Math.min(999, Math.round(ratio * 100))
  // The words follow the day read; the bar's own break-through follows the moving reading.
  const past = ratio > 1
  const ahead = !past && ratio > pace + 0.04
  const even = !past && !ahead && ratio > pace - 0.04
  const note = past
    ? `${Math.max(0, percent - 100)}% over`
    : ahead
      ? 'ahead of pace'
      : even
        ? 'on pace'
        : null

  const lit = pointed === goal.id
  // The row's text, drawn on the track and again on each fill, in the colour that reads there.
  const text = (tone: string, quiet: string) => (
    <span
      className={cn(
        'flex size-full items-center gap-3 px-4 py-3 transition-colors duration-fast ease-standard motion-reduce:transition-none',
        tone,
      )}
    >
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm leading-body font-medium">{goal.label}</span>
        <span className={cn('mt-0.5 block truncate text-xs leading-body tabular-nums', quiet)}>
          {format(total)} of {format(goal.goal)}
          {note && (
            <span className={cn(past && 'font-semibold')}>
              {' · '}
              {note}
            </span>
          )}
        </span>
      </span>
      <AnimatedCounter
        value={over ? percent : Math.min(100, percent)}
        suffix="%"
        className="flex-none font-semibold text-inherit"
      />
    </span>
  )
  const onFill = flood || lit ? 'text-surface' : 'text-on-ramp'

  return (
    <li
      className={cn(
        'relative transition-opacity duration-fast ease-standard motion-reduce:transition-none',
        // Every fill on the flood surface is white already, so there the other goals step back instead.
        flood && pointed !== null && !lit && 'opacity-45',
      )}
      onPointerEnter={(event) => event.pointerType === 'mouse' && onPoint(goal.id)}
    >
      <motion.span
        className="absolute inset-0 origin-left rounded-control bg-hover"
        style={{ scaleX: stretch }}
        aria-hidden="true"
      />
      <span className="relative block" aria-hidden="true">
        {text('text-ink', 'text-ink-2')}
      </span>
      <motion.span
        className="absolute inset-0 origin-left overflow-hidden rounded-control"
        style={{ scaleX: stretch }}
        aria-hidden="true"
      >
        <motion.span
          className="absolute inset-0 overflow-hidden rounded-control transition-[background-color] duration-fast ease-standard motion-reduce:transition-none"
          style={{ x: fill, backgroundColor: flood || lit ? 'var(--ink)' : color }}
        >
          <motion.span className="absolute inset-0 origin-left" style={{ x: hold, scaleX: level }}>
            {text(onFill, '')}
          </motion.span>
        </motion.span>
        {/* Past the goal, a second fill slides in from the right over the first. */}
        <motion.span
          className={cn(
            'absolute inset-0 rounded-control transition-[background-color] duration-fast ease-standard motion-reduce:transition-none',
            flood || lit ? 'bg-ink' : 'bg-orange',
          )}
          initial={false}
          animate={{ x: over ? '0%' : '100%' }}
          transition={reduceMotion ? { duration: 0 } : motionTokens.spring.smooth}
        >
          {text(flood || lit ? 'text-surface' : 'text-ink dark:text-on-status', '')}
        </motion.span>
      </motion.span>
      <span className="sr-only">
        {`${goal.label}: ${format(total)} of ${format(goal.goal)}, ${percent}%${note ? `, ${note}` : ''}`}
      </span>
    </li>
  )
}

export function GoalTracker({
  goals,
  days,
  today,
  label,
  dayLabel = DEFAULT_DAY_LABEL,
  onDayChange,
  surface = 'plain',
  className,
}: GoalTrackerProps) {
  const reduceMotion = !!useReducedMotion()
  const root = useRef<HTMLElement>(null)
  const track = useRef<HTMLDivElement>(null)
  const inView = useInView(root, { once: true, amount: 0.5 })
  const span = Math.max(1, days - 1)
  const end = clamp(today, 0, span)
  const position = useMotionValue(end)
  const rise = useMotionValue(0)
  const [day, setDay] = useState(end)
  const [dragging, setDragging] = useState(false)
  const [holding, setHolding] = useState(false)
  const [pointed, setPointed] = useState<string | null>(null)

  const onDay = useRef(onDayChange)
  useEffect(() => {
    onDay.current = onDayChange
  })
  useMotionValueEvent(position, 'change', (value) => {
    const next = clamp(Math.round(value), 0, end)
    if (next !== day) setDay(next)
  })
  const reported = useRef<number | null>(null)
  useEffect(() => {
    const next = day === end ? null : day
    if (next === reported.current) return
    reported.current = next
    onDay.current?.(next)
  }, [day, end])

  // The bars fill from empty the first time the goals come into view.
  useEffect(() => {
    if (reduceMotion) {
      rise.jump(1)
      return
    }
    if (!inView) return
    const controls = animate(rise, 1, {
      duration: motionTokens.duration.considered * 1.5,
      ease: [...motionTokens.ease.enter],
    })
    return () => controls.stop()
  }, [inView, reduceMotion, rise])

  const moving = useRef<{ stop: () => void } | null>(null)
  const glideTo = (to: number) => {
    moving.current?.stop()
    if (reduceMotion) position.jump(to)
    else moving.current = animate(position, to, motionTokens.spring.smooth)
  }
  // The reading follows the hand; while it is still moving, a goal at 100% holds instead of giving way.
  const follow = (to: number) => {
    moving.current?.stop()
    if (reduceMotion) {
      position.jump(Math.round(to))
      return
    }
    setHolding(true)
    moving.current = animate(position, to, {
      ...motionTokens.spring.snappy,
      onComplete: () => setHolding(false),
    })
  }

  const dayAt = (clientX: number) => {
    const rect = track.current?.getBoundingClientRect()
    if (!rect?.width) return end
    return clamp(((clientX - rect.left) / rect.width) * span, 0, end)
  }
  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    event.currentTarget.setPointerCapture?.(event.pointerId)
    setDragging(true)
    follow(dayAt(event.clientX))
  }
  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (dragging || event.pointerType === 'mouse') follow(dayAt(event.clientX))
  }
  const release = () => {
    setDragging(false)
    setHolding(false)
    glideTo(Math.round(clamp(position.get(), 0, end)))
  }
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const next = (
      {
        ArrowLeft: day - 1,
        ArrowDown: day - 1,
        ArrowRight: day + 1,
        ArrowUp: day + 1,
        PageDown: day - 7,
        PageUp: day + 7,
        Home: 0,
        End: end,
        Escape: end,
      } as Record<string, number>
    )[event.key]
    if (next === undefined) return
    event.preventDefault()
    glideTo(clamp(next, 0, end))
  }

  const flood = surface === 'flood'
  const progress = goals
    .filter((goal) => pointed === null || goal.id === pointed)
    .map((goal) =>
      Math.min(1, (goal.series[Math.min(day, goal.series.length - 1)] ?? 0) / goal.goal),
    )
  const pace = (day + 1) / days
  const crossed = [
    ...new Set(
      goals
        .map((goal) => goal.series.findIndex((value) => value >= goal.goal))
        .filter((at) => at >= 0),
    ),
  ]
  const thumb = useTransform(position, (value) => `${(value / span) * 100}%`)
  const reached = useTransform(position, (value) => `${(value / span - 1) * 100}%`)
  const reading = goals
    .map((goal) => {
      const format = goal.format ?? DEFAULT_FORMAT
      const total = goal.series[Math.min(day, goal.series.length - 1)] ?? 0
      return `${goal.label} ${format(total)} of ${format(goal.goal)}, ${Math.round((total / goal.goal) * 100)}%`
    })
    .join('; ')

  return (
    <section
      ref={root}
      className={cn('min-w-0 font-body tracking-body text-ink', flood && FLOOD_CARD, className)}
      style={
        flood
          ? floodStyle(progress.reduce((sum, at) => sum + at, 0) / Math.max(1, progress.length))
          : undefined
      }
      aria-label={label}
      onPointerLeave={(event) => event.pointerType === 'mouse' && setPointed(null)}
    >
      <ul className="m-0 flex list-none flex-col gap-1 p-0">
        {goals.map((goal) => (
          <GoalRow
            key={goal.id}
            goal={goal}
            position={position}
            rise={rise}
            day={day}
            pace={pace}
            holding={holding}
            pointed={pointed}
            flood={flood}
            onPoint={setPointed}
          />
        ))}
      </ul>
      <div className="mt-3 flex items-center gap-4">
        <p className="m-0 w-[104px] flex-none truncate text-xs leading-body text-ink tabular-nums">
          {dayLabel(day)}
          {day === end && <span className="text-ink-2"> · today</span>}
        </p>
        <div
          ref={track}
          role="slider"
          tabIndex={0}
          aria-label={`${label}, day`}
          aria-valuemin={1}
          aria-valuemax={end + 1}
          aria-valuenow={day + 1}
          aria-valuetext={`${dayLabel(day)}${day === end ? ', today' : ''}. ${reading}.`}
          className="relative flex h-8 min-w-0 flex-1 cursor-ew-resize touch-pan-y items-center rounded-button select-none [-webkit-tap-highlight-color:transparent] pointer-coarse:h-10"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={release}
          onPointerCancel={release}
          onPointerLeave={(event) => {
            if (event.pointerType !== 'mouse' || event.buttons) return
            setHolding(false)
            glideTo(end)
          }}
          onKeyDown={onKeyDown}
        >
          <span className="absolute inset-x-0 h-1.5 rounded-full bg-hover" />
          <span
            className="absolute left-0 h-1.5 rounded-full bg-hover-2"
            style={{ width: `${(end / span) * 100}%` }}
          />
          <span className="absolute inset-x-0 h-1.5 overflow-hidden rounded-full">
            <motion.span
              className="absolute inset-0 rounded-full bg-accent"
              style={{ x: reached }}
            />
          </span>
          {crossed.map((at) => (
            <span
              key={at}
              className={cn(
                'absolute size-1.5 -translate-x-1/2 rounded-full bg-orange shadow-[0_0_0_2px_var(--surface)] transition-opacity duration-fast ease-standard',
                at > day && 'opacity-55',
              )}
              style={{ left: `${(at / span) * 100}%` }}
            />
          ))}
          <motion.span
            className="pointer-events-none absolute inset-x-0 h-[18px]"
            style={{ x: thumb }}
            aria-hidden="true"
          >
            <span className="absolute top-0 left-0 size-[18px] -translate-x-1/2 rounded-full bg-control-thumb shadow-thumb" />
          </motion.span>
        </div>
      </div>
    </section>
  )
}

export default GoalTracker
