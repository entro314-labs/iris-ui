'use client'

import { ChevronLeft, ChevronRight } from 'lucide-react'
import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from 'motion/react'
import type { Variants } from 'motion/react'
import { useId, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import type { KeyboardEvent } from 'react'

import { motionTokens } from '@/lib/motion-tokens'
import { useToday } from '@/lib/use-today'
import { cn } from '@/lib/utils'

export interface MiniCalendarProps {
  /** The selected day (controlled). */
  value?: Date
  /** The day selected at first when `value` is not controlled. */
  defaultValue?: Date
  onChange?: (date: Date) => void
  /** The first day shown (controlled). Without it the strip opens on the selected day, else today. */
  startDate?: Date
  /** The first day shown at first when `startDate` is not controlled. */
  defaultStartDate?: Date
  onStartDateChange?: (date: Date) => void
  /** How many days the strip shows; the arrows page by this many. */
  days?: number
  minDate?: Date
  maxDate?: Date
  disabledDates?: (date: Date) => boolean
  /** How many items fall on a day; up to three dots show under its number. */
  marks?: (date: Date) => number
  locale?: string
  /** Accessible name of the strip. */
  label?: string
  className?: string
}

const startOfDay = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate())
const addDays = (date: Date, amount: number) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate() + amount)
const dayNumber = (date: Date) => Math.round(startOfDay(date).getTime() / 864e5)
const sameDay = (a?: Date, b?: Date) => Boolean(a && b && dayNumber(a) === dayNumber(b))
const dateKey = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`

const subscribeNothing = () => () => {}
const clientSnapshot = () => true
const serverSnapshot = () => false

const { duration, ease, spring } = motionTokens

/**
 * A page of days leaves toward the side the strip travels to and the next page arrives from the
 * other.
 */
const page: Variants = {
  enter: (direction: number) => ({ opacity: 0, x: direction * 28 }),
  center: { opacity: 1, x: 0, transition: { duration: duration.standard, ease: ease.enter } },
  exit: (direction: number) => ({
    opacity: 0,
    x: direction * -28,
    transition: { duration: 0.14, ease: ease.standard },
  }),
}
const still: Variants = {
  enter: { opacity: 1 },
  center: { opacity: 1 },
  exit: { opacity: 0, transition: { duration: 0 } },
}

const arrow =
  'grid size-8 flex-none place-items-center rounded-button bg-transparent text-ink-2 transition-[background-color,color,scale] duration-fast ease-standard enabled:hover:bg-hover enabled:hover:text-ink enabled:active:scale-[.94] disabled:cursor-default disabled:opacity-36 motion-reduce:transition-none'

/**
 * A strip of consecutive days for picking one, with arrows that page by the strip's length. The
 * selection is one pill that glides from day to day; paging slides the days under it. Keyboard: ←
 * and → move a day (paging at the edges), Home and End go to the ends of the strip, Page Up and
 * Page Down page.
 */
export function MiniCalendar({
  value,
  defaultValue,
  onChange,
  startDate,
  defaultStartDate,
  onStartDateChange,
  days = 7,
  minDate,
  maxDate,
  disabledDates,
  marks,
  locale = 'en-US',
  label = 'Choose a day',
  className,
}: MiniCalendarProps) {
  const groupId = useId()
  const today = useToday()
  const hydrated = useSyncExternalStore(subscribeNothing, clientSnapshot, serverSnapshot)
  const reduced = (useReducedMotion() ?? false) && hydrated
  const count = Math.max(1, Math.round(days))

  const [internalValue, setInternalValue] = useState(defaultValue)
  const selected = value ?? internalValue
  const [internalStart, setInternalStart] = useState(
    () => startDate ?? defaultStartDate ?? selected,
  )
  // Without a start the strip waits for the client's today, then settles on it once.
  const fallback = selected ?? today
  const start = startDate ?? internalStart ?? fallback
  if (!startDate && !internalStart && start) setInternalStart(start)

  // Paging direction is read from the start day itself, so arrows, keys and a controlled start all slide the same way.
  const startDay = start ? dayNumber(start) : undefined
  const [shown, setShown] = useState(startDay)
  const [direction, setDirection] = useState(0)
  if (shown !== startDay) {
    setShown(startDay)
    setDirection(shown === undefined || startDay === undefined ? 0 : startDay > shown ? 1 : -1)
  }
  const strip = start ? Array.from({ length: count }, (_, index) => addDays(start, index)) : []
  const weekday = useMemo(() => new Intl.DateTimeFormat(locale, { weekday: 'short' }), [locale])
  const full = useMemo(
    () =>
      new Intl.DateTimeFormat(locale, {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }),
    [locale],
  )

  const isDisabled = (date: Date) =>
    Boolean(
      (minDate && dayNumber(date) < dayNumber(minDate)) ||
      (maxDate && dayNumber(date) > dayNumber(maxDate)) ||
      disabledDates?.(date),
    )
  const previousDisabled = Boolean(start && minDate && dayNumber(start) <= dayNumber(minDate))
  const nextDisabled = Boolean(
    start && maxDate && dayNumber(addDays(start, count - 1)) >= dayNumber(maxDate),
  )

  const moveStart = (next: Date) => {
    if (!startDate) setInternalStart(next)
    onStartDateChange?.(next)
  }
  const select = (date: Date) => {
    if (isDisabled(date)) return
    if (value === undefined) setInternalValue(date)
    onChange?.(date)
  }

  // Roving tab stop: the day last focused, else the selection, else today, else the first open day.
  const [focused, setFocused] = useState<Date | undefined>(undefined)
  const inStrip = (date?: Date) =>
    date && strip.some((day) => sameDay(day, date)) && !isDisabled(date) ? date : undefined
  const tabbable =
    inStrip(focused) ?? inStrip(selected) ?? inStrip(today) ?? strip.find((day) => !isDisabled(day))

  const rowRef = useRef<HTMLDivElement>(null)
  const focusRequest = useRef<string | null>(null)
  useLayoutEffect(() => {
    const key = focusRequest.current
    if (!key) return
    const button = rowRef.current?.querySelector<HTMLButtonElement>(
      `[data-present] [data-date="${key}"]`,
    )
    if (button) {
      focusRequest.current = null
      button.focus({ preventScroll: true })
    }
  })

  const focusDay = (from: Date, target: Date, step: number) => {
    if (!start) return
    let next = target
    for (let tries = 0; tries < 60 && isDisabled(next); tries += 1) next = addDays(next, step)
    if (isDisabled(next) || sameDay(next, from)) return
    setFocused(next)
    focusRequest.current = dateKey(next)
    const offset = dayNumber(next) - dayNumber(start)
    if (offset < 0 || offset >= count) moveStart(addDays(start, Math.floor(offset / count) * count))
  }

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>, date: Date) => {
    if (!start) return
    const moves: Record<string, [Date, number]> = {
      ArrowLeft: [addDays(date, -1), -1],
      ArrowRight: [addDays(date, 1), 1],
      Home: [start, 1],
      End: [addDays(start, count - 1), -1],
      PageUp: [addDays(date, -count), -1],
      PageDown: [addDays(date, count), 1],
    }
    const move = moves[event.key]
    if (!move) return
    event.preventDefault()
    focusDay(date, move[0], move[1])
  }

  return (
    <div
      className={cn(
        'inline-flex max-w-full items-center gap-1 rounded-card border border-line bg-surface p-1.5 text-ink shadow-resting',
        className,
      )}
    >
      <button
        type="button"
        className={arrow}
        aria-label={`Previous ${count} days`}
        disabled={previousDisabled}
        onClick={() => start && moveStart(addDays(start, -count))}
      >
        <ChevronLeft className="size-4" aria-hidden="true" />
      </button>
      <div
        ref={rowRef}
        role="group"
        aria-label={label}
        className="relative grid min-w-0 flex-1 overflow-x-clip"
      >
        <LayoutGroup id={groupId}>
          <AnimatePresence initial={false} custom={direction} mode="popLayout">
            <motion.div
              key={startDay ?? 'pending'}
              custom={direction}
              variants={reduced ? still : page}
              initial="enter"
              animate="center"
              exit="exit"
              data-present
              className="flex min-w-0 gap-0.5 [grid-area:1/1]"
            >
              {(strip.length ? strip : Array.from({ length: count }, () => {})).map(
                (date, index) => {
                  if (!date)
                    return (
                      <span key={index} className="h-[58px] min-w-11 flex-1" aria-hidden="true" />
                    )
                  const key = dateKey(date)
                  const isSelected = sameDay(date, selected)
                  const isToday = sameDay(date, today)
                  const disabled = isDisabled(date)
                  const items = Math.max(0, Math.round(marks?.(date) ?? 0))
                  const dots = Math.min(3, items)
                  return (
                    <button
                      key={key}
                      type="button"
                      data-date={key}
                      aria-pressed={isSelected}
                      aria-current={isToday ? 'date' : undefined}
                      aria-label={`${full.format(date)}${items ? `, ${items} ${items === 1 ? 'item' : 'items'}` : ''}`}
                      tabIndex={tabbable && sameDay(date, tabbable) ? 0 : -1}
                      disabled={disabled}
                      onClick={() => {
                        setFocused(date)
                        select(date)
                      }}
                      onFocus={() => setFocused(date)}
                      onKeyDown={(event) => onKeyDown(event, date)}
                      className={cn(
                        'group/day relative flex h-[58px] min-w-11 flex-1 flex-col items-center justify-center gap-0.5 rounded-control bg-transparent px-1 tabular-nums transition-[background-color,scale] duration-fast ease-standard [-webkit-tap-highlight-color:transparent] enabled:active:scale-[.96] disabled:cursor-default disabled:opacity-36 motion-reduce:transition-none',
                        !isSelected && 'enabled:hover:bg-hover',
                      )}
                    >
                      {isSelected ? (
                        <motion.span
                          layoutId="selected"
                          className="absolute inset-0 rounded-[inherit] bg-accent"
                          transition={reduced ? { duration: 0 } : spring.morph}
                          aria-hidden="true"
                        />
                      ) : null}
                      <span
                        className={cn(
                          'relative text-[11px]/none font-medium transition-colors duration-fast',
                          isSelected
                            ? 'text-on-accent opacity-80'
                            : isToday
                              ? 'text-accent-ink'
                              : 'text-ink-3',
                        )}
                      >
                        {weekday.format(date)}
                      </span>
                      <span
                        className={cn(
                          'relative text-base/none font-semibold tracking-[-.01em] transition-colors duration-fast',
                          isSelected ? 'text-on-accent' : isToday ? 'text-accent-ink' : 'text-ink',
                        )}
                      >
                        {date.getDate()}
                      </span>
                      <span className="relative flex h-1 gap-0.5" aria-hidden="true">
                        {Array.from({ length: dots }, (_, dot) => (
                          <span
                            key={dot}
                            className={cn(
                              'size-1 rounded-full',
                              isSelected ? 'bg-on-accent' : 'bg-accent',
                            )}
                          />
                        ))}
                      </span>
                    </button>
                  )
                },
              )}
            </motion.div>
          </AnimatePresence>
        </LayoutGroup>
      </div>
      <button
        type="button"
        className={arrow}
        aria-label={`Next ${count} days`}
        disabled={nextDisabled}
        onClick={() => start && moveStart(addDays(start, count))}
      >
        <ChevronRight className="size-4" aria-hidden="true" />
      </button>
    </div>
  )
}

export default MiniCalendar
