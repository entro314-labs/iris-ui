'use client'

import { CalendarDays, ChevronDown } from 'lucide-react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import type { Variants } from 'motion/react'
import { useEffect, useId, useRef, useState } from 'react'
import type { ButtonHTMLAttributes, FocusEvent, KeyboardEvent } from 'react'

import { motionTokens } from '@/lib/motion-tokens'
import { usePointerFocus } from '@/lib/use-pointer-focus'
import { cn } from '@/lib/utils'
import { Calendar } from '@/registry/components/calendar/calendar'
import type { CalendarDateMatcher } from '@/registry/components/calendar/calendar'
import { DateInput } from '@/registry/components/date-field/date-field'

export interface DatePickerProps extends Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  'value' | 'onChange'
> {
  label: string
  value?: Date
  onChange?: (date: Date | undefined) => void
  description?: string
  placeholder?: string
  minDate?: Date
  maxDate?: Date
  disabledDates?: CalendarDateMatcher
  locale?: string
  format?: Intl.DateTimeFormatOptions
  /** Adds a Today button to the calendar header. */
  showToday?: boolean
  /** First column of the calendar's week: 0 for Sunday, 1 for Monday. */
  weekStartsOn?: 0 | 1
  /**
   * Types the date into day, month and year parts, with the calendar on a button at the end of the
   * field. `format` and `placeholder` apply only to the default button field.
   */
  typed?: boolean
}

/* The trigger anchors the calendar, so press feedback stays in colour; it never scales. */
const triggerClass =
  'relative flex min-h-control-md w-full items-center gap-[9px] rounded-control border border-line bg-surface px-3 text-left text-(length:--text-sm) text-ink [transition:border-color_var(--duration-fast)_var(--ease-standard),background_var(--duration-fast)_var(--ease-standard),box-shadow_var(--duration-fast)_var(--ease-standard)] enabled:hover:border-line-strong enabled:hover:bg-hover enabled:active:border-line-strong enabled:active:bg-hover aria-expanded:border-line-strong aria-expanded:bg-hover disabled:cursor-not-allowed disabled:opacity-50 [&>svg:first-child]:flex-[0_0_auto] [&>svg:first-child]:text-ink-3 motion-reduce:transition-none'
/* Grows out of the trigger's calendar icon and returns there on close. On phone widths it matches the field instead of running
   past the screen edge, and a tighter inset keeps the month and its controls on one row. */
const popoverClass =
  'absolute top-[calc(100%+8px)] left-0 z-20 w-[min(320px,calc(100vw-32px))] origin-[22px_-8px] overflow-hidden rounded-panel border border-line bg-surface p-4 shadow-floating will-change-[transform,opacity] max-[361px]:right-0 max-[361px]:w-auto max-[361px]:p-3'
const footerButton =
  'rounded-button bg-transparent px-2.5 py-1 text-ink-2 [transition:background-color_var(--duration-fast)_var(--ease-standard),color_var(--duration-fast)_var(--ease-standard),transform_var(--duration-spring)_var(--ease-spring)] enabled:hover:bg-hover enabled:hover:text-ink enabled:active:ease-standard enabled:active:transform-[scale(.97)] enabled:active:duration-[var(--duration-fast),var(--duration-fast),100ms] disabled:cursor-not-allowed disabled:opacity-40 motion-reduce:transition-none motion-reduce:enabled:active:transform-none'

const monthStart = (date: Date) => new Date(date.getFullYear(), date.getMonth(), 1)
const { spring, duration, ease, blur } = motionTokens
const instant = { duration: duration.instant }
/**
 * Each part of the date rolls with time: a later date rises from below, an earlier one drops from
 * above. Parts that did not change stay still.
 */
const valueRoll: Variants = {
  enter: (direction: number) => ({
    opacity: 0,
    y: `${direction * 0.35}em`,
    filter: `blur(${blur.soft}px)`,
  }),
  center: {
    opacity: 1,
    y: 0,
    filter: 'blur(0px)',
    transition: { duration: duration.standard, ease: ease.enter },
  },
  exit: (direction: number) => ({
    opacity: 0,
    y: `${direction * -0.3}em`,
    filter: `blur(${blur.subtle}px)`,
    transition: { duration: 0.14, ease: ease.standard },
  }),
}
/**
 * Reduced motion keeps a short crossfade; resting values match the roll so server and client markup
 * agree.
 */
const valueFade: Variants = {
  enter: { opacity: 0 },
  center: { opacity: 1, y: 0, filter: 'blur(0px)', transition: instant },
  exit: { opacity: 0, transition: instant },
}
/** The footer confirms the pick: new copy rises in with a soft blur while the old line lifts away. */
const statusRise: Variants = {
  enter: { opacity: 0, y: '0.3em', filter: `blur(${blur.soft}px)` },
  center: {
    opacity: 1,
    y: 0,
    filter: 'blur(0px)',
    transition: { duration: duration.standard, ease: ease.enter },
  },
  exit: {
    opacity: 0,
    y: '-0.3em',
    filter: `blur(${blur.subtle}px)`,
    transition: { duration: 0.14, ease: ease.standard },
  },
}

const DEFAULT_FORMAT: NonNullable<DatePickerProps['format']> = {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
}

export function DatePicker({
  label,
  value,
  onChange,
  description,
  placeholder = 'Select a date',
  minDate,
  maxDate,
  disabledDates,
  locale = 'en-US',
  format = DEFAULT_FORMAT,
  showToday,
  weekStartsOn = 0,
  typed = false,
  id,
  className,
  disabled,
  ...buttonProps
}: DatePickerProps) {
  const generatedId = useId()
  const controlId = id ?? generatedId
  const hintId = description ? `${controlId}-description` : undefined
  const labelId = `${controlId}-label`
  const [open, setOpen] = useState(false)
  const [month, setMonth] = useState(() => monthStart(value ?? new Date()))
  const rootRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const popoverRef = useRef<HTMLDivElement>(null)
  const pointerFocus = usePointerFocus()
  const closeTimer = useRef<number | undefined>(undefined)
  const formatter = new Intl.DateTimeFormat(locale, format)
  const reduce = useReducedMotion() ?? false
  const time = value?.getTime() ?? null
  const [previousTime, setPreviousTime] = useState(time)
  const [direction, setDirection] = useState(1)
  if (previousTime !== time) {
    setPreviousTime(time)
    setDirection(time === null || previousTime === null || time >= previousTime ? 1 : -1)
  }
  const shown = value ? formatter.format(value) : placeholder
  const parts = value ? formatter.formatToParts(value) : []
  // Parts after a wider or narrower segment move on the same curve the new text arrives on, so they never overlap it.
  const partMotion = reduce ? { duration: 0 } : { duration: duration.standard, ease: ease.enter }

  useEffect(() => {
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        window.clearTimeout(closeTimer.current)
        setOpen(false)
      }
    }
    document.addEventListener('pointerdown', onPointerDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      window.clearTimeout(closeTimer.current)
    }
  }, [])

  /**
   * Opening moves focus to the day that owns the tab stop, so arrows work at once; a pointer open
   * shows no ring.
   */
  useEffect(() => {
    if (open)
      pointerFocus.focus(
        popoverRef.current?.querySelector<HTMLButtonElement>(
          '[data-present] [data-date][tabindex="0"]',
        ),
        {
          preventScroll: true,
        },
      )
  }, [open, pointerFocus])

  /**
   * Closing hands focus back to the trigger when it was inside the calendar, so keyboard users
   * never land on the page body.
   */
  const close = () => {
    window.clearTimeout(closeTimer.current)
    if (popoverRef.current?.contains(document.activeElement)) pointerFocus.focus(triggerRef.current)
    setOpen(false)
  }
  /** The calendar always opens on the month of the current value, or today's month. */
  const show = () => {
    window.clearTimeout(closeTimer.current)
    setMonth(monthStart(value ?? new Date()))
    setOpen(true)
  }
  /**
   * A picked day lets the highlight glide onto it and the footer confirm it, then the calendar
   * returns to the field.
   */
  const selectDate = (date: Date | undefined) => {
    onChange?.(date)
    window.clearTimeout(closeTimer.current)
    if (reduce || !date) close()
    else closeTimer.current = window.setTimeout(close, 300)
  }
  const onTriggerKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if ((event.key === 'ArrowDown' || event.key === 'Enter' || event.key === ' ') && !open) {
      event.preventDefault()
      show()
    }
    if (event.key === 'Escape') close()
  }
  /** Tabbing past the popover closes it; focus moving within the field keeps it open. */
  const onBlur = (event: FocusEvent<HTMLDivElement>) => {
    const next = event.relatedTarget as Node | null
    if (open && next && !rootRef.current?.contains(next)) {
      window.clearTimeout(closeTimer.current)
      setOpen(false)
    }
  }

  return (
    <div className={cn('grid min-w-0 gap-[7px]', className)} ref={rootRef} onBlur={onBlur}>
      {typed ? (
        <span id={labelId} className="text-sm leading-body font-medium text-ink">
          {label}
        </span>
      ) : (
        <label className="text-sm leading-body font-medium text-ink" htmlFor={controlId}>
          {label}
        </label>
      )}
      <div className="peer/anchor relative min-w-0">
        {typed ? (
          <DateInput
            id={controlId}
            value={value}
            onChange={(date) => {
              onChange?.(date)
              if (date) setMonth(monthStart(date))
            }}
            locale={locale}
            minDate={minDate}
            maxDate={maxDate}
            disabled={disabled}
            aria-labelledby={labelId}
            aria-describedby={hintId}
            endContent={
              <button
                {...buttonProps}
                ref={triggerRef}
                type="button"
                disabled={disabled}
                aria-label={`Choose ${label} from a calendar`}
                aria-haspopup="dialog"
                aria-expanded={open}
                className="grid size-7 flex-none cursor-pointer place-items-center rounded-button bg-transparent text-ink-3 [transition:background-color_var(--duration-fast)_var(--ease-standard),color_var(--duration-fast)_var(--ease-standard)] enabled:hover:bg-hover enabled:hover:text-ink disabled:cursor-not-allowed aria-expanded:bg-hover aria-expanded:text-ink motion-reduce:transition-none"
                onClick={() => (open ? close() : show())}
                onKeyDown={onTriggerKeyDown}
              >
                <CalendarDays size={16} strokeWidth={1.75} aria-hidden="true" />
              </button>
            }
          />
        ) : (
          <button
            {...buttonProps}
            ref={triggerRef}
            id={controlId}
            type="button"
            disabled={disabled}
            aria-haspopup="dialog"
            aria-expanded={open}
            aria-describedby={hintId}
            className={triggerClass}
            onClick={() => (open ? close() : show())}
            onKeyDown={onTriggerKeyDown}
          >
            <CalendarDays size={16} strokeWidth={1.75} aria-hidden="true" />
            <span className="sr-only">{shown}</span>
            <span className="relative flex min-w-0 flex-1" aria-hidden="true">
              <AnimatePresence mode="popLayout" initial={false} custom={1}>
                {value ? (
                  <motion.span
                    key="value"
                    className="relative inline-flex whitespace-pre tabular-nums"
                    custom={1}
                    variants={reduce ? valueFade : valueRoll}
                    initial="enter"
                    animate="center"
                    exit="exit"
                  >
                    {parts.map((part, index) => (
                      <motion.span
                        key={`${index}-${part.type}`}
                        className="relative inline-flex whitespace-pre"
                        layout="position"
                        layoutDependency={time}
                        transition={partMotion}
                      >
                        {part.type === 'literal' ? (
                          <span className="inline-block whitespace-pre">{part.value}</span>
                        ) : (
                          <AnimatePresence mode="popLayout" initial={false} custom={direction}>
                            <motion.span
                              key={part.value}
                              className="inline-block whitespace-pre"
                              custom={direction}
                              variants={reduce ? valueFade : valueRoll}
                              initial="enter"
                              animate="center"
                              exit="exit"
                            >
                              {part.value}
                            </motion.span>
                          </AnimatePresence>
                        )}
                      </motion.span>
                    ))}
                  </motion.span>
                ) : (
                  <motion.span
                    key="placeholder"
                    className="min-w-0 truncate text-ink-3"
                    custom={-1}
                    variants={reduce ? valueFade : valueRoll}
                    initial="enter"
                    animate="center"
                    exit="exit"
                  >
                    {placeholder}
                  </motion.span>
                )}
              </AnimatePresence>
            </span>
            <ChevronDown
              className={cn(
                'flex-[0_0_auto] text-ink-3 transition-transform duration-spring ease-spring motion-reduce:transition-none',
                open && 'rotate-180',
              )}
              size={16}
              strokeWidth={1.75}
              aria-hidden="true"
            />
          </button>
        )}
        <AnimatePresence>
          {open && (
            <motion.div
              ref={popoverRef}
              className={cn(
                popoverClass,
                typed && 'right-0 left-auto origin-[calc(100%-22px)_-8px]',
              )}
              role="dialog"
              aria-label={`${label} calendar`}
              onKeyDown={(event) => {
                if (event.key === 'Escape') {
                  event.stopPropagation()
                  close()
                }
              }}
              initial={reduce ? { opacity: 0 } : { opacity: 0, y: -8, scale: 0.95 }}
              animate={{
                opacity: 1,
                y: 0,
                scale: 1,
                transition: reduce
                  ? instant
                  : { ...spring.snappy, opacity: { duration: duration.fast, ease: ease.enter } },
              }}
              exit={{
                opacity: 0,
                ...(reduce ? {} : { y: -6, scale: 0.97 }),
                transition: { duration: 0.14, ease: ease.standard },
              }}
            >
              <Calendar
                value={value}
                onChange={selectDate}
                month={month}
                onMonthChange={setMonth}
                minDate={minDate}
                maxDate={maxDate}
                disabledDates={disabledDates}
                locale={locale}
                showToday={showToday}
                weekStartsOn={weekStartsOn}
              />
              <div className="mt-3.5 flex items-center justify-between gap-2 border-t border-line-soft pt-[11px] text-(length:--text-xs) text-ink-3">
                <button
                  type="button"
                  className={footerButton}
                  onClick={() => selectDate(undefined)}
                  disabled={!value}
                >
                  Clear
                </button>
                <span className="grid min-w-0 justify-items-end *:max-w-full *:truncate *:[grid-area:1/1]">
                  <AnimatePresence initial={false}>
                    <motion.span
                      key={time ?? 'none'}
                      variants={reduce ? valueFade : statusRise}
                      initial="enter"
                      animate="center"
                      exit="exit"
                    >
                      {value ? `Selected ${formatter.format(value)}` : 'Choose a day'}
                    </motion.span>
                  </AnimatePresence>
                </span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      {description && (
        <span
          id={hintId}
          className="text-xs leading-body text-ink-3 transition-opacity duration-fast ease-standard peer-has-[[role=dialog]]/anchor:opacity-0 motion-reduce:transition-none"
        >
          {description}
        </span>
      )}
    </div>
  )
}
