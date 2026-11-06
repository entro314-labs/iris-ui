'use client'

import { ChevronLeft, ChevronRight } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import { useId, useMemo, useState } from 'react'
import type { ReactNode } from 'react'

import { motionTokens } from '@/lib/motion-tokens'
import { useToday } from '@/lib/use-today'
import { cn } from '@/lib/utils'
import { Button } from '@/registry/components/button/button'

export type EventCalendarTone = 'neutral' | 'accent' | 'green' | 'orange' | 'red'

/** Something that happens on a day. */
export interface EventCalendarItem {
  id: string
  /** The day as `YYYY-MM-DD`. Without one the item is counted under the grid instead. */
  date?: string
  title: string
  /** Colour of the dot and tint before the title. The title says what it is; the tone is a cue. */
  tone?: EventCalendarTone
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

/**
 * Items on a month grid, each on its day: a real table with weekday headers, prev, next and today
 * controls, today marked, and a day that holds more than it can show folding the rest behind “+N
 * more”. It opens on today's month, or on the month with the most items when today's has none;
 * items without a date are counted under the grid rather than dropped. To pick a date, use
 * `Calendar` or `DatePicker` instead.
 */
export function EventCalendar<T extends EventCalendarItem = EventCalendarItem>({
  items,
  renderItem,
  maxPerDay = 3,
  defaultMonth,
  onMonthChange,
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
  // With no items, no default month and no today yet (on the server), no month is known: the grid keeps its shape from
  // a stand-in month but shows no month name or day numbers, so a wrong month never flashes before hydration.
  const known = chosen ?? initialMonth(todayKey, [...byDay.keys()])
  const month = known ?? utcDay(MONDAY).slice(0, 7)
  const weeks = monthGrid(month)
  const max = Math.max(1, Math.round(maxPerDay))

  const monthName = known
    ? new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(
        asUtc(`${month}-01`),
      )
    : ''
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
  const onTodaysMonth = !todayKey || monthOf(todayKey) === month

  return (
    <section
      className={cn('min-w-0 font-body tracking-body text-ink', className)}
      aria-labelledby={`${uid}-title`}
    >
      <div className="mb-3 flex min-h-control-sm items-center gap-1">
        <h2 id={`${uid}-title`} className="m-0 mr-auto text-base leading-body font-medium">
          <span className="sr-only">{label}, </span>
          {monthName || '\u00A0'}
        </h2>
        <Button
          variant="ghost"
          size="sm"
          disabled={onTodaysMonth}
          onClick={() => todayKey && go(monthOf(todayKey))}
        >
          Today
        </Button>
        <Button
          variant="ghost"
          size="sm"
          aria-label="Previous month"
          onClick={() => go(shiftMonth(month, -1))}
        >
          <ChevronLeft size={16} strokeWidth={1.75} aria-hidden="true" />
        </Button>
        <Button
          variant="ghost"
          size="sm"
          aria-label="Next month"
          onClick={() => go(shiftMonth(month, 1))}
        >
          <ChevronRight size={16} strokeWidth={1.75} aria-hidden="true" />
        </Button>
      </div>
      <span role="status" className="sr-only">
        {direction ? monthName : ''}
      </span>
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
                      className={cn(
                        'h-[104px] border-r border-line-soft p-1.5 align-top last:border-r-0',
                        row < weeks.length - 1 && 'border-b',
                        !inMonth && 'bg-[color-mix(in_oklab,var(--inset)_60%,var(--surface))]',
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
                              {renderItem ? renderItem(item) : <DayItem item={item} />}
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
      {undated > 0 && <p className="m-0 mt-2 text-xs text-ink-3">{undated} without a date</p>}
    </section>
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
