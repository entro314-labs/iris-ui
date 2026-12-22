'use client'

import { useId, useMemo, useRef, useState } from 'react'
import type { ChangeEvent, KeyboardEvent, MouseEvent, ReactNode } from 'react'

import { cn } from '@/lib/utils'

type Part = 'day' | 'month' | 'year'
type Parts = Partial<Record<Part, number>>
type Piece = { part: Part } | { literal: string }

/** The field's own words, for an interface that is not in English. */
export interface DateInputLabels {
  /** Accessible names of the parts. */
  day: string
  month: string
  year: string
  /** Placeholders shown in empty parts; they also set an empty part's width. */
  dayPlaceholder: string
  monthPlaceholder: string
  yearPlaceholder: string
  /** Read for a part with no value. */
  empty: string
}

const defaultLabels: DateInputLabels = {
  day: 'Day',
  month: 'Month',
  year: 'Year',
  dayPlaceholder: 'dd',
  monthPlaceholder: 'mm',
  yearPlaceholder: 'yyyy',
  empty: 'Empty',
}

export interface DateInputProps {
  /**
   * The date shown. Changing it resets the parts; typing keeps unfinished parts until the date is
   * whole.
   */
  value?: Date
  /**
   * Called with the date once every part is filled, and with `undefined` when a whole date loses a
   * part.
   */
  onChange?: (date: Date | undefined) => void
  /** Sets the order of the parts, the separators between them and the spoken month names. */
  locale?: string
  labels?: Partial<DateInputLabels>
  /** Dates before it mark the field invalid. */
  minDate?: Date
  /** Dates after it mark the field invalid. */
  maxDate?: Date
  disabled?: boolean
  invalid?: boolean
  /** Mark a complete typed date invalid without interrupting editing. */
  disabledDates?: (date: Date) => boolean
  /** Submits the date as `yyyy-mm-dd` under this name with a form. */
  name?: string
  /** Content at the end of the field, such as a calendar button. */
  endContent?: ReactNode
  id?: string
  className?: string
  'aria-labelledby'?: string
  'aria-describedby'?: string
}

export interface DateFieldProps extends DateInputProps {
  label: string
  description?: string
  error?: string
}

const WIDTHS: Record<Part, number> = { day: 2, month: 2, year: 4 }
/** Keys that move on to the next part, as typing a separator does in a plain text field. */
const SEPARATORS = new Set(['/', '-', '.', ',', ' '])

/** Days in a month, with 31 while the month is unknown and a leap year while the year is. */
const daysIn = (month?: number, year?: number) =>
  month ? new Date(year ?? 2024, month, 0).getDate() : 31
const maxOf = (part: Part, parts: Parts) =>
  part === 'day' ? daysIn(parts.month, parts.year) : part === 'month' ? 12 : 9999
const startOfDay = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate())
const timeOf = (date?: Date) => (date ? startOfDay(date).getTime() : undefined)

function partsOf(date?: Date): Parts {
  return date ? { day: date.getDate(), month: date.getMonth() + 1, year: date.getFullYear() } : {}
}

/** The date the parts make, once all three are filled. */
function compose({ day, month, year }: Parts): Date | undefined {
  if (day === undefined || month === undefined || year === undefined) return
  const date = new Date(year, month - 1, day)
  // Two-digit years are years, not 1900 + n.
  date.setFullYear(year)
  return date
}

/**
 * A changed month or year that leaves the day past the month's end pulls the day back to the last
 * day.
 */
function clampDay(parts: Parts): Parts {
  const last = daysIn(parts.month, parts.year)
  return parts.day !== undefined && parts.day > last ? { ...parts, day: last } : parts
}

/** The order of day, month and year in a locale, with the separators between them. */
function layoutOf(locale: string): Piece[] {
  return new Intl.DateTimeFormat(locale, { day: '2-digit', month: '2-digit', year: 'numeric' })
    .formatToParts(new Date(2026, 10, 22))
    .flatMap((piece): Piece[] =>
      piece.type === 'day' || piece.type === 'month' || piece.type === 'year'
        ? [{ part: piece.type }]
        : piece.type === 'literal'
          ? [{ literal: piece.value }]
          : [],
    )
}

/**
 * A date typed into day, month and year parts in the locale's order. Digits move on to the next
 * part once it is full, arrows step a part, Backspace clears back to the previous part, and a
 * separator key moves on. Each part is a spinbutton for assistive tech.
 */
export function DateInput({
  value,
  onChange,
  locale = 'en-US',
  labels: givenLabels,
  minDate,
  maxDate,
  disabled,
  invalid,
  disabledDates,
  name,
  endContent,
  id,
  className,
  'aria-labelledby': labelledBy,
  'aria-describedby': describedBy,
}: DateInputProps) {
  const labels = { ...defaultLabels, ...givenLabels }
  const partNames: Record<Part, string> = {
    day: labels.day,
    month: labels.month,
    year: labels.year,
  }
  const placeholders: Record<Part, string> = {
    day: labels.dayPlaceholder,
    month: labels.monthPlaceholder,
    year: labels.yearPlaceholder,
  }
  const layout = useMemo(() => layoutOf(locale), [locale])
  const order = layout.flatMap((piece) => ('part' in piece ? [piece.part] : []))
  const monthName = useMemo(() => new Intl.DateTimeFormat(locale, { month: 'long' }), [locale])
  const [parts, setParts] = useState<Parts>(() => partsOf(value))
  const [focused, setFocused] = useState<Part | null>(null)
  // Digits typed into the focused part so far, so "1" waits for a second digit and "4" in a day moves on at once.
  const [typed, setTyped] = useState('')
  const refs = useRef<Partial<Record<Part, HTMLInputElement | null>>>({})

  // A new value from outside replaces the parts, unless it is the date the parts already make.
  const [shownTime, setShownTime] = useState(timeOf(value))
  if (shownTime !== timeOf(value)) {
    setShownTime(timeOf(value))
    if (timeOf(compose(parts)) !== timeOf(value)) setParts(partsOf(value))
  }

  const date = compose(parts)
  const outOfRange = Boolean(
    date && ((minDate && date < startOfDay(minDate)) || (maxDate && date > startOfDay(maxDate))),
  )
  const isInvalid = invalid || outOfRange || Boolean(date && disabledDates?.(date))

  const commit = (next: Parts) => {
    const clamped = clampDay(next)
    setParts(clamped)
    const nextDate = compose(clamped)
    if (timeOf(nextDate) !== timeOf(date)) onChange?.(nextDate)
  }
  const focusPart = (part: Part | undefined) => {
    if (part) refs.current[part]?.focus()
  }
  const neighbour = (part: Part, step: 1 | -1) => order[order.indexOf(part) + step]

  const typeDigit = (part: Part, digit: string) => {
    const max = maxOf(part, parts)
    let digits = typed + digit
    if (part === 'year') {
      if (digits.length > 4) digits = digit
    } else if (Number(digits) > max) digits = digit
    const number = Number(digits)
    setTyped(digits)
    commit({ ...parts, [part]: number === 0 ? undefined : number })
    const full = part === 'year' ? digits.length === 4 : digits.length === 2 || number * 10 > max
    if (full && number > 0) focusPart(neighbour(part, 1))
  }
  const erase = (part: Part) => {
    const current = parts[part]
    if (current === undefined) {
      focusPart(neighbour(part, -1))
      return
    }
    const digits = (typed || String(current)).slice(0, -1)
    setTyped(digits)
    commit({ ...parts, [part]: digits && Number(digits) > 0 ? Number(digits) : undefined })
  }

  const onKeyDown = (part: Part) => (event: KeyboardEvent<HTMLInputElement>) => {
    if (/^\d$/.test(event.key)) {
      event.preventDefault()
      typeDigit(part, event.key)
      return
    }
    switch (event.key) {
      case 'ArrowUp':
      case 'ArrowDown': {
        event.preventDefault()
        const step = event.key === 'ArrowUp' ? 1 : -1
        const max = maxOf(part, parts)
        const current = parts[part]
        const today = partsOf(new Date())[part] ?? 1
        let next = current === undefined ? today : current + step
        if (part === 'year') next = Math.max(1, Math.min(9999, next))
        else if (next > max) next = 1
        else if (next < 1) next = max
        setTyped('')
        commit({ ...parts, [part]: next })
        return
      }
      case 'ArrowLeft':
      case 'ArrowRight':
        event.preventDefault()
        focusPart(neighbour(part, event.key === 'ArrowRight' ? 1 : -1))
        return
      case 'Backspace':
        event.preventDefault()
        erase(part)
        return
      case 'Delete':
        event.preventDefault()
        setTyped('')
        commit({ ...parts, [part]: undefined })
        return
      default:
        if (
          SEPARATORS.has(event.key) ||
          layout.some((p) => 'literal' in p && p.literal.trim() === event.key)
        ) {
          event.preventDefault()
          if (parts[part] !== undefined) focusPart(neighbour(part, 1))
        }
    }
  }

  /** A press on the field outside the parts goes to the first empty part, or the last one. */
  const onMouseDown = (event: MouseEvent<HTMLDivElement>) => {
    if (disabled || !(event.target instanceof Element)) return
    if (event.target.closest('[role="spinbutton"], button, a, input')) return
    event.preventDefault()
    focusPart(order.find((part) => parts[part] === undefined) ?? order.at(-1))
  }
  /**
   * Touch keyboards report no key on keydown, so their input arrives here instead: a longer value
   * is a typed digit, a shorter one an erase.
   */
  const onChangeText = (part: Part) => (event: ChangeEvent<HTMLInputElement>) => {
    const next = event.target.value
    if (next.length < textOf(part).length) erase(part)
    else {
      const digit = /\d(?=\D*$)/.exec(next)?.[0]
      if (digit) typeDigit(part, digit)
    }
  }

  const textOf = (part: Part) => {
    if (focused === part && typed) return typed
    const current = parts[part]
    return current === undefined ? '' : String(current).padStart(WIDTHS[part], '0')
  }
  const valueTextOf = (part: Part) => {
    const current = parts[part]
    if (current === undefined) return labels.empty
    return part === 'month' ? monthName.format(new Date(2026, current - 1, 1)) : String(current)
  }

  return (
    // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- a pointer convenience: the parts stay the keyboard targets
    <div
      id={id}
      role="group"
      aria-labelledby={labelledBy}
      aria-describedby={describedBy}
      data-invalid={isInvalid ? '' : undefined}
      data-disabled={disabled ? '' : undefined}
      onMouseDown={onMouseDown}
      className={cn(
        'flex min-h-control-md w-full min-w-0 cursor-text items-center gap-2 rounded-control border border-line-strong bg-surface pr-1.5 pl-3 text-sm leading-body tracking-body text-ink transition-[border-color,background-color] duration-fast ease-standard motion-reduce:transition-none',
        'focus-within:border-ink hover:not-data-disabled:not-data-invalid:border-ink',
        'data-disabled:cursor-not-allowed data-disabled:bg-hover data-disabled:opacity-50 data-invalid:border-red',
        !endContent && 'pr-3',
        className,
      )}
    >
      <span className="flex min-w-0 flex-1 items-center tabular-nums">
        {layout.map((piece, index) =>
          'literal' in piece ? (
            <span
              key={`literal-${index}`}
              className="px-px whitespace-pre text-ink-3"
              aria-hidden="true"
            >
              {piece.literal}
            </span>
          ) : (
            // The hidden copy sizes the part to its text or placeholder; the input sits over it.
            <span key={piece.part} className="relative inline-block">
              <span className="invisible block px-1 whitespace-pre" aria-hidden="true">
                {textOf(piece.part) || placeholders[piece.part]}
              </span>
              <input
                ref={(node) => {
                  refs.current[piece.part] = node
                }}
                type="text"
                role="spinbutton"
                inputMode="numeric"
                autoComplete="off"
                spellCheck={false}
                disabled={disabled}
                aria-label={partNames[piece.part]}
                aria-valuemin={1}
                aria-valuemax={maxOf(piece.part, parts)}
                aria-valuenow={parts[piece.part]}
                aria-valuetext={valueTextOf(piece.part)}
                aria-invalid={isInvalid || undefined}
                placeholder={placeholders[piece.part]}
                value={textOf(piece.part)}
                onChange={onChangeText(piece.part)}
                onKeyDown={onKeyDown(piece.part)}
                onFocus={() => {
                  setFocused(piece.part)
                  setTyped('')
                }}
                onBlur={() => setFocused(null)}
                className={cn(
                  'absolute inset-0 size-full min-w-0 rounded-chip border-0 bg-transparent p-0 text-center text-ink caret-transparent transition-[background-color,color] duration-instant ease-standard outline-none selection:bg-transparent placeholder:text-ink-3 focus:bg-[color-mix(in_oklab,var(--accent)_16%,transparent)] focus:text-accent-ink focus:placeholder:text-accent-ink disabled:cursor-not-allowed motion-reduce:transition-none',
                )}
              />
            </span>
          ),
        )}
      </span>
      {endContent}
      {name ? (
        <input
          type="hidden"
          name={name}
          value={
            date
              ? `${String(date.getFullYear()).padStart(4, '0')}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
              : ''
          }
        />
      ) : null}
    </div>
  )
}

/** A labelled `DateInput`, with a description and an error under it. */
export function DateField({ label, description, error, className, ...input }: DateFieldProps) {
  const uid = useId()
  const labelId = `${uid}-label`
  const hintId = description ? `${uid}-description` : undefined
  const errorId = error ? `${uid}-error` : undefined
  return (
    <div className={cn('grid min-w-0', className)}>
      <span id={labelId} className="mb-2 text-sm leading-body font-medium text-ink">
        {label}
      </span>
      <DateInput
        {...input}
        invalid={Boolean(error) || input.invalid}
        aria-labelledby={labelId}
        aria-describedby={[hintId, errorId].filter(Boolean).join(' ') || undefined}
      />
      {description ? (
        <span id={hintId} className="block pt-2 text-xs leading-body text-ink-2">
          {description}
        </span>
      ) : null}
      {error ? (
        <span id={errorId} role="alert" className="block pt-2 text-xs leading-body text-red">
          {error}
        </span>
      ) : null}
    </div>
  )
}

export default DateField
