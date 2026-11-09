'use client'

import { ArrowRight, Check, Globe } from 'lucide-react'
import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from 'motion/react'
import { useId, useMemo, useRef, useState } from 'react'
import type { KeyboardEvent, MouseEvent, PointerEvent } from 'react'

import { motionTokens } from '@/lib/motion-tokens'
import { cn } from '@/lib/utils'
import { Avatar } from '@/registry/components/avatar/avatar'
import { Button } from '@/registry/components/button/button'
import SegmentedControl from '@/registry/components/segmented-control/segmented-control'

/** Minutes after midnight: `[start, end]`. */
export type SlotPickerSpan = [number, number]

/** One bookable day. */
export interface SlotPickerDay {
  /** The day as `YYYY-MM-DD`. */
  date: string
  /** The hours that can be booked, in minutes after midnight on the guest's clock. */
  open: SlotPickerSpan
  /** Meetings already in the calendar. */
  busy: SlotPickerSpan[]
}

/** The meeting that was booked. */
export interface SlotPickerBooking {
  date: string
  /** Start in minutes after midnight on the guest's clock. */
  start: number
  minutes: number
}

export interface SlotPickerProps {
  /** Visible heading: what the meeting is. It also names the day and time controls. */
  label: string
  /** The days that can be booked, in order. */
  days: SlotPickerDay[]
  /**
   * Who you are booking. `offset` is their clock minus yours, in minutes; their time shows beside
   * yours.
   */
  host?: { name: string; city?: string; offset?: number }
  /** Meeting lengths offered, in minutes. */
  durations?: number[]
  /** Your time zone as words, shown under the day. */
  timeZoneLabel?: string
  onBook?: (booking: SlotPickerBooking) => void
  /** Locale for the day and weekday names. Times are always 24-hour. */
  locale?: string
  className?: string
}

const DURATIONS = [30, 60, 90]
/** Meetings start on the quarter hour. */
const STEP = 15
/** Height of one minute on the day rail, in px. */
const PX = 0.8
/** Taken time is hatched as well as filled, so it reads without colour. */
const HATCH = 'repeating-linear-gradient(135deg, var(--line-strong) 0 1px, transparent 1px 6px)'

const { duration, spring } = motionTokens
const enterEase = [...motionTokens.ease.enter] as [number, number, number, number]

const pad = (value: number) => String(value).padStart(2, '0')
const clock = (minutes: number) => {
  const m = ((minutes % 1440) + 1440) % 1440
  return `${pad(Math.floor(m / 60))}:${pad(m % 60)}`
}
const range = (start: number, minutes: number) => `${clock(start)}–${clock(start + minutes)}`
const lengthLabel = (minutes: number) => (minutes < 60 ? `${minutes} min` : `${minutes / 60} h`)
const asDate = (iso: string) => {
  const [year = 1970, month = 1, day = 1] = iso.split('-').map(Number)
  return new Date(Date.UTC(year, month - 1, day))
}

/** Every quarter hour where the whole meeting fits between what is already booked. */
function startsFor(day: SlotPickerDay, minutes: number) {
  const out: number[] = []
  for (let t = day.open[0]; t + minutes <= day.open[1]; t += STEP)
    if (!day.busy.some(([a, b]) => t < b && t + minutes > a)) out.push(t)
  return out
}

/** The free start closest to a time. */
function nearest(starts: number[], target: number) {
  let best: number | null = null
  for (const s of starts)
    if (best === null || Math.abs(s - target) < Math.abs(best - target)) best = s
  return best
}

function freeMinutes(day: SlotPickerDay) {
  const busy = day.busy.reduce(
    (sum, [a, b]) => sum + Math.max(0, Math.min(b, day.open[1]) - Math.max(a, day.open[0])),
    0,
  )
  return day.open[1] - day.open[0] - busy
}

/**
 * Booking a meeting on a real day rail. Pick a length and a day, then press a free gap and the
 * meeting lands there; drag it and it hops over what is already booked instead of sliding under it.
 * A new length grows the meeting in place and moves it only when it no longer fits. The placed
 * meeting is a slider over the free starts, so the arrow keys move it from gap to gap; Enter on the
 * empty rail places it in the first one.
 */
export function SlotPicker({
  label,
  days,
  host,
  durations = DURATIONS,
  timeZoneLabel,
  onBook,
  locale = 'en-GB',
  className,
}: SlotPickerProps) {
  const uid = useId()
  const headingId = `${uid}-heading`
  const reduced = useReducedMotion() ?? false
  const [minutes, setMinutes] = useState(durations[0] ?? 30)
  const [dayIndex, setDayIndex] = useState(() =>
    Math.max(
      0,
      days.findIndex((d) => startsFor(d, durations[0] ?? 30).length > 0),
    ),
  )
  const [start, setStart] = useState<number | null>(null)
  const [ghost, setGhost] = useState<number | null>(null)
  const [dragging, setDragging] = useState(false)
  const [booked, setBooked] = useState(false)
  const railRef = useRef<HTMLDivElement>(null)
  const meetingRef = useRef<HTMLDivElement>(null)
  const dayRefs = useRef<Array<HTMLButtonElement | null>>([])
  const grabRef = useRef(0)

  const weekday = useMemo(
    () => new Intl.DateTimeFormat(locale, { weekday: 'short', timeZone: 'UTC' }),
    [locale],
  )
  const longDate = useMemo(
    () =>
      new Intl.DateTimeFormat(locale, {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        timeZone: 'UTC',
      }),
    [locale],
  )

  const day = days[dayIndex]
  const starts = day ? startsFor(day, minutes) : []
  const from = Math.min(...days.map((d) => d.open[0]))
  const to = Math.max(...days.map((d) => d.open[1]))
  const hours: number[] = []
  for (let t = Math.ceil(from / 60) * 60; t <= to; t += 60) hours.push(t)
  const dayName = day ? longDate.format(asDate(day.date)) : ''

  const move = reduced ? { duration: 0 } : spring.morph
  const fade = { duration: reduced ? 0 : duration.exit, ease: enterEase }

  /** Minutes on the rail under the pointer. */
  const minuteAt = (event: PointerEvent) => {
    const rect = railRef.current?.getBoundingClientRect()
    return rect ? from + (event.clientY - rect.top) / PX : from
  }
  const place = (next: number | null) => {
    setStart(next)
    setBooked(false)
  }
  const isOver = (at: number) => start !== null && at >= start && at <= start + minutes

  const onDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return
    const at = minuteAt(event)
    const onBlock = isOver(at)
    // Grab the meeting where it was held; a press elsewhere drops it there, centred on the pointer.
    grabRef.current = onBlock && start !== null ? at - start : minutes / 2
    if (!onBlock) place(nearest(starts, at - minutes / 2))
    event.currentTarget.setPointerCapture(event.pointerId)
    setDragging(true)
    setGhost(null)
  }
  const onMove = (event: PointerEvent<HTMLDivElement>) => {
    const at = minuteAt(event)
    if (dragging) {
      const next = nearest(starts, at - grabRef.current)
      if (next !== start) place(next)
      return
    }
    setGhost(
      event.pointerType === 'mouse' && !isOver(at) && !booked
        ? nearest(starts, at - minutes / 2)
        : null,
    )
  }

  const onMeetingKey = (event: KeyboardEvent<HTMLDivElement>) => {
    if (start === null) return
    const index = starts.indexOf(start)
    const moves: Record<string, number | undefined> = {
      ArrowUp: starts[Math.max(0, index - 1)],
      ArrowLeft: starts[Math.max(0, index - 1)],
      ArrowDown: starts[Math.min(starts.length - 1, index + 1)],
      ArrowRight: starts[Math.min(starts.length - 1, index + 1)],
      PageUp: starts[Math.max(0, index - 4)],
      PageDown: starts[Math.min(starts.length - 1, index + 4)],
      Home: starts[0],
      End: starts.at(-1),
    }
    if (!(event.key in moves)) return
    event.preventDefault()
    place(moves[event.key] ?? start)
  }

  const pickMinutes = (next: number) => {
    setMinutes(next)
    if (!day) return
    const fits = startsFor(day, next)
    // A day with no room for the new length cannot stay picked: move to the first day that has room.
    if (fits.length === 0) {
      const open = days.findIndex((d) => startsFor(d, next).length > 0)
      setDayIndex(Math.max(0, open))
      place(null)
      return
    }
    // Grow in place when it fits; otherwise move to the closest gap.
    if (start !== null) place(fits.includes(start) ? start : nearest(fits, start))
  }

  // The keyboard way in before anything is placed: Enter or Space on the empty rail drops the meeting in the first free gap.
  const placeFirst = (event: MouseEvent<HTMLButtonElement>) => {
    if (event.detail !== 0 || starts.length === 0) return
    place(starts[0] ?? null)
    requestAnimationFrame(() => meetingRef.current?.focus())
  }

  const pickDay = (index: number) => {
    setDayIndex(index)
    place(null)
  }
  const bookable = (index: number) => {
    const d = days[index]
    return d !== undefined && startsFor(d, minutes).length > 0
  }
  const onDayKey = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const steps: Record<string, number> = {
      ArrowLeft: -1,
      ArrowUp: -1,
      ArrowRight: 1,
      ArrowDown: 1,
    }
    const by = steps[event.key]
    let next: number | undefined
    if (by !== undefined) {
      for (let i = index + by; i >= 0 && i < days.length; i += by)
        if (bookable(i)) {
          next = i
          break
        }
    } else if (event.key === 'Home') next = days.findIndex((_, i) => bookable(i))
    else if (event.key === 'End') next = days.findLastIndex((_, i) => bookable(i))
    else return
    event.preventDefault()
    if (next === undefined || next < 0) return
    pickDay(next)
    dayRefs.current[next]?.focus()
  }

  const hostFirst = host?.name.split(' ')[0]
  const hostTime =
    start !== null && host?.offset
      ? `${clock(start + host.offset)} for ${hostFirst}${host.city ? ` in ${host.city}` : ''}`
      : null

  return (
    <section
      aria-labelledby={headingId}
      className={cn('w-full max-w-sm rounded-card bg-surface p-4 text-ink shadow-card', className)}
    >
      <header className="flex items-center gap-3">
        {host && <Avatar name={host.name} />}
        <div className="min-w-0 flex-1">
          <h3 id={headingId} className="truncate text-label leading-body font-medium text-ink">
            {label}
          </h3>
          {host && <p className="truncate text-xs leading-body text-ink-2">with {host.name}</p>}
        </div>
      </header>

      <SegmentedControl
        className="mt-4 w-full"
        label="Meeting length"
        options={durations.map((d) => ({ value: String(d), label: lengthLabel(d) }))}
        value={String(minutes)}
        onValueChange={(next) => pickMinutes(Number(next))}
      />

      <LayoutGroup id={uid}>
        <div
          role="radiogroup"
          aria-label={`Day for ${label}`}
          className="mt-3 grid gap-0.5"
          style={{ gridTemplateColumns: `repeat(${Math.max(1, days.length)}, minmax(0, 1fr))` }}
        >
          {days.map((d, i) => {
            const date = asDate(d.date)
            const full = !bookable(i)
            const selected = i === dayIndex
            // Whole and half hours read better than 4.25 h.
            const free = Math.floor(freeMinutes(d) / 30) / 2
            return (
              <button
                key={d.date}
                ref={(node) => {
                  dayRefs.current[i] = node
                }}
                type="button"
                role="radio"
                aria-checked={selected}
                aria-label={`${longDate.format(date)}, ${full ? 'full' : `${free} h free`}`}
                tabIndex={selected ? 0 : -1}
                disabled={full}
                onClick={() => pickDay(i)}
                onKeyDown={(event) => onDayKey(event, i)}
                className={cn(
                  'relative flex h-15 min-w-0 flex-col items-center justify-center gap-0.5 rounded-control bg-transparent px-1 tabular-nums transition-[background-color,scale] duration-fast ease-standard [-webkit-tap-highlight-color:transparent] enabled:active:scale-[.96] disabled:cursor-default disabled:opacity-36 motion-reduce:transition-none',
                  !selected && 'enabled:hover:bg-hover',
                )}
              >
                {selected && (
                  <motion.span
                    layoutId="day"
                    className="absolute inset-0 rounded-[inherit] bg-accent"
                    transition={move}
                    aria-hidden="true"
                  />
                )}
                <span
                  className={cn(
                    'relative text-caption/none font-medium',
                    selected ? 'text-on-accent opacity-80' : 'text-ink-3',
                  )}
                >
                  {weekday.format(date)}
                </span>
                <span
                  className={cn(
                    'relative text-base/none font-semibold tracking-body',
                    selected ? 'text-on-accent' : 'text-ink',
                  )}
                >
                  {date.getUTCDate()}
                </span>
                <span
                  className={cn(
                    'relative text-micro/none',
                    selected ? 'text-on-accent opacity-80' : 'text-ink-2',
                  )}
                >
                  {full ? 'Full' : `${free} h free`}
                </span>
              </button>
            )
          })}
        </div>
      </LayoutGroup>

      {/* The day: hour lines, what is taken, and the meeting being placed. */}
      <div className="mt-4 flex gap-2">
        <div
          aria-hidden="true"
          className="relative w-10 shrink-0"
          style={{ height: (to - from) * PX }}
        >
          {hours.map((t) => (
            <span
              key={t}
              className="absolute right-0 -translate-y-1/2 text-micro leading-none text-ink-3 tabular-nums"
              style={{ top: (t - from) * PX }}
            >
              {clock(t)}
            </span>
          ))}
        </div>
        <div
          ref={railRef}
          className={cn(
            'relative flex-1 touch-none select-none',
            dragging ? 'cursor-grabbing' : 'cursor-pointer',
          )}
          style={{ height: (to - from) * PX }}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={() => setDragging(false)}
          onPointerCancel={() => setDragging(false)}
          onPointerLeave={() => setGhost(null)}
        >
          {start === null && (
            <button
              type="button"
              aria-label={`${dayName}: no time picked. Press Enter to place a ${lengthLabel(minutes)} meeting in the first free gap.`}
              className="pointer-events-none absolute inset-0 rounded-control"
              onClick={placeFirst}
            />
          )}
          {hours.map((t) => (
            <span
              key={t}
              aria-hidden="true"
              className="absolute inset-x-0 border-t border-line-soft"
              style={{ top: (t - from) * PX }}
            />
          ))}
          {day && day.open[0] > from && <Blocked from={from} span={[from, day.open[0]]} />}
          {day && day.open[1] < to && <Blocked from={from} span={[day.open[1], to]} />}
          {day?.busy.map((span) => (
            <Blocked key={`${day.date}-${span[0]}`} from={from} span={span} label="Busy" />
          ))}

          {ghost !== null && start !== ghost && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 rounded-control border border-dashed border-accent bg-accent-tint"
              style={{ top: (ghost - from) * PX, height: minutes * PX }}
            >
              <span className="absolute top-1 left-2 text-micro leading-none font-medium text-accent-ink tabular-nums">
                {range(ghost, minutes)}
              </span>
            </div>
          )}

          {start !== null && (
            <motion.div
              key={dayIndex}
              className="absolute inset-x-0 top-0"
              initial={{ y: (start - from) * PX, height: minutes * PX }}
              animate={{ y: (start - from) * PX, height: minutes * PX }}
              transition={move}
            >
              <div
                ref={meetingRef}
                role="slider"
                tabIndex={0}
                aria-label={`${label}, ${dayName}`}
                aria-valuemin={starts[0] ?? start}
                aria-valuemax={starts.at(-1) ?? start}
                aria-valuenow={start}
                aria-valuetext={`${range(start, minutes)}${booked ? ', booked' : ''}`}
                aria-orientation="vertical"
                onKeyDown={onMeetingKey}
                className={cn(
                  'flex size-full items-start gap-1 overflow-hidden rounded-control px-2 py-1 text-caption leading-snug font-medium tabular-nums transition-colors duration-standard ease-standard motion-reduce:transition-none',
                  booked ? 'bg-green text-on-status' : 'bg-accent text-on-accent shadow-btn',
                  !booked && !dragging && 'cursor-grab',
                )}
              >
                {booked && (
                  <Check className="mt-0.5 size-3 shrink-0" strokeWidth={2.5} aria-hidden="true" />
                )}
                <span className="truncate">{range(start, minutes)}</span>
              </div>
            </motion.div>
          )}
        </div>
      </div>

      {timeZoneLabel && (
        <p className="mt-3 flex items-center gap-1.5 text-xs leading-body text-ink-2">
          <Globe size={14} strokeWidth={1.75} aria-hidden="true" />
          {timeZoneLabel}
        </p>
      )}

      <div className="mt-4 flex items-center gap-3 border-t border-line-soft pt-4">
        <div className="relative h-9 min-w-0 flex-1 overflow-hidden" aria-live="polite">
          <AnimatePresence initial={false} mode="popLayout">
            <motion.div
              key={start === null || !day ? 'none' : 'some'}
              className="absolute inset-0 flex flex-col justify-center"
              initial={{ opacity: 0, y: reduced ? 0 : 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: reduced ? 0 : -8 }}
              transition={fade}
            >
              {start === null || !day ? (
                <p className="text-xs leading-body text-ink-2">
                  Press a free gap, then drag it to move.
                </p>
              ) : (
                <>
                  <p className="truncate text-label leading-snug font-medium text-ink tabular-nums">
                    {dayName} · {range(start, minutes)}
                  </p>
                  {hostTime && (
                    <p className="truncate text-xs leading-snug text-ink-2 tabular-nums">
                      {hostTime}
                    </p>
                  )}
                </>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
        <Button
          variant={booked ? 'success' : 'primary'}
          size="sm"
          className="shrink-0"
          disabled={start === null}
          onClick={() => {
            if (!day || start === null || booked) return
            onBook?.({ date: day.date, start, minutes })
            setBooked(true)
          }}
        >
          {booked ? (
            <>
              <Check size={14} strokeWidth={2} aria-hidden="true" />
              Booked
            </>
          ) : (
            <>
              Confirm
              <ArrowRight size={14} strokeWidth={2} aria-hidden="true" />
            </>
          )}
        </Button>
      </div>
    </section>
  )
}

/** A meeting already in the calendar, or the hours outside the day. */
function Blocked({ span, from, label }: { span: SlotPickerSpan; from: number; label?: string }) {
  const height = (span[1] - span[0]) * PX
  return (
    <div
      aria-hidden="true"
      className={cn(
        'absolute inset-x-0 overflow-hidden',
        label && 'rounded-control border border-line bg-hover',
      )}
      style={{ top: (span[0] - from) * PX, height, backgroundImage: HATCH }}
    >
      {label && height >= 20 && (
        <span className="absolute top-1 left-2 text-micro leading-none font-medium text-ink-2">
          {label}
        </span>
      )}
    </div>
  )
}

export default SlotPicker
