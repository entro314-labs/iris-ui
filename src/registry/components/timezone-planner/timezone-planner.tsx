'use client'

import { Minus, Plus } from 'lucide-react'
import {
  animate,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useTransform,
} from 'motion/react'
import type { AnimationPlaybackControls, MotionValue } from 'motion/react'
import { useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import type { KeyboardEvent, PointerEvent } from 'react'

import { motionTokens } from '@/lib/motion-tokens'
import { RollingNumber, physicalSpring } from '@/lib/rolling-number'
import { cn } from '@/lib/utils'
import { Button } from '@/registry/components/button/button'

/** Someone in the meeting, on their own clock. */
export interface TimezonePlannerPerson {
  id: string
  name: string
  city: string
  /** IANA time zone, such as `Europe/Athens`. */
  timeZone: string
  /** Start of their working day, in local hours. Defaults to 9. */
  workStart?: number
  /** End of their working day, in local hours. Defaults to 18. */
  workEnd?: number
}

/** The meeting as it settled. */
export interface TimezonePlannerSlot {
  start: Date
  end: Date
  /** Ids of the people for whom the whole meeting falls in working hours. */
  available: string[]
}

export interface TimezonePlannerProps {
  /** Visible heading; it also names the time control. */
  label: string
  /** The people meeting. The first is you: the dial runs on your clock. */
  people: TimezonePlannerPerson[]
  /** The day to plan. Defaults to today. */
  date?: Date
  /** Start of the meeting in minutes after midnight, on the first person's clock. */
  defaultStart?: number
  /** Length of the meeting in minutes, from 30 to 480. */
  defaultDuration?: number
  /** Runs when the meeting settles: after a drag, a key press or the best time button. */
  onChange?: (slot: TimezonePlannerSlot) => void
  /** Locale for the day and weekday names. Times are always 24-hour. */
  locale?: string
  className?: string
}

const DAY = 1440
const STEP = 15
const MIN_DURATION = 30
const MAX_DURATION = 480
/** Local hours that count as asleep, whatever the working day is. */
const NIGHT_FROM = 22
const NIGHT_TO = 7
const OFFSET = /GMT([+-])(\d{1,2})(?::?(\d{2}))?/
const TAU = Math.PI * 2

/* The dial, in viewBox units: one ring per person between R_IN and R_OUT, the meeting a wedge across all of them. */
const SIZE = 340
const C = SIZE / 2
const R_OUT = 134
const R_IN = 60
const RING_GAP = 4
const WEDGE_IN = R_IN - 7
const WEDGE_OUT = R_OUT + 6
const LABEL_R = 154
const HOURS = Array.from({ length: 24 }, (_, hour) => hour)
/** How far past a wedge edge, in viewBox units, still grabs that edge. */
const EDGE_REACH = 13
/** How far a flung wedge coasts on release, in seconds of its speed. */
const COAST = 0.14

/** The wedge glides on the smooth spring, written physically so a fling's speed carries into it. */
const glide = physicalSpring(motionTokens.spring.smooth, 0.5)

type Status = 'working' | 'early' | 'late' | 'asleep'
const STATUS_LABEL: Record<Status, string> = {
  working: 'Working',
  early: 'Early',
  late: 'Late',
  asleep: 'Asleep',
}

type Kind = 'work' | 'night' | 'off'
interface Segment {
  from: number
  to: number
  kind: Kind
}
interface Day {
  /** Each person's offset from the first person, in minutes. */
  shifts: number[]
  label: string
  /** Minutes after midnight on your clock, when the day is today. */
  now: number | null
  /** The instant of midnight on your clock. */
  midnight: number
}
type Grab = { mode: 'move'; offset: number } | { mode: 'start'; end: number } | { mode: 'end' }

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value))
const snap = (value: number) => Math.round(value / STEP) * STEP
const mod = (value: number, by: number) => ((value % by) + by) % by
const pad = (value: number) => String(value).padStart(2, '0')
/** The shortest way round the dial from `from` to `to`, in minutes. */
const turn = (from: number, to: number) => mod(to - from + DAY / 2, DAY) - DAY / 2
const round = (value: number) => Math.round(value * 100) / 100
const clock = (minutes: number) => {
  const m = mod(Math.round(minutes), DAY)
  return `${pad(Math.floor(m / 60))}:${pad(m % 60)}`
}
const lengthLabel = (minutes: number) =>
  minutes % 60 === 0
    ? `${minutes / 60} h`
    : `${minutes >= 60 ? `${Math.floor(minutes / 60)} h ` : ''}${minutes % 60} min`
const shiftLabel = (shift: number) => {
  if (shift === 0) return 'Same time'
  const minutes = Math.abs(shift) % 60
  return `${shift > 0 ? '+' : '−'}${Math.floor(Math.abs(shift) / 60)} h${minutes ? ` ${minutes}` : ''}`
}

/** A zone's offset from UTC at an instant, in minutes, read from Intl. */
function offsetOf(timeZone: string, at: Date) {
  const name =
    new Intl.DateTimeFormat('en-US', { timeZone, timeZoneName: 'longOffset' })
      .formatToParts(at)
      .find((part) => part.type === 'timeZoneName')?.value ?? 'GMT'
  const match = OFFSET.exec(name)
  if (!match) return 0
  return (match[1] === '-' ? -1 : 1) * (Number(match[2]) * 60 + Number(match[3] ?? 0))
}

/** Wall-clock fields of an instant in a zone. */
function fieldsIn(timeZone: string, at: Date) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: 'numeric',
    minute: 'numeric',
    hourCycle: 'h23',
  }).formatToParts(at)
  const get = (type: string) => Number(parts.find((part) => part.type === type)?.value ?? 0)
  return {
    year: get('year'),
    month: get('month'),
    day: get('day'),
    minutes: get('hour') * 60 + get('minute'),
  }
}

function buildDay(people: TimezonePlannerPerson[], date: Date, now: Date, locale: string): Day {
  const zone = people[0]?.timeZone ?? 'UTC'
  const f = fieldsIn(zone, date)
  // Noon on the planned day, so the offsets are that day's, daylight saving included.
  const noon = new Date(Date.UTC(f.year, f.month - 1, f.day, 12))
  const own = offsetOf(zone, noon)
  const t = fieldsIn(zone, now)
  return {
    shifts: people.map((person) => offsetOf(person.timeZone, noon) - own),
    label: new Intl.DateTimeFormat(locale, {
      timeZone: zone,
      weekday: 'short',
      day: 'numeric',
      month: 'short',
    }).format(noon),
    now: t.year === f.year && t.month === f.month && t.day === f.day ? t.minutes : null,
    midnight: Date.UTC(f.year, f.month - 1, f.day) - own * 60_000,
  }
}

function kindAt(local: number, start: number, end: number): Kind {
  const hour = mod(local, DAY) / 60
  if (hour >= start && hour < end) return 'work'
  if (hour >= NIGHT_FROM || hour < NIGHT_TO) return 'night'
  return 'off'
}

/** One person's ring, cut wherever their day changes kind. */
function segmentsFor(person: TimezonePlannerPerson, shift: number) {
  const segments: Segment[] = []
  for (let m = 0; m < DAY; m += STEP) {
    const kind = kindAt(m + shift, person.workStart ?? 9, person.workEnd ?? 18)
    const last = segments.at(-1)
    if (last?.kind === kind) last.to = m + STEP
    else segments.push({ from: m, to: m + STEP, kind })
  }
  return segments
}

function statusFor(
  person: TimezonePlannerPerson,
  shift: number,
  start: number,
  duration: number,
): Status {
  const workStart = (person.workStart ?? 9) * 60
  const workEnd = (person.workEnd ?? 18) * 60
  const local = start + shift
  const midnight = Math.floor(local / DAY) * DAY
  if (local >= midnight + workStart && local + duration <= midnight + workEnd) return 'working'
  if (kindAt(local, workStart / 60, workEnd / 60) === 'night') return 'asleep'
  return mod(local, DAY) < workStart ? 'early' : 'late'
}

/** Minutes of the meeting that fall outside someone's working day. */
function outsideMinutes(
  person: TimezonePlannerPerson,
  shift: number,
  start: number,
  duration: number,
) {
  let outside = 0
  for (let m = start; m < start + duration; m += STEP)
    if (kindAt(m + shift, person.workStart ?? 9, person.workEnd ?? 18) !== 'work') outside += STEP
  return outside
}

/**
 * The start that keeps the most people inside their working day, then the fewest minutes outside
 * it.
 */
function bestStart(people: TimezonePlannerPerson[], shifts: number[], duration: number) {
  let best = 0
  let bestScore = Number.NEGATIVE_INFINITY
  for (let s = 0; s < DAY; s += STEP) {
    let score = 0
    people.forEach((person, i) => {
      const shift = shifts[i] ?? 0
      if (statusFor(person, shift, s, duration) === 'working') score += 10_000
      score -= outsideMinutes(person, shift, s, duration)
    })
    if (score > bestScore) {
      bestScore = score
      best = s
    }
  }
  return best
}

/** A point on the dial: minutes run clockwise from midnight at the top. */
function polar(radius: number, minutes: number) {
  const angle = (minutes / DAY) * TAU
  return [round(C + radius * Math.sin(angle)), round(C - radius * Math.cos(angle))] as const
}

/** An annular slice between two radii and two times. */
function slice(r0: number, r1: number, from: number, to: number) {
  if (to - from >= DAY)
    return `M ${C} ${C - r1} A ${r1} ${r1} 0 1 1 ${C} ${C + r1} A ${r1} ${r1} 0 1 1 ${C} ${C - r1} M ${C} ${C - r0} A ${r0} ${r0} 0 1 0 ${C} ${C + r0} A ${r0} ${r0} 0 1 0 ${C} ${C - r0} Z`
  const large = to - from > DAY / 2 ? 1 : 0
  const [ax, ay] = polar(r1, from)
  const [bx, by] = polar(r1, to)
  const [cx, cy] = polar(r0, to)
  const [dx, dy] = polar(r0, from)
  return `M ${ax} ${ay} A ${r1} ${r1} 0 ${large} 1 ${bx} ${by} L ${cx} ${cy} A ${r0} ${r0} 0 ${large} 0 ${dx} ${dy} Z`
}

function ringBounds(index: number, count: number) {
  const width = (R_OUT - R_IN - RING_GAP * (count - 1)) / count
  const outer = R_OUT - index * (width + RING_GAP)
  return { outer, inner: outer - width }
}

/* Outside the meeting the rings are a quiet tint; inside the wedge they light up. */
const KIND_BASE: Record<Kind, string> = {
  work: 'fill-[color-mix(in_oklab,var(--green)_24%,transparent)]',
  off: 'fill-hover',
  night: 'fill-hover-2',
}
const KIND_LIT: Record<Kind, string> = {
  work: 'fill-green',
  off: 'fill-line-strong',
  night: 'fill-ink-3',
}

/** The clock, read to the minute, so the hand for now moves on its own. */
const subscribeMinute = (notify: () => void) => {
  const timer = window.setInterval(notify, 15_000)
  return () => window.clearInterval(timer)
}
const currentMinute = () => Math.floor(Date.now() / 60_000)

/**
 * A 24-hour dial for finding a meeting time across time zones. Each person is a ring split into
 * their working hours, their evening and their night; the meeting is a wedge across the rings that
 * lights up what it covers. Drag the wedge to move it (a fling coasts to the nearest quarter hour),
 * drag either edge to change its length, or press anywhere on the dial to bring it there. The list
 * beside the dial shows each person's local time and whether they are working; "Find best time"
 * glides to the start that keeps the most people in their working day. Offsets come from Intl, for
 * the planned day, so daylight saving is right. The readout in the middle is the keyboard handle.
 */
export function TimezonePlanner({
  label,
  people,
  date,
  defaultStart = 9 * 60,
  defaultDuration = 60,
  onChange,
  locale = 'en-GB',
  className,
}: TimezonePlannerProps) {
  const reduced = useReducedMotion() ?? false
  const uid = useId()
  const clipId = `${uid}-wedge`
  const headingId = `${uid}-heading`
  // Offsets depend on the day and "now" on the clock, so both wait for the browser rather than differ from the server.
  const minute = useSyncExternalStore<number | null>(subscribeMinute, currentMinute, () => null)
  const dateKey = date?.getTime()
  const day = useMemo(() => {
    if (minute === null) return null
    const now = new Date(minute * 60_000)
    return buildDay(people, dateKey === undefined ? now : new Date(dateKey), now, locale)
  }, [minute, people, dateKey, locale])

  const initialDuration = clamp(snap(defaultDuration), MIN_DURATION, MAX_DURATION)
  const [slot, setSlot] = useState({
    start: mod(snap(defaultStart), DAY),
    duration: initialDuration,
  })
  const [hover, setHover] = useState<number | null>(null)
  const [focus, setFocus] = useState<number | null>(null)
  const [dragging, setDragging] = useState(false)

  // The start runs unbounded, so a wedge dragged past midnight keeps going the same way.
  const start = useMotionValue(slot.start)
  const duration = useMotionValue(initialDuration)
  const svgRef = useRef<SVGSVGElement>(null)
  const grabRef = useRef<Grab | null>(null)
  const lastRef = useRef(0)
  const glideRef = useRef<AnimationPlaybackControls | null>(null)

  const segments = useMemo(
    () => (day ? people.map((person, i) => segmentsFor(person, day.shifts[i] ?? 0)) : []),
    [day, people],
  )

  const wedge = useTransform(() =>
    slice(WEDGE_IN, WEDGE_OUT, start.get(), start.get() + duration.get()),
  )
  const startX = useTransform(() => polar(WEDGE_OUT, start.get())[0])
  const startY = useTransform(() => polar(WEDGE_OUT, start.get())[1])
  const endX = useTransform(() => polar(WEDGE_OUT, start.get() + duration.get())[0])
  const endY = useTransform(() => polar(WEDGE_OUT, start.get() + duration.get())[1])

  // Runs every frame of a drag or glide; React only hears about it when the readout changes.
  const sync = () => {
    const next = { start: mod(snap(start.get()), DAY), duration: duration.get() }
    setSlot((prev) => (prev.start === next.start && prev.duration === next.duration ? prev : next))
  }
  useMotionValueEvent(start, 'change', sync)
  useMotionValueEvent(duration, 'change', sync)
  useEffect(() => () => glideRef.current?.stop(), [])

  const commit = (s: number, d: number) => {
    if (!day) return
    const from = mod(snap(s), DAY)
    onChange?.({
      start: new Date(day.midnight + from * 60_000),
      end: new Date(day.midnight + (from + d) * 60_000),
      available: people
        .filter((person, i) => statusFor(person, day.shifts[i] ?? 0, from, d) === 'working')
        .map((person) => person.id),
    })
  }

  /** Springs the wedge to a time, the short way round, carrying any fling. */
  const glideTo = (target: number, velocity = 0) => {
    glideRef.current?.stop()
    const from = start.get()
    const to = from + turn(from, snap(target))
    if (reduced) start.jump(to)
    else glideRef.current = animate(start, to, { ...glide, velocity })
    commit(to, duration.get())
  }

  /** Pointer position as minutes on the dial and distance from its middle, in viewBox units. */
  const pointAt = (clientX: number, clientY: number) => {
    const rect = svgRef.current?.getBoundingClientRect()
    if (!rect) return { minutes: 0, r: 0 }
    const scale = SIZE / rect.width
    const dx = (clientX - rect.left) * scale - C
    const dy = (clientY - rect.top) * scale - C
    return { minutes: mod((Math.atan2(dx, -dy) / TAU) * DAY, DAY), r: Math.hypot(dx, dy) }
  }

  const grabFor = (minutes: number, r: number): Grab | null => {
    const s = start.get()
    const d = duration.get()
    // The edges reach a little outside the wedge and only a little way in, so a short meeting still has a middle to grab.
    const reach = (EDGE_REACH / Math.max(r, R_IN)) * (DAY / TAU)
    const inside = Math.min(reach / 2, d / 4)
    const fromStart = turn(s, minutes)
    const fromEnd = turn(s + d, minutes)
    if (fromStart >= -reach && fromStart <= inside) return { mode: 'start', end: s + d }
    if (fromEnd >= -inside && fromEnd <= reach) return { mode: 'end' }
    const into = mod(minutes - s, DAY)
    return into < d ? { mode: 'move', offset: into } : null
  }

  const ringAt = (r: number) => {
    for (let i = 0; i < people.length; i++) {
      const { outer, inner } = ringBounds(i, people.length)
      if (r <= outer + RING_GAP / 2 && r >= inner - RING_GAP / 2) return i
    }
    return null
  }

  const onPointerDown = (event: PointerEvent<SVGSVGElement>) => {
    if (!day || grabRef.current || event.button !== 0) return
    const { minutes, r } = pointAt(event.clientX, event.clientY)
    // The middle holds the readout, and past the hour labels is outside the dial.
    if (r < WEDGE_IN - 4 || r > LABEL_R + 8) return
    event.currentTarget.setPointerCapture(event.pointerId)
    lastRef.current = minutes
    const grab = grabFor(minutes, r)
    if (grab) {
      glideRef.current?.stop()
      grabRef.current = grab
    } else {
      // A press anywhere else brings the meeting there, and it keeps following if the pointer drags on.
      const d = duration.get()
      glideTo(minutes - d / 2)
      grabRef.current = { mode: 'move', offset: d / 2 }
    }
    setDragging(true)
    setHover(null)
  }

  const dragTo = (minutes: number, grab: Grab) => {
    // Unwrap the pointer so crossing midnight keeps the same direction.
    const pointer = lastRef.current + turn(lastRef.current, minutes)
    lastRef.current = pointer
    if (grab.mode === 'move') {
      start.set(pointer - grab.offset)
      return
    }
    // Dragged back past the other edge, the meeting stays at its shortest.
    const span = mod(grab.mode === 'end' ? pointer - start.get() : grab.end - pointer, DAY)
    const d = clamp(
      snap(span > (MAX_DURATION + DAY) / 2 ? MIN_DURATION : span),
      MIN_DURATION,
      MAX_DURATION,
    )
    if (grab.mode === 'start') start.set(grab.end - d)
    duration.set(d)
  }

  const onPointerMove = (event: PointerEvent<SVGSVGElement>) => {
    const { minutes, r } = pointAt(event.clientX, event.clientY)
    const grab = grabRef.current
    if (grab) {
      glideRef.current?.stop()
      dragTo(minutes, grab)
      return
    }
    if (event.pointerType !== 'mouse') return
    const onDial = r >= WEDGE_IN - 4 && r <= WEDGE_OUT + 4
    setHover(onDial ? minutes : null)
    setFocus(onDial ? ringAt(r) : null)
  }

  const onPointerUp = () => {
    const grab = grabRef.current
    if (!grab) return
    grabRef.current = null
    setDragging(false)
    if (grab.mode !== 'move') {
      commit(start.get(), duration.get())
      return
    }
    // A fling coasts on a little, then settles on the quarter hour.
    const velocity = reduced ? 0 : start.getVelocity()
    glideTo(start.get() + clamp(velocity * COAST, -120, 120), velocity)
  }

  const resize = (by: number) => {
    const d = clamp(duration.get() + by, MIN_DURATION, MAX_DURATION)
    duration.set(d)
    commit(start.get(), d)
  }

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === '-' || event.key === '+' || event.key === '=') {
      event.preventDefault()
      resize(event.key === '-' ? -STEP : STEP)
      return
    }
    const s = snap(start.get())
    const by = event.shiftKey ? 60 : STEP
    const moves: Record<string, number> = {
      ArrowLeft: s - by,
      ArrowDown: s - by,
      ArrowRight: s + by,
      ArrowUp: s + by,
      PageDown: s - 60,
      PageUp: s + 60,
      Home: s - mod(s, DAY),
      End: s - mod(s, DAY) + DAY - STEP,
    }
    const next = moves[event.key]
    if (next === undefined) return
    event.preventDefault()
    // Keys move at once: they repeat too fast to animate.
    glideRef.current?.stop()
    start.set(next)
    commit(next, duration.get())
  }

  const statuses = day
    ? people.map((person, i) => statusFor(person, day.shifts[i] ?? 0, slot.start, slot.duration))
    : []
  const available = statuses.filter((status) => status === 'working').length
  const everyone = day !== null && available === people.length
  const best = useMemo(
    () => (day ? bestStart(people, day.shifts, slot.duration) : null),
    [day, people, slot.duration],
  )
  const atBest = best === slot.start
  const end = slot.start + slot.duration
  const you = people[0]
  const instant = day ? new Date(day.midnight + slot.start * 60_000) : null

  /** A person's local range; a weekday leads it when their day is not yours. */
  const localRange = (person: TimezonePlannerPerson, i: number) => {
    const local = slot.start + (day?.shifts[i] ?? 0)
    const prefix =
      instant && Math.floor(local / DAY) !== 0
        ? `${new Intl.DateTimeFormat(locale, { weekday: 'short', timeZone: person.timeZone }).format(instant)} `
        : ''
    return `${prefix}${clock(local)}–${clock(local + slot.duration)}`
  }

  return (
    <section
      aria-labelledby={headingId}
      className={cn(
        '@container w-full max-w-2xl rounded-card bg-surface p-4 text-ink shadow-card select-none @md:p-5',
        className,
      )}
    >
      <header className="flex items-center gap-3">
        <div className="min-w-0">
          <h3 id={headingId} className="text-heading leading-snug font-semibold text-ink">
            {label}
          </h3>
          <p className="text-xs leading-body text-ink-2">
            {day ? day.label : ' '} · {people.length} people
          </p>
        </div>
        <Button
          variant="secondary"
          size="sm"
          className="ml-auto"
          disabled={best === null || atBest}
          onClick={() => best !== null && glideTo(best)}
        >
          {atBest ? 'Best time' : 'Find best time'}
        </Button>
      </header>

      <div className="mt-4 grid grid-cols-1 items-center gap-4 @lg:grid-cols-[minmax(0,19rem)_minmax(0,1fr)] @lg:gap-6">
        <div className="relative mx-auto aspect-square w-full max-w-76">
          <svg
            ref={svgRef}
            aria-hidden="true"
            className={cn(
              'size-full touch-none overflow-visible',
              dragging ? 'cursor-grabbing' : 'cursor-grab',
            )}
            viewBox={`0 0 ${SIZE} ${SIZE}`}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
            onPointerLeave={() => {
              setHover(null)
              setFocus(null)
            }}
          >
            <defs>
              <clipPath id={clipId}>
                <motion.path d={wedge} />
              </clipPath>
            </defs>
            <HourMarks />
            {day && (
              <g className="opacity-100 transition-opacity duration-standard ease-standard motion-reduce:transition-none starting:opacity-0">
                {segments.map((ring, i) => (
                  <g
                    key={people[i]?.id ?? i}
                    className={cn(
                      'transition-opacity duration-fast ease-standard motion-reduce:transition-none',
                      focus !== null && focus !== i && 'opacity-35',
                    )}
                  >
                    <Ring
                      segments={ring}
                      index={i}
                      count={people.length}
                      shift={day.shifts[i] ?? 0}
                    />
                    <g clipPath={`url(#${clipId})`}>
                      <Ring
                        segments={ring}
                        index={i}
                        count={people.length}
                        shift={day.shifts[i] ?? 0}
                        lit
                      />
                    </g>
                  </g>
                ))}
              </g>
            )}
            {day && day.now !== null && <Hand minutes={day.now} now />}
            {hover !== null && !dragging && <Hand minutes={hover} />}
            <g className={cn(!day && 'opacity-0')}>
              <motion.path
                d={wedge}
                className={cn(
                  'fill-[color-mix(in_oklab,var(--ink)_4%,transparent)] transition-[stroke] duration-standard ease-standard motion-reduce:transition-none',
                  everyone ? 'stroke-green' : 'stroke-ink',
                )}
                strokeWidth={1.5}
                strokeLinejoin="round"
              />
              <Knob x={startX} y={startY} />
              <Knob x={endX} y={endY} />
            </g>
          </svg>

          {/* The readout in the hole of the dial is also the keyboard handle. */}
          <div
            role="slider"
            tabIndex={0}
            aria-labelledby={headingId}
            aria-valuemin={0}
            aria-valuemax={DAY - STEP}
            aria-valuenow={slot.start}
            aria-valuetext={`${clock(slot.start)} to ${clock(end)}, ${you?.city ?? 'your'} time, ${available} of ${people.length} in working hours`}
            aria-keyshortcuts="Minus Plus"
            className="pointer-events-none absolute inset-[34%] flex flex-col items-center justify-center rounded-full text-center"
            onKeyDown={onKeyDown}
          >
            <span className="text-xl leading-none font-semibold tracking-display text-ink">
              <RollingNumber value={slot.start} text={clock(slot.start)} />
            </span>
            <span className="mt-1 text-caption leading-none text-ink-2">
              to <RollingNumber value={end} text={clock(end)} />
            </span>
            <span aria-hidden="true" className="mt-2 flex gap-1">
              {people.map((person, i) => (
                <span
                  key={person.id}
                  className={cn(
                    'size-1.5 rounded-full transition-colors duration-standard ease-standard motion-reduce:transition-none',
                    statuses[i] === 'working' ? 'bg-green' : 'bg-line-strong',
                  )}
                />
              ))}
            </span>
          </div>
        </div>

        <ul className="m-0 flex list-none flex-col p-0">
          {people.map((person, i) => {
            const status = statuses[i]
            const range = day ? localRange(person, i) : ''
            return (
              <li
                key={person.id}
                className={cn(
                  'flex items-center gap-3 border-b border-line-soft py-2 transition-opacity duration-fast ease-standard last:border-b-0 motion-reduce:transition-none',
                  focus !== null && focus !== i && 'opacity-45',
                )}
                onPointerEnter={(event) => event.pointerType === 'mouse' && setFocus(i)}
                onPointerLeave={() => setFocus(null)}
              >
                <RingGlyph index={i} count={people.length} />
                <div className="flex min-w-0 flex-1 flex-col" aria-hidden="true">
                  <span className="flex min-w-0 items-baseline gap-1.5">
                    <span className="truncate text-label leading-body font-medium text-ink">
                      {person.city}
                    </span>
                    <span className="shrink-0 text-caption text-ink-2 tabular-nums">
                      {i === 0 ? 'You' : day ? shiftLabel(day.shifts[i] ?? 0) : ''}
                    </span>
                  </span>
                  <span className="truncate text-xs leading-body text-ink-2">{person.name}</span>
                </div>
                <div className="flex shrink-0 flex-col items-end" aria-hidden="true">
                  <span className="text-label-sm leading-body text-ink tabular-nums">
                    {range ? <RollingNumber value={slot.start} text={range} /> : ' '}
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-xs leading-body text-ink-2">
                    {status && (
                      <span
                        className={cn(
                          'size-1.5 rounded-full',
                          status === 'working' ? 'bg-green' : 'bg-line-strong',
                        )}
                      />
                    )}
                    {status ? STATUS_LABEL[status] : ' '}
                  </span>
                </div>
                <span className="sr-only">
                  {person.name}, {person.city}, {range}
                  {status ? `, ${STATUS_LABEL[status]}` : ''}
                </span>
              </li>
            )
          })}
        </ul>
      </div>

      <footer className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-line-soft pt-3 text-xs leading-body">
        <span className="text-ink-2">{you?.city ?? 'Your'} time</span>
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="xs"
            aria-label="Shorter"
            disabled={slot.duration <= MIN_DURATION}
            onClick={() => resize(-STEP)}
          >
            <Minus size={14} strokeWidth={2} aria-hidden="true" />
          </Button>
          <span className="min-w-16 text-center text-ink tabular-nums">
            {lengthLabel(slot.duration)}
          </span>
          <Button
            variant="ghost"
            size="xs"
            aria-label="Longer"
            disabled={slot.duration >= MAX_DURATION}
            onClick={() => resize(STEP)}
          >
            <Plus size={14} strokeWidth={2} aria-hidden="true" />
          </Button>
        </div>
        <span
          aria-live="polite"
          className={cn('ml-auto', everyone ? 'font-medium text-ink' : 'text-ink-2')}
        >
          <span className="font-medium text-ink tabular-nums">{day ? available : '–'}</span> of{' '}
          {people.length} in working hours
        </span>
      </footer>
    </section>
  )
}

/** Hour ticks round the rim, with a label every three hours in place of its tick. */
function HourMarks() {
  return (
    <g>
      {HOURS.map((hour) => {
        if (hour % 3 === 0) {
          const [x, y] = polar(LABEL_R, hour * 60)
          return (
            <text
              key={hour}
              className="fill-ink-3 text-micro font-medium tabular-nums"
              x={x}
              y={y}
              dominantBaseline="central"
              textAnchor="middle"
            >
              {pad(hour)}
            </text>
          )
        }
        const [x0, y0] = polar(R_OUT + 11, hour * 60)
        const [x1, y1] = polar(R_OUT + 15, hour * 60)
        return (
          <line
            key={hour}
            className="stroke-line-strong"
            strokeWidth={1}
            x1={x0}
            y1={y0}
            x2={x1}
            y2={y1}
          />
        )
      })}
    </g>
  )
}

/** One person's ring. Unlit, it marks where their clock passes midnight. */
function Ring({
  segments,
  index,
  count,
  shift,
  lit = false,
}: {
  segments: Segment[]
  index: number
  count: number
  shift: number
  lit?: boolean
}) {
  const { outer, inner } = ringBounds(index, count)
  const [x0, y0] = polar(inner, mod(-shift, DAY))
  const [x1, y1] = polar(outer, mod(-shift, DAY))
  return (
    <>
      {segments.map((segment) => (
        <path
          key={segment.from}
          className={lit ? KIND_LIT[segment.kind] : KIND_BASE[segment.kind]}
          d={slice(inner, outer, segment.from, segment.to)}
        />
      ))}
      {!lit && shift !== 0 && (
        <line className="stroke-ink-2" strokeWidth={1.25} x1={x0} y1={y0} x2={x1} y2={y1} />
      )}
    </>
  )
}

function Knob({ x, y }: { x: MotionValue<number>; y: MotionValue<number> }) {
  return (
    <motion.circle className="fill-surface stroke-ink" cx={x} cy={y} r={4.5} strokeWidth={1.5} />
  )
}

/** The current time, or where the pointer hovers. */
function Hand({ minutes, now = false }: { minutes: number; now?: boolean }) {
  const [x0, y0] = polar(WEDGE_IN - 2, minutes)
  const [x1, y1] = polar(now ? R_OUT + 14 : WEDGE_OUT, minutes)
  return (
    <g className="pointer-events-none">
      <line
        className={
          now ? 'stroke-accent' : 'stroke-[color-mix(in_oklab,var(--ink)_30%,transparent)]'
        }
        strokeLinecap="round"
        strokeWidth={now ? 1.5 : 1}
        x1={x0}
        y1={y0}
        x2={x1}
        y2={y1}
      />
      {now && <circle className="fill-accent" cx={x1} cy={y1} r={2.5} />}
    </g>
  )
}

/** Which ring is theirs: the same circles as the dial, theirs drawn in. */
function RingGlyph({ index, count }: { index: number; count: number }) {
  return (
    <svg aria-hidden="true" className="size-4 shrink-0" viewBox="0 0 16 16" fill="none">
      {Array.from({ length: count }, (_, i) => (
        <circle
          key={i}
          className={i === index ? 'stroke-ink' : 'stroke-line-strong'}
          cx={8}
          cy={8}
          r={7 - (i * 4.5) / Math.max(1, count - 1)}
          strokeWidth={i === index ? 1.5 : 1}
        />
      ))}
    </svg>
  )
}

export default TimezonePlanner
