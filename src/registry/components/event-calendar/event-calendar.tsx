'use client'

import { ChevronLeft, ChevronRight } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { ReactElement, ReactNode } from 'react'

import { motionTokens } from '@/lib/motion-tokens'
import { useToday } from '@/lib/use-today'
import { cn } from '@/lib/utils'
import { Button } from '@/registry/components/button/button'
import SegmentedControl from '@/registry/components/segmented-control/segmented-control'

export type EventCalendarTone = 'neutral' | 'accent' | 'green' | 'orange' | 'red'

/** Something that happens on a day. */
export interface EventCalendarItem {
  id: string
  /** The day as `YYYY-MM-DD`. Without one the item is counted under the grid instead. */
  date?: string
  title: string
  /** Colour of the dot and tint before the title. The title says what it is; the tone is a cue. */
  tone?: EventCalendarTone
  /** Start time as `HH:MM`, for the week and day views. Without one the item lasts all day. */
  start?: string
  /** End time as `HH:MM`. Without one a timed item lasts 30 minutes. */
  end?: string
}

export type EventCalendarView = 'month' | 'week' | 'day' | 'agenda'

/** Where an item was moved: its new day, and its new times when it has them. */
export interface EventCalendarChange {
  date: string
  start?: string
  end?: string
}

export interface EventCalendarProps<T extends EventCalendarItem = EventCalendarItem> {
  items: T[]
  /** Draws an item inside its day in place of the default tinted chip. */
  renderItem?: (item: T) => ReactNode
  /** Items a day shows before the rest fold behind “+N more”. */
  maxPerDay?: number
  /**
   * The month to open on, as `YYYY-MM`. By default today's month when it holds an item, else the
   * month with the most.
   */
  defaultMonth?: string
  /** Called with the month shown, as `YYYY-MM`, after the person changes it. */
  onMonthChange?: (month: string) => void
  /** The views offered; with more than one, a switch sits in the header. */
  views?: EventCalendarView[]
  /** The view shown, controlled. */
  view?: EventCalendarView
  /** The view on first render; the first of `views` by default. */
  defaultView?: EventCalendarView
  onViewChange?: (view: EventCalendarView) => void
  /** The hours the week and day views show, as `[first, last]` on a 24-hour clock. */
  hours?: [number, number]
  /**
   * Makes items movable: by dragging to another day or time, or by focusing one and pressing the
   * arrow keys. Items are controlled, so apply the change to `items` here.
   */
  onItemChange?: (item: T, change: EventCalendarChange) => void
  /** Names the calendar for assistive technology, such as “Launches and meetings”. */
  label?: string
  /** Locale for the month and weekday names. */
  locale?: string
  className?: string
}

const DAY = 24 * 60 * 60 * 1000
const pad = (value: number) => String(value).padStart(2, '0')
const parts = (month: string) => {
  const [year = 1970, index = 1] = month.split('-').map(Number)
  return { year, index }
}
const utcDay = (time: number) => {
  const date = new Date(time)
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`
}
const asUtc = (day: string) => {
  const [year = 1970, month = 1, date = 1] = day.split('-').map(Number)
  return new Date(Date.UTC(year, month - 1, date))
}
const tones: Record<EventCalendarTone, { dot: string; fill: string }> = {
  neutral: { dot: 'bg-ink-3', fill: 'bg-hover' },
  accent: { dot: 'bg-accent', fill: 'bg-accent-tint' },
  green: { dot: 'bg-green', fill: 'bg-green-tint' },
  orange: { dot: 'bg-orange', fill: 'bg-orange-tint' },
  red: { dot: 'bg-red', fill: 'bg-red-tint' },
}
/** 2024-01-01 is a Monday; the week runs Monday to Sunday. */
const MONDAY = Date.UTC(2024, 0, 1)

/** Whether a string is a real calendar day written `YYYY-MM-DD`. */
export function isDay(value: string | undefined): value is string {
  return !!value && /^\d{4}-\d{2}-\d{2}$/.test(value) && utcDay(asUtc(value).getTime()) === value
}

/** The `YYYY-MM` a day falls in. */
export function monthOf(day: string): string {
  return day.slice(0, 7)
}

/** The month `delta` months after `month`; a negative delta goes back. */
export function shiftMonth(month: string, delta: number): string {
  const { year, index } = parts(month)
  const date = new Date(Date.UTC(year, index - 1 + delta, 1))
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}`
}

/**
 * The weeks that show a month: rows of seven `YYYY-MM-DD` days from Monday to Sunday, from the week
 * holding the 1st to the week holding the last day, so a month takes four to six rows and the days
 * around it fill the corners.
 */
export function monthGrid(month: string): string[][] {
  const { year, index } = parts(month)
  const first = Date.UTC(year, index - 1, 1)
  const start = first - ((new Date(first).getUTCDay() + 6) % 7) * DAY
  const last = Date.UTC(year, index, 0)
  const weeks: string[][] = []
  for (let week = start; week <= last; week += 7 * DAY)
    weeks.push(Array.from({ length: 7 }, (_, day) => utcDay(week + day * DAY)))
  return weeks
}

/**
 * The month a calendar opens on: today's when a day in it holds an item; else the month holding the
 * most, the nearest to today when two hold as many and the earlier of two at the same distance;
 * else today's. Without today (on the server), the month with the most items, the earlier on a
 * tie.
 */
export function initialMonth(
  today: string | undefined,
  days: readonly string[],
): string | undefined {
  const counts = new Map<string, number>()
  for (const day of days) counts.set(monthOf(day), (counts.get(monthOf(day)) ?? 0) + 1)
  const current = today ? monthOf(today) : undefined
  if (current && counts.has(current)) return current
  const distance = (month: string) => {
    if (!current) return 0
    const a = parts(month),
      b = parts(current)
    return Math.abs(a.year * 12 + a.index - (b.year * 12 + b.index))
  }
  const best = [...counts.keys()]
    .toSorted()
    .toSorted((a, b) => (counts.get(b) ?? 0) - (counts.get(a) ?? 0) || distance(a) - distance(b))[0]
  return best ?? current
}

/** The seven `YYYY-MM-DD` days, Monday to Sunday, of the week holding `day`. */
export function weekOf(day: string): string[] {
  const time = asUtc(day).getTime()
  const monday = time - ((new Date(time).getUTCDay() + 6) % 7) * DAY
  return Array.from({ length: 7 }, (_, index) => utcDay(monday + index * DAY))
}

const monthOnly: EventCalendarView[] = ['month']
const workingHours: [number, number] = [8, 20]
const viewLabels: Record<EventCalendarView, string> = {
  month: 'Month',
  week: 'Week',
  day: 'Day',
  agenda: 'Agenda',
}

/**
 * Items on a month grid, each on its day: a real table with weekday headers, prev, next and today
 * controls, today marked, and a day that holds more than it can show folding the rest behind “+N
 * more”. It opens on today's month, or on the month with the most items when today's has none;
 * items without a date are counted under the grid rather than dropped. With `views`, week and day
 * views set items with a `start` time on an hour scale. To pick a date, use `Calendar` or
 * `DatePicker` instead.
 */
export function EventCalendar<T extends EventCalendarItem = EventCalendarItem>({
  items,
  renderItem,
  maxPerDay = 3,
  defaultMonth,
  onMonthChange,
  views = monthOnly,
  view: viewProp,
  defaultView,
  onViewChange,
  hours = workingHours,
  onItemChange,
  label = 'Calendar',
  locale = 'en-GB',
  className,
}: EventCalendarProps<T>) {
  const uid = useId()
  const reduced = useReducedMotion() ?? false
  const today = useToday()
  const todayKey = today
    ? `${today.getFullYear()}-${pad(today.getMonth() + 1)}-${pad(today.getDate())}`
    : undefined

  const { byDay, undated } = useMemo(() => {
    const map = new Map<string, T[]>()
    let none = 0
    for (const item of items) {
      if (!isDay(item.date)) {
        none += 1
        continue
      }
      map.set(item.date, [...(map.get(item.date) ?? []), item])
    }
    return { byDay: map, undated: none }
  }, [items])

  // Until the person moves, the month follows the items and today; on the server today is unknown, so it starts on the busiest month.
  const [chosen, setChosen] = useState<string | null>(defaultMonth ?? null)
  const [direction, setDirection] = useState(0)
  const [expanded, setExpanded] = useState<ReadonlySet<string>>(() => new Set())
  const [innerView, setInnerView] = useState<EventCalendarView>(defaultView ?? views[0] ?? 'month')
  const view = viewProp ?? innerView
  // The day the week and day views are built around; until the person moves, it follows the month.
  const [anchor, setAnchor] = useState<string | null>(null)
  // With no items, no default month and no today yet (on the server), no month is known: the grid keeps its shape from
  // a stand-in month but shows no month name or day numbers, so a wrong month never flashes before hydration.
  const known = chosen ?? initialMonth(todayKey, [...byDay.keys()])
  const month = known ?? utcDay(MONDAY).slice(0, 7)
  const weeks = monthGrid(month)
  const max = Math.max(1, Math.round(maxPerDay))
  const anchorDay =
    anchor ??
    (todayKey && monthOf(todayKey) === month
      ? todayKey
      : ([...byDay.keys()].toSorted().find((day) => monthOf(day) === month) ?? `${month}-01`))
  const shownDays = view === 'day' ? [anchorDay] : weekOf(anchorDay)
  // The agenda lists the month the month view shows, so both step by month.
  const monthly = view === 'month' || view === 'agenda'

  const monthName = known
    ? new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(
        asUtc(`${month}-01`),
      )
    : ''
  const title =
    monthly || !known
      ? monthName
      : view === 'day'
        ? new Intl.DateTimeFormat(locale, {
            weekday: 'long',
            day: 'numeric',
            month: 'long',
            year: 'numeric',
            timeZone: 'UTC',
          }).format(asUtc(anchorDay))
        : new Intl.DateTimeFormat(locale, {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
            timeZone: 'UTC',
          }).formatRange(asUtc(shownDays[0] ?? anchorDay), asUtc(shownDays.at(-1) ?? anchorDay))
  const weekdays = useMemo(() => {
    const short = new Intl.DateTimeFormat(locale, { weekday: 'short', timeZone: 'UTC' })
    const long = new Intl.DateTimeFormat(locale, { weekday: 'long', timeZone: 'UTC' })
    return Array.from({ length: 7 }, (_, day) => {
      const date = new Date(MONDAY + day * DAY)
      return { short: short.format(date), long: long.format(date) }
    })
  }, [locale])

  const go = (next: string) => {
    if (next === month) return
    setDirection(next > month ? 1 : -1)
    setChosen(next)
    setExpanded(new Set())
    onMonthChange?.(next)
  }
  // Week and day steps move the anchor and keep the month in step, so the month view opens where they left off.
  const goDay = (next: string) => {
    if (next === anchorDay) return
    setDirection(next > anchorDay ? 1 : -1)
    setAnchor(next)
    if (monthOf(next) !== month) {
      setChosen(monthOf(next))
      onMonthChange?.(monthOf(next))
    }
  }
  const step = (delta: number) => {
    if (monthly) go(shiftMonth(month, delta))
    else goDay(utcDay(asUtc(anchorDay).getTime() + delta * (view === 'week' ? 7 : 1) * DAY))
  }
  const onToday =
    !todayKey ||
    (monthly
      ? monthOf(todayKey) === month
      : view === 'day'
        ? todayKey === anchorDay
        : shownDays.includes(todayKey))
  const unit = monthly ? 'month' : view

  /* Moving items. A move reports the change, announces the new slot, keeps focus on the moved item
     and follows it when it leaves the shown range. */
  const [announcement, setAnnouncement] = useState('')
  const [refocus, setRefocus] = useState<string | null>(null)
  const [over, setOver] = useState<string | null>(null)
  const spoken = new Intl.DateTimeFormat(locale, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
  })
  const move = (item: T, change: EventCalendarChange) => {
    if (!onItemChange) return
    onItemChange(item, change)
    setRefocus(item.id)
    setAnnouncement(
      `${item.title}, ${spoken.format(asUtc(change.date))}${change.start ? `, ${change.start}–${change.end ?? ''}` : ''}`,
    )
    if (monthly ? monthOf(change.date) !== month : !shownDays.includes(change.date)) {
      if (monthly) go(monthOf(change.date))
      else goDay(change.date)
    }
  }
  const movable = (item: T, child: ReactNode, extra?: string): ReactElement =>
    onItemChange ? (
      <Movable
        item={item}
        refocus={refocus === item.id}
        onRefocused={() => setRefocus(null)}
        onOver={setOver}
        onMove={(change) => move(item, change)}
        className={extra}
      >
        {child}
      </Movable>
    ) : (
      <>{child}</>
    )

  return (
    <section
      className={cn('min-w-0 font-body tracking-body text-ink', className)}
      aria-labelledby={`${uid}-title`}
    >
      <div className="mb-3 flex min-h-control-sm items-center gap-1">
        <h2 id={`${uid}-title`} className="m-0 mr-auto text-base leading-body font-medium">
          <span className="sr-only">{label}, </span>
          {title || '\u00A0'}
        </h2>
        {views.length > 1 ? (
          <SegmentedControl
            label="View"
            className="mr-2"
            options={views.map((item) => ({ value: item, label: viewLabels[item] }))}
            value={view}
            onValueChange={(next) => {
              const chosenView = views.find((item) => item === next)
              if (!chosenView) return
              setDirection(0)
              if (viewProp === undefined) setInnerView(chosenView)
              onViewChange?.(chosenView)
            }}
          />
        ) : null}
        <Button
          variant="ghost"
          size="sm"
          disabled={onToday}
          onClick={() => {
            if (!todayKey) return
            if (monthly) go(monthOf(todayKey))
            else goDay(todayKey)
          }}
        >
          Today
        </Button>
        <Button variant="ghost" size="sm" aria-label={`Previous ${unit}`} onClick={() => step(-1)}>
          <ChevronLeft size={16} strokeWidth={1.75} aria-hidden="true" />
        </Button>
        <Button variant="ghost" size="sm" aria-label={`Next ${unit}`} onClick={() => step(1)}>
          <ChevronRight size={16} strokeWidth={1.75} aria-hidden="true" />
        </Button>
      </div>
      <span role="status" className="sr-only">
        {direction ? title : ''}
      </span>
      <span role="status" className="sr-only">
        {announcement}
      </span>
      {view === 'agenda' ? (
        <Agenda
          days={[...byDay.keys()].filter((day) => monthOf(day) === month).toSorted()}
          byDay={byDay}
          todayKey={todayKey}
          locale={locale}
          empty={monthName}
          renderItem={renderItem}
        />
      ) : view !== 'month' ? (
        <TimeGrid
          key={shownDays[0]}
          days={shownDays}
          byDay={byDay}
          hours={hours}
          todayKey={todayKey}
          locale={locale}
          direction={direction}
          renderItem={renderItem}
          movable={movable}
          over={over}
        />
      ) : (
        <div className="overflow-hidden rounded-card border border-line bg-surface shadow-card">
          <table className="w-full table-fixed border-separate border-spacing-0 text-left">
            <caption className="sr-only">
              {label}, {monthName}
            </caption>
            <thead>
              <tr>
                {weekdays.map((day) => (
                  <th
                    key={day.long}
                    scope="col"
                    abbr={day.long}
                    className="h-9 border-b border-line-soft px-2 text-xs font-medium text-ink-3"
                  >
                    {day.short}
                  </th>
                ))}
              </tr>
            </thead>
            {/* A new month slides in from the side it came from; the first render and reduced motion are at rest. */}
            <motion.tbody
              key={month}
              initial={direction && !reduced ? { opacity: 0, x: direction * 12 } : false}
              animate={{ opacity: 1, x: 0 }}
              transition={{
                duration: motionTokens.duration.standard,
                ease: [...motionTokens.ease.enter],
              }}
            >
              {weeks.map((week, row) => (
                <tr key={week[0]}>
                  {week.map((day) => {
                    const inMonth = !known || monthOf(day) === month
                    const isToday = day === todayKey
                    const entries = byDay.get(day) ?? []
                    const open = expanded.has(day)
                    const folds = entries.length > max
                    const shown = folds && !open ? entries.slice(0, max - 1) : entries
                    return (
                      <td
                        key={day}
                        aria-current={isToday ? 'date' : undefined}
                        data-drop-day={onItemChange ? day : undefined}
                        className={cn(
                          'h-[104px] border-r border-line-soft p-1.5 align-top last:border-r-0',
                          row < weeks.length - 1 && 'border-b',
                          !inMonth && 'bg-[color-mix(in_oklab,var(--inset)_60%,var(--surface))]',
                          over === day && 'bg-accent-tint',
                        )}
                      >
                        <span
                          className={cn(
                            'grid size-6 place-items-center rounded-full text-xs tabular-nums',
                            isToday
                              ? 'bg-accent font-medium text-on-accent'
                              : inMonth
                                ? 'text-ink-2'
                                : 'text-ink-3',
                          )}
                        >
                          {known && Number(day.slice(8))}
                          {isToday && <span className="sr-only">, today</span>}
                        </span>
                        {entries.length > 0 && (
                          <ul className="m-0 mt-1 grid list-none gap-0.5 p-0">
                            {shown.map((item) => (
                              <li key={item.id} className="min-w-0">
                                {movable(
                                  item,
                                  renderItem ? renderItem(item) : <DayItem item={item} />,
                                )}
                              </li>
                            ))}
                          </ul>
                        )}
                        {folds && (
                          <button
                            type="button"
                            aria-expanded={open}
                            onClick={() =>
                              setExpanded((current) => {
                                const next = new Set(current)
                                if (open) next.delete(day)
                                else next.add(day)
                                return next
                              })
                            }
                            className="mt-0.5 h-5 rounded-chip px-1 text-xs font-medium text-ink-3 transition-[color,background-color] duration-fast ease-standard hover:bg-hover hover:text-ink motion-reduce:transition-none"
                          >
                            {open ? 'Show less' : `+${entries.length - shown.length} more`}
                          </button>
                        )}
                      </td>
                    )
                  })}
                </tr>
              ))}
            </motion.tbody>
          </table>
        </div>
      )}
      {undated > 0 && <p className="m-0 mt-2 text-xs text-ink-3">{undated} without a date</p>}
    </section>
  )
}

const HOUR_HEIGHT = 48
const minutesOf = (time: string | undefined): number | null => {
  if (!time || !/^\d{2}:\d{2}$/.test(time)) return null
  const [hour = 0, minute = 0] = time.split(':').map(Number)
  return hour * 60 + minute
}
const clock = (minutes: number) => `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`

interface Placed<T> {
  item: T
  start: number
  end: number
  lane: number
  lanes: number
}

/**
 * Places a day's timed items side by side where they overlap: items are taken in start order, each
 * goes into the first lane free by its start, and every item in a run of overlapping items shares
 * that run's lane count, so they split the column evenly.
 */
export function layoutDay<T extends EventCalendarItem>(items: T[]): Array<Placed<T>> {
  const timed = items
    .flatMap((item) => {
      const start = minutesOf(item.start)
      if (start === null) return []
      const end = Math.max(start + 15, minutesOf(item.end) ?? start + 30)
      return [{ item, start, end }]
    })
    .toSorted((a, b) => a.start - b.start || b.end - a.end)
  const placed: Array<Placed<T>> = []
  let run: Array<Placed<T>> = []
  let runEnd = -1
  const laneEnds: number[] = []
  const close = () => {
    const lanes = Math.max(1, ...run.map((entry) => entry.lane + 1))
    for (const entry of run) placed.push({ ...entry, lanes })
    run = []
    laneEnds.length = 0
  }
  for (const entry of timed) {
    if (run.length && entry.start >= runEnd) close()
    let lane = laneEnds.findIndex((end) => end <= entry.start)
    if (lane === -1) lane = laneEnds.push(entry.end) - 1
    else laneEnds[lane] = entry.end
    run.push({ ...entry, lane, lanes: 1 })
    runEnd = run.length === 1 ? entry.end : Math.max(runEnd, entry.end)
  }
  close()
  return placed
}

/** Minutes since local midnight, read after hydration and once a minute after that. */
function useNowMinutes() {
  const [now, setNow] = useState<number | null>(null)
  useEffect(() => {
    const read = () => {
      const date = new Date()
      setNow(date.getHours() * 60 + date.getMinutes())
    }
    read()
    const timer = window.setInterval(read, 60_000)
    return () => window.clearInterval(timer)
  }, [])
  return now
}

interface TimeGridProps<T extends EventCalendarItem> {
  days: string[]
  byDay: Map<string, T[]>
  hours: [number, number]
  todayKey: string | undefined
  locale: string
  direction: number
  renderItem?: (item: T) => ReactNode
  /** Wraps an item so it can be dragged and moved with the keys, when the calendar allows it. */
  movable: (item: T, child: ReactNode, className?: string) => ReactElement
  /** The day under a dragged item, tinted as the drop target. */
  over: string | null
}

/**
 * The week and day views: a column per day on an hour scale, all-day items in a row above, timed
 * items placed by their start and end and split side by side where they overlap, and a line at the
 * current time on today.
 */
function TimeGrid<T extends EventCalendarItem>({
  days,
  byDay,
  hours,
  todayKey,
  locale,
  direction,
  renderItem,
  movable,
  over,
}: TimeGridProps<T>) {
  const reduced = useReducedMotion() ?? false
  const now = useNowMinutes()
  const first = Math.max(0, Math.min(23, Math.floor(hours[0])))
  const last = Math.max(first + 1, Math.min(24, Math.ceil(hours[1])))
  const rows = Array.from({ length: last - first }, (_, index) => first + index)
  const top = (minutes: number) =>
    ((Math.min(Math.max(minutes, first * 60), last * 60) - first * 60) / 60) * HOUR_HEIGHT
  const allDay = days.map((day) =>
    (byDay.get(day) ?? []).filter((item) => minutesOf(item.start) === null),
  )
  const anyAllDay = allDay.some((list) => list.length > 0)
  const columns = { gridTemplateColumns: `3.5rem repeat(${days.length}, minmax(0, 1fr))` }
  const weekday = new Intl.DateTimeFormat(locale, { weekday: 'short', timeZone: 'UTC' })
  const long = new Intl.DateTimeFormat(locale, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
  })

  return (
    <div className="overflow-hidden rounded-card border border-line bg-surface shadow-card">
      <div className="max-h-[520px] overflow-y-auto overscroll-contain">
        <div className="sticky top-0 z-2 grid bg-surface" style={columns}>
          <span className="border-b border-line-soft" aria-hidden="true" />
          {days.map((day) => {
            const isToday = day === todayKey
            return (
              <div
                key={day}
                aria-hidden="true"
                className="flex h-11 items-center gap-1.5 border-b border-l border-line-soft px-2 text-xs font-medium text-ink-2"
              >
                {weekday.format(asUtc(day))}
                <span
                  className={cn(
                    'grid size-6 place-items-center rounded-full tabular-nums',
                    isToday ? 'bg-accent text-on-accent' : 'text-ink',
                  )}
                >
                  {Number(day.slice(8))}
                </span>
              </div>
            )
          })}
          {anyAllDay ? (
            <>
              <span className="border-b border-line-soft px-2 pt-1.5 text-right text-caption text-ink-2">
                All day
              </span>
              {allDay.map((list, index) => (
                <ul
                  key={days[index]}
                  data-drop-day={days[index]}
                  data-all-day=""
                  className={cn(
                    'm-0 grid list-none content-start gap-0.5 border-b border-l border-line-soft p-1',
                    over === days[index] && 'bg-accent-tint',
                  )}
                >
                  {list.map((item) => (
                    <li key={item.id} className="min-w-0">
                      {movable(item, renderItem ? renderItem(item) : <DayItem item={item} />)}
                    </li>
                  ))}
                </ul>
              ))}
            </>
          ) : null}
        </div>
        <motion.div
          className="relative grid"
          style={{ ...columns, height: rows.length * HOUR_HEIGHT }}
          initial={direction && !reduced ? { opacity: 0, x: direction * 12 } : false}
          animate={{ opacity: 1, x: 0 }}
          transition={{
            duration: motionTokens.duration.standard,
            ease: [...motionTokens.ease.enter],
          }}
        >
          <div className="relative" aria-hidden="true">
            {rows.map((hour, index) => (
              <span
                key={hour}
                className="absolute right-2 -translate-y-1/2 text-caption text-ink-2 tabular-nums"
                style={{ top: index * HOUR_HEIGHT }}
              >
                {index === 0 ? null : `${pad(hour)}:00`}
              </span>
            ))}
          </div>
          {days.map((day) => {
            const placed = layoutDay(byDay.get(day) ?? [])
            const isToday = day === todayKey
            return (
              <section
                key={day}
                aria-label={long.format(asUtc(day))}
                data-drop-column={day}
                data-first-hour={first}
                className={cn(
                  'relative border-l border-line-soft',
                  over === day && 'bg-[color-mix(in_oklab,var(--accent)_5%,transparent)]',
                )}
                style={{
                  backgroundImage: `repeating-linear-gradient(to bottom, transparent 0, transparent ${HOUR_HEIGHT - 1}px, var(--line-soft) ${HOUR_HEIGHT - 1}px, var(--line-soft) ${HOUR_HEIGHT}px)`,
                }}
              >
                <ol className="m-0 list-none p-0">
                  {placed.map(({ item, start, end, lane, lanes }) => {
                    const y = top(start)
                    const height = Math.max(20, top(end) - y - 2)
                    return (
                      <li
                        key={item.id}
                        className="absolute px-0.5"
                        style={{
                          top: y + 1,
                          height,
                          left: `${(lane / lanes) * 100}%`,
                          width: `${100 / lanes}%`,
                        }}
                      >
                        {movable(
                          item,
                          renderItem ? (
                            renderItem(item)
                          ) : (
                            <TimedItem item={item} start={start} end={end} compact={height < 40} />
                          ),
                          'size-full',
                        )}
                      </li>
                    )
                  })}
                </ol>
                {isToday && now !== null && now >= first * 60 && now <= last * 60 ? (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 z-1 h-0.5 bg-accent before:absolute before:top-[-3px] before:-left-1 before:size-2 before:rounded-full before:bg-accent"
                    style={{ top: top(now) - 1 }}
                  />
                ) : null}
              </section>
            )
          })}
        </motion.div>
      </div>
    </div>
  )
}

const SNAP = 15
const DRAG_THRESHOLD = 4
const shiftDay = (day: string, delta: number) => utcDay(asUtc(day).getTime() + delta * DAY)

/**
 * Where a drop lands: the drop target under the pointer, read with the dragged item set aside. A
 * month day keeps the item's times, the all-day row clears them, and an hour column gives a start
 * snapped to 15 minutes that keeps the item's length.
 */
function dropAt(
  item: EventCalendarItem,
  x: number,
  y: number,
  grabY: number,
): EventCalendarChange | null {
  const start = minutesOf(item.start)
  const length = start === null ? 30 : Math.max(SNAP, (minutesOf(item.end) ?? start + 30) - start)
  for (const element of document.elementsFromPoint(x, y)) {
    const day = element.closest<HTMLElement>('[data-drop-day]')
    if (day?.dataset.dropDay) {
      if (day.dataset.allDay !== undefined) return { date: day.dataset.dropDay }
      return { date: day.dataset.dropDay, start: item.start, end: item.end }
    }
    const column = element.closest<HTMLElement>('[data-drop-column]')
    if (column?.dataset.dropColumn) {
      const first = Number(column.dataset.firstHour ?? 0)
      const top = y - grabY - column.getBoundingClientRect().top
      const minutes = Math.round(((top / HOUR_HEIGHT) * 60 + first * 60) / SNAP) * SNAP
      const next = Math.min(Math.max(0, minutes), 24 * 60 - length)
      return { date: column.dataset.dropColumn, start: clock(next), end: clock(next + length) }
    }
  }
  return null
}

/** What the arrow keys do to an item: a day either way, a week or 15 minutes up and down. */
function keyMove(item: EventCalendarItem, key: string): EventCalendarChange | null {
  if (!isDay(item.date)) return null
  const start = minutesOf(item.start)
  if (key === 'ArrowLeft' || key === 'ArrowRight') {
    const date = shiftDay(item.date, key === 'ArrowRight' ? 1 : -1)
    return start === null ? { date } : { date, start: item.start, end: item.end }
  }
  if (key !== 'ArrowUp' && key !== 'ArrowDown') return null
  if (start === null) return { date: shiftDay(item.date, key === 'ArrowDown' ? 7 : -7) }
  const end = minutesOf(item.end) ?? start + 30
  const shift = key === 'ArrowDown' ? SNAP : -SNAP
  if (start + shift < 0 || end + shift > 24 * 60) return null
  return { date: item.date, start: clock(start + shift), end: clock(end + shift) }
}

/**
 * An item that moves: a button that follows the pointer while dragged and lands where it is
 * dropped, and that takes the arrow keys while focused.
 */
function Movable({
  item,
  refocus,
  onRefocused,
  onOver,
  onMove,
  className,
  children,
}: {
  item: EventCalendarItem
  refocus: boolean
  onRefocused: () => void
  onOver: (day: string | null) => void
  onMove: (change: EventCalendarChange) => void
  className?: string
  children: ReactNode
}) {
  const ref = useRef<HTMLButtonElement>(null)
  const drag = useRef<{ x: number; y: number; grabY: number; moved: boolean } | null>(null)
  const [offset, setOffset] = useState<{ x: number; y: number } | null>(null)

  // A moved item mounts again in its new cell; focus follows it there.
  useLayoutEffect(() => {
    if (!refocus) return
    ref.current?.focus()
    onRefocused()
  }, [refocus, onRefocused])

  const end = () => {
    drag.current = null
    setOffset(null)
    onOver(null)
  }

  return (
    <button
      ref={ref}
      type="button"
      aria-roledescription="movable item"
      aria-keyshortcuts="ArrowLeft ArrowRight ArrowUp ArrowDown"
      className={cn(
        'relative block w-full min-w-0 cursor-grab touch-none rounded-chip border-0 bg-transparent p-0 text-left',
        offset && 'pointer-events-none z-10 cursor-grabbing opacity-90 shadow-floating',
        className,
      )}
      style={offset ? { transform: `translate(${offset.x}px, ${offset.y}px)` } : undefined}
      onKeyDown={(event) => {
        const change = keyMove(item, event.key)
        if (!change) return
        event.preventDefault()
        onMove(change)
      }}
      onPointerDown={(event) => {
        if (event.button !== 0) return
        event.currentTarget.setPointerCapture(event.pointerId)
        drag.current = {
          x: event.clientX,
          y: event.clientY,
          grabY: event.clientY - event.currentTarget.getBoundingClientRect().top,
          moved: false,
        }
      }}
      onPointerMove={(event) => {
        const start = drag.current
        if (!start) return
        const x = event.clientX - start.x
        const y = event.clientY - start.y
        if (!start.moved && Math.hypot(x, y) < DRAG_THRESHOLD) return
        start.moved = true
        setOffset({ x, y })
        onOver(dropAt(item, event.clientX, event.clientY, start.grabY)?.date ?? null)
      }}
      onPointerUp={(event) => {
        const start = drag.current
        if (start?.moved) {
          const change = dropAt(item, event.clientX, event.clientY, start.grabY)
          if (
            change &&
            (change.date !== item.date || change.start !== item.start || change.end !== item.end)
          )
            onMove(change)
        }
        end()
      }}
      onPointerCancel={end}
    >
      {children}
    </button>
  )
}

/**
 * The agenda: the month's days that hold items, in order, each with its items listed by time and
 * all-day items first.
 */
function Agenda<T extends EventCalendarItem>({
  days,
  byDay,
  todayKey,
  locale,
  empty,
  renderItem,
}: {
  days: string[]
  byDay: Map<string, T[]>
  todayKey: string | undefined
  locale: string
  /** The month's name, for the line shown when it holds nothing. */
  empty: string
  renderItem?: (item: T) => ReactNode
}) {
  const weekday = new Intl.DateTimeFormat(locale, { weekday: 'short', timeZone: 'UTC' })
  const monthShort = new Intl.DateTimeFormat(locale, { month: 'short', timeZone: 'UTC' })
  return (
    <div className="overflow-hidden rounded-card border border-line bg-surface shadow-card">
      {days.length === 0 ? (
        <p className="m-0 px-4 py-6 text-sm text-ink-2">Nothing in {empty || 'this month'}.</p>
      ) : (
        <ol className="m-0 list-none p-0">
          {days.map((day) => {
            const isToday = day === todayKey
            const entries = (byDay.get(day) ?? []).toSorted(
              (a, b) => (minutesOf(a.start) ?? -1) - (minutesOf(b.start) ?? -1),
            )
            return (
              <li
                key={day}
                aria-current={isToday ? 'date' : undefined}
                className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-4 border-b border-line-soft px-4 py-3 last:border-b-0 max-sm:grid-cols-1 max-sm:gap-2"
              >
                <h3 className="m-0 flex h-6 items-center gap-1.5 text-sm font-medium text-ink-2">
                  {weekday.format(asUtc(day))}
                  <span
                    className={cn(
                      'grid size-6 place-items-center rounded-full tabular-nums',
                      isToday ? 'bg-accent text-on-accent' : 'text-ink',
                    )}
                  >
                    {Number(day.slice(8))}
                  </span>
                  {monthShort.format(asUtc(day))}
                  {isToday ? <span className="sr-only">, today</span> : null}
                </h3>
                <ul className="m-0 grid list-none gap-1.5 p-0">
                  {entries.map((item) => {
                    const start = minutesOf(item.start)
                    return (
                      <li
                        key={item.id}
                        className="grid min-h-6 grid-cols-[6.5rem_minmax(0,1fr)] items-center gap-3"
                      >
                        <span className="text-xs text-ink-2 tabular-nums">
                          {start === null
                            ? 'All day'
                            : `${clock(start)}–${clock(minutesOf(item.end) ?? start + 30)}`}
                        </span>
                        {/* A flex row sizes the chip to its title instead of the whole line. */}
                        <span className="flex min-w-0">
                          {renderItem ? renderItem(item) : <DayItem item={item} />}
                        </span>
                      </li>
                    )
                  })}
                </ul>
              </li>
            )
          })}
        </ol>
      )}
    </div>
  )
}

function TimedItem({
  item,
  start,
  end,
  compact,
}: {
  item: EventCalendarItem
  start: number
  end: number
  compact: boolean
}) {
  const tone = tones[item.tone ?? 'neutral']
  const time = `${clock(start)}–${clock(end)}`
  return (
    <span
      title={`${item.title}, ${time}`}
      className={cn(
        'flex size-full min-w-0 gap-1.5 overflow-hidden rounded-chip px-1.5 text-xs leading-tight text-ink',
        compact ? 'items-center' : 'flex-col justify-start py-1',
        tone.fill,
      )}
    >
      <span className="flex min-w-0 items-center gap-1.5">
        <span aria-hidden="true" className={cn('size-1.5 flex-none rounded-full', tone.dot)} />
        <span className="truncate font-medium">{item.title}</span>
      </span>
      {/* A short item keeps one line, so it shows only its start; the full span is in the title. */}
      <span className={cn('truncate text-ink-2 tabular-nums', compact ? 'flex-none' : 'pl-3')}>
        {compact ? clock(start) : time}
      </span>
    </span>
  )
}

function DayItem({ item }: { item: EventCalendarItem }) {
  const tone = tones[item.tone ?? 'neutral']
  return (
    <span
      title={item.title}
      className={cn(
        'flex h-5 min-w-0 items-center gap-1.5 rounded-chip px-1.5 text-xs leading-none text-ink',
        tone.fill,
      )}
    >
      <span aria-hidden="true" className={cn('size-1.5 flex-none rounded-full', tone.dot)} />
      <span className="truncate">{item.title}</span>
    </span>
  )
}

export default EventCalendar
