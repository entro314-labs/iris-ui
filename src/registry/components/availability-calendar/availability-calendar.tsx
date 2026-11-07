'use client'

import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useId, useMemo, useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'

import { useToday } from '@/lib/use-today'
import { cn } from '@/lib/utils'
import { Button } from '@/registry/components/button/button'
import { monthGrid, monthOf, shiftMonth } from '@/registry/components/event-calendar/event-calendar'

export type NightStatus = 'available' | 'booked' | 'pending'

export interface AvailabilityNight {
  status: NightStatus
  /** The price of this night, overriding `price`. */
  price?: number
}

/** A stay: the first night and the morning of leaving, both `YYYY-MM-DD`. */
export interface StayRange {
  checkIn: string
  checkOut: string
}

export interface AvailabilityCalendarProps {
  /** Nights by `YYYY-MM-DD`. A night not listed is available at `price`. */
  nights?: Record<string, AvailabilityNight>
  /** The price of a night not listed in `nights`. */
  price?: number
  currency?: string
  value?: StayRange | null
  defaultValue?: StayRange | null
  onChange?: (range: StayRange | null) => void
  /** The shortest stay, in nights. */
  minNights?: number
  /** Months shown side by side. */
  months?: 1 | 2
  /** The first month shown, as `YYYY-MM`. Defaults to the month of the stay, else this month. */
  defaultMonth?: string
  /** Names the calendar for screen readers, such as "Temporary housing". */
  label?: string
  locale?: string
  className?: string
}

const DAY = 864e5
const pad = (value: number) => String(value).padStart(2, '0')
const toKey = (time: number) => {
  const date = new Date(time)
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`
}
const toTime = (key: string) => {
  const [year = 1970, month = 1, day = 1] = key.split('-').map(Number)
  return Date.UTC(year, month - 1, day)
}
const addDays = (key: string, days: number) => toKey(toTime(key) + days * DAY)
const nightsBetween = (from: string, to: string) => Math.round((toTime(to) - toTime(from)) / DAY)
const emptyNights: Record<string, AvailabilityNight> = {}

/** Booked nights are hatched with the system stripe, so the state reads without colour. */
const hatch = {
  backgroundImage:
    'repeating-linear-gradient(-45deg, transparent 0, transparent 5px, var(--stripe) 5px, var(--stripe) 6px)',
}

/**
 * A month grid of nights that are available, booked or pending, each with its price, for choosing a
 * stay: the first click sets check-in, the second check-out, and a stay can never run across a
 * night that is taken. The total for the stay sits underneath.
 */
export function AvailabilityCalendar({
  nights = emptyNights,
  price,
  currency = 'EUR',
  value: valueProp,
  defaultValue = null,
  onChange,
  minNights = 1,
  months = 2,
  defaultMonth,
  label = 'Availability',
  locale = 'en-GB',
  className,
}: AvailabilityCalendarProps) {
  const uid = useId()
  const today = useToday()
  const todayKey = today
    ? `${today.getFullYear()}-${pad(today.getMonth() + 1)}-${pad(today.getDate())}`
    : undefined
  const [inner, setInner] = useState<StayRange | null>(defaultValue)
  const value = valueProp === undefined ? inner : valueProp
  // A check-in waiting for its check-out.
  const [pendingIn, setPendingIn] = useState<string | null>(null)
  const [hover, setHover] = useState<string | null>(null)
  const [first, setFirst] = useState<string | null>(defaultMonth ?? null)
  const firstMonth =
    first ??
    monthOf(
      // Before hydration today is unknown; the first listed night stands in so the server never guesses a date.
      value?.checkIn ?? todayKey ?? Object.keys(nights).toSorted()[0] ?? '2024-01-01',
    )
  const shown = Array.from({ length: months }, (_, index) => shiftMonth(firstMonth, index))
  const [focusKey, setFocusKey] = useState<string | null>(null)
  const grid = useRef<HTMLDivElement>(null)

  const money = useMemo(
    () => new Intl.NumberFormat(locale, { style: 'currency', currency, maximumFractionDigits: 0 }),
    [locale, currency],
  )
  const monthName = new Intl.DateTimeFormat(locale, {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  })
  const weekday = new Intl.DateTimeFormat(locale, { weekday: 'narrow', timeZone: 'UTC' })
  const spoken = new Intl.DateTimeFormat(locale, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
  })
  const short = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', timeZone: 'UTC' })

  const night = (key: string): AvailabilityNight => nights[key] ?? { status: 'available', price }
  const past = (key: string) => todayKey !== undefined && key < todayKey
  const free = (key: string) => !past(key) && night(key).status === 'available'
  /** A stay is open when every night from check-in to the night before check-out is free. */
  const open = (from: string, to: string) => {
    for (let key = from; key < to; key = addDays(key, 1)) if (!free(key)) return false
    return true
  }

  const commit = (range: StayRange | null) => {
    if (valueProp === undefined) setInner(range)
    onChange?.(range)
  }

  const choose = (key: string) => {
    if (pendingIn && key > pendingIn) {
      if (nightsBetween(pendingIn, key) >= minNights && open(pendingIn, key)) {
        commit({ checkIn: pendingIn, checkOut: key })
        setPendingIn(null)
        setHover(null)
        return
      }
    }
    // Otherwise the click starts a new stay, when that night is free.
    if (free(key)) {
      setPendingIn(key)
      if (value) commit(null)
    }
  }

  // The range drawn: a stay being chosen follows the pointer when it can end there.
  const previewEnd =
    pendingIn && hover && hover > pendingIn && open(pendingIn, hover) ? hover : null
  const range = pendingIn
    ? { checkIn: pendingIn, checkOut: previewEnd ?? addDays(pendingIn, 1) }
    : value
  const stayNights = value ? nightsBetween(value.checkIn, value.checkOut) : 0
  let total = 0
  if (value)
    for (let key = value.checkIn; key < value.checkOut; key = addDays(key, 1))
      total += night(key).price ?? 0

  const activeKey = focusKey ?? pendingIn ?? value?.checkIn ?? todayKey ?? `${firstMonth}-01`
  const moveFocus = (key: string) => {
    setFocusKey(key)
    const month = monthOf(key)
    if (!shown.includes(month))
      setFirst(month < firstMonth ? month : shiftMonth(month, -(months - 1)))
    requestAnimationFrame(() =>
      grid.current?.querySelector<HTMLElement>(`[data-day="${key}"]`)?.focus(),
    )
  }
  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>, key: string) => {
    const steps: Record<string, number> = {
      ArrowLeft: -1,
      ArrowRight: 1,
      ArrowUp: -7,
      ArrowDown: 7,
    }
    const step = steps[event.key]
    if (step === undefined) {
      if (event.key === 'Escape' && pendingIn) {
        event.preventDefault()
        setPendingIn(null)
      }
      return
    }
    event.preventDefault()
    moveFocus(addDays(key, step))
  }

  return (
    <section
      aria-labelledby={`${uid}-label`}
      className={cn('grid min-w-0 gap-3 font-body text-ink', className)}
    >
      <h2 id={`${uid}-label`} className="sr-only">
        {label}
      </h2>
      <div ref={grid} className="flex flex-wrap gap-6">
        {shown.map((month, index) => (
          <div key={month} className="grid min-w-[17rem] flex-1 content-start gap-2">
            <div className="flex h-8 items-center justify-between">
              {index === 0 ? (
                <Button
                  variant="ghost"
                  size="sm"
                  aria-label="Previous month"
                  onClick={() => setFirst(shiftMonth(firstMonth, -1))}
                >
                  <ChevronLeft size={16} strokeWidth={1.75} aria-hidden="true" />
                </Button>
              ) : (
                <span className="w-8" />
              )}
              <h3 className="m-0 text-sm font-medium" aria-live="polite">
                {monthName.format(new Date(toTime(`${month}-01`)))}
              </h3>
              {index === shown.length - 1 ? (
                <Button
                  variant="ghost"
                  size="sm"
                  aria-label="Next month"
                  onClick={() => setFirst(shiftMonth(firstMonth, 1))}
                >
                  <ChevronRight size={16} strokeWidth={1.75} aria-hidden="true" />
                </Button>
              ) : (
                <span className="w-8" />
              )}
            </div>
            <table className="w-full table-fixed border-separate border-spacing-y-0.5 text-center">
              <thead>
                <tr>
                  {(monthGrid(month)[0] ?? []).map((day) => (
                    <th key={day} scope="col" className="h-7 text-xs font-medium text-ink-2">
                      {weekday.format(new Date(toTime(day)))}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {monthGrid(month).map((week) => (
                  <tr key={week[0]}>
                    {week.map((key) => {
                      if (monthOf(key) !== month) return <td key={key} aria-hidden="true" />
                      const info = night(key)
                      const isPast = past(key)
                      const booked = info.status !== 'available'
                      const start = range?.checkIn === key
                      const spans = !pendingIn || previewEnd !== null
                      const end = spans && range?.checkOut === key
                      const inside = !!range && key > range.checkIn && key < range.checkOut
                      const edge = start || end
                      const amount = info.price ?? price
                      return (
                        <td key={key} className="p-0">
                          <button
                            type="button"
                            data-day={key}
                            tabIndex={key === activeKey ? 0 : -1}
                            disabled={isPast}
                            aria-pressed={edge || inside}
                            aria-label={`${spoken.format(new Date(toTime(key)))}, ${
                              isPast
                                ? 'past'
                                : booked
                                  ? info.status
                                  : amount !== undefined
                                    ? `${money.format(amount)}, available`
                                    : 'available'
                            }${start ? ', check-in' : end ? ', check-out' : ''}`}
                            onClick={() => choose(key)}
                            onPointerEnter={() => setHover(key)}
                            onFocus={() => {
                              setFocusKey(key)
                              setHover(key)
                            }}
                            onKeyDown={(event) => onKeyDown(event, key)}
                            className={cn(
                              'relative grid h-12 w-full cursor-pointer content-center gap-0.5 rounded-control border-0 bg-transparent p-0 text-sm tabular-nums transition-[background-color,color] duration-fast ease-standard [--focus-outline-offset:-2px] motion-reduce:transition-none',
                              isPast && 'cursor-default text-ink-3',
                              !isPast && !edge && !inside && 'hover:bg-hover',
                              inside && 'rounded-none bg-accent-tint',
                              edge && 'bg-accent text-on-accent',
                              start && spans && 'rounded-r-none',
                              end && 'rounded-l-none',
                              !isPast && booked && !edge && 'text-ink-2',
                            )}
                            style={!isPast && booked && !edge && !inside ? hatch : undefined}
                          >
                            <span className={cn(booked && !isPast && !edge && 'line-through')}>
                              {Number(key.slice(8))}
                            </span>
                            <span
                              className={cn(
                                'text-[10.5px] leading-none',
                                edge ? 'text-on-accent' : 'text-ink-2',
                              )}
                              aria-hidden="true"
                            >
                              {isPast
                                ? ' '
                                : info.status === 'pending'
                                  ? 'held'
                                  : booked
                                    ? ' '
                                    : amount !== undefined
                                      ? money.format(amount)
                                      : ' '}
                            </span>
                          </button>
                        </td>
                      )
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-ink-2">
        <span className="inline-flex items-center gap-1.5">
          <span className="size-3 rounded-[3px] border border-line bg-surface" aria-hidden="true" />
          Available
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span
            className="size-3 rounded-[3px] border border-line"
            style={hatch}
            aria-hidden="true"
          />
          Booked
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="text-[10.5px] text-ink-2">held</span>
          Pending
        </span>
      </div>
      <div
        className="flex min-h-11 flex-wrap items-center justify-between gap-3 border-t border-line-soft pt-3"
        role="status"
      >
        {value ? (
          <>
            <span className="text-sm">
              <span className="font-medium tabular-nums">
                {stayNights} {stayNights === 1 ? 'night' : 'nights'}
              </span>
              <span className="text-ink-2">
                {' · '}
                {short.formatRange(
                  new Date(toTime(value.checkIn)),
                  new Date(toTime(value.checkOut)),
                )}
              </span>
            </span>
            <span className="flex items-center gap-3">
              {total > 0 ? (
                <span className="text-sm font-medium tabular-nums">{money.format(total)}</span>
              ) : null}
              <Button variant="ghost" size="sm" onClick={() => commit(null)}>
                Clear
              </Button>
            </span>
          </>
        ) : (
          <span className="text-sm text-ink-2">
            {pendingIn
              ? `Check-in ${short.format(new Date(toTime(pendingIn)))}. Choose the check-out day.`
              : 'Choose the check-in day.'}
          </span>
        )}
      </div>
    </section>
  )
}

export default AvailabilityCalendar
