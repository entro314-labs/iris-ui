'use client'

import { useId, useState, useSyncExternalStore } from 'react'

import { cn } from '@/lib/utils'
import SegmentedControl from '@/registry/components/segmented-control/segmented-control'

type Frequency = 'hourly' | 'daily' | 'weekly' | 'monthly' | 'custom'

export interface CronBuilderProps {
  /** A five-field cron expression: minute, hour, day of month, month, day of week. */
  value: string
  onChange: (cron: string) => void
  label?: string
  /** How many upcoming runs to list. */
  runs?: number
  locale?: string
  className?: string
}

interface Fields {
  minute: Set<number>
  hour: Set<number>
  day: Set<number>
  month: Set<number>
  weekday: Set<number>
  /** Whether day of month and day of week were each restricted, for cron's either-or rule. */
  dayAny: boolean
  weekdayAny: boolean
}

/**
 * One cron field as the set of values it allows: `*`, numbers, `a-b` ranges, `,` lists and `/n`
 * steps.
 */
function parseField(text: string, min: number, max: number): Set<number> | null {
  const out = new Set<number>()
  for (const part of text.split(',')) {
    const match = /^(\*|\d+(?:-\d+)?)(?:\/(\d+))?$/.exec(part)
    if (!match) return null
    const [, base = '', stepText] = match
    const step = stepText ? Number(stepText) : 1
    if (step < 1) return null
    const [from, to] =
      base === '*'
        ? [min, max]
        : base.includes('-')
          ? base.split('-').map(Number)
          : [Number(base), stepText ? max : Number(base)]
    if (from === undefined || to === undefined || from < min || to > max || from > to) return null
    for (let value = from; value <= to; value += step) out.add(value)
  }
  return out
}

/** A five-field expression as sets, or null when it is not one. Day of week 7 is Sunday, like 0. */
export function parseCron(expression: string): Fields | null {
  const parts = expression.trim().split(/\s+/)
  if (parts.length !== 5) return null
  const [m = '', h = '', d = '', mo = '', w = ''] = parts
  const minute = parseField(m, 0, 59)
  const hour = parseField(h, 0, 23)
  const day = parseField(d, 1, 31)
  const month = parseField(mo, 1, 12)
  const weekdayRaw = parseField(w, 0, 7)
  if (!minute || !hour || !day || !month || !weekdayRaw) return null
  const weekday = new Set([...weekdayRaw].map((value) => value % 7))
  return { minute, hour, day, month, weekday, dayAny: d === '*', weekdayAny: w === '*' }
}

/**
 * The next `count` times the expression fires after `from`, in local time. Day of month and day of
 * week follow cron's rule: when both are restricted, either one matching is enough.
 */
export function nextRuns(expression: string, from: Date, count: number): Date[] {
  const fields = parseCron(expression)
  if (!fields) return []
  const out: Date[] = []
  const minutes = [...fields.minute].toSorted((a, b) => a - b)
  const hours = [...fields.hour].toSorted((a, b) => a - b)
  const start = new Date(from.getFullYear(), from.getMonth(), from.getDate())
  for (let offset = 0; offset < 366 * 5 && out.length < count; offset += 1) {
    const day = new Date(start.getFullYear(), start.getMonth(), start.getDate() + offset)
    if (!fields.month.has(day.getMonth() + 1)) continue
    const byDay = fields.day.has(day.getDate())
    const byWeekday = fields.weekday.has(day.getDay())
    const matches =
      fields.dayAny && fields.weekdayAny
        ? true
        : fields.dayAny
          ? byWeekday
          : fields.weekdayAny
            ? byDay
            : byDay || byWeekday
    if (!matches) continue
    for (const hour of hours) {
      for (const minute of minutes) {
        const time = new Date(day.getFullYear(), day.getMonth(), day.getDate(), hour, minute)
        if (time > from) out.push(time)
        if (out.length === count) return out
      }
    }
  }
  return out
}

interface Plan {
  frequency: Frequency
  minute: number
  hour: number
  weekdays: number[]
  day: number
}

/** Reads the visual settings back from simple expressions; anything else is custom. */
function planOf(expression: string): Plan {
  const plan: Plan = { frequency: 'custom', minute: 0, hour: 3, weekdays: [1], day: 1 }
  const parts = expression.trim().split(/\s+/)
  if (parts.length !== 5) return plan
  const [m = '', h = '', d = '', mo = '', w = ''] = parts
  const single = (text: string) => (/^\d+$/.test(text) ? Number(text) : null)
  const minute = single(m)
  const hour = single(h)
  if (minute === null || mo !== '*') return plan
  plan.minute = minute
  if (h === '*' && d === '*' && w === '*') return { ...plan, frequency: 'hourly' }
  if (hour === null) return plan
  plan.hour = hour
  if (d === '*' && w === '*') return { ...plan, frequency: 'daily' }
  if (d === '*' && /^[0-7](,[0-7])*$/.test(w))
    return {
      ...plan,
      frequency: 'weekly',
      weekdays: w.split(',').map((value) => Number(value) % 7),
    }
  const day = single(d)
  if (day !== null && w === '*') return { ...plan, frequency: 'monthly', day }
  return plan
}

function cronOf(plan: Plan, current: string): string {
  switch (plan.frequency) {
    case 'hourly':
      return `${plan.minute} * * * *`
    case 'daily':
      return `${plan.minute} ${plan.hour} * * *`
    case 'weekly':
      return `${plan.minute} ${plan.hour} * * ${[...plan.weekdays].toSorted((a, b) => a - b).join(',') || '1'}`
    case 'monthly':
      return `${plan.minute} ${plan.hour} ${plan.day} * *`
    case 'custom':
      return current
  }
}

const frequencies = [
  { value: 'hourly', label: 'Hourly' },
  { value: 'daily', label: 'Daily' },
  { value: 'weekly', label: 'Weekly' },
  { value: 'monthly', label: 'Monthly' },
  { value: 'custom', label: 'Custom' },
]
const WEEK = [1, 2, 3, 4, 5, 6, 0]

/** The current minute, read after hydration; the server lists no runs. */
let minuteCache = 0
const subscribeMinute = (notify: () => void) => {
  const timer = window.setInterval(notify, 30_000)
  return () => window.clearInterval(timer)
}
const readMinute = () => {
  const now = Math.floor(Date.now() / 60_000) * 60_000
  if (now !== minuteCache) minuteCache = now
  return minuteCache
}

const field =
  'h-control-sm rounded-control border border-line bg-surface px-2.5 text-sm text-ink tabular-nums outline-none hover:border-line-strong focus-visible:border-line-strong'

/**
 * A schedule picker: choose hourly, daily, weekly or monthly and the time, or type any cron
 * expression. The two stay in step, and the next runs are listed in the viewer's time zone so the
 * schedule can be checked before it is saved.
 */
export function CronBuilder({
  value,
  onChange,
  label = 'Schedule',
  runs = 5,
  locale = 'en-GB',
  className,
}: CronBuilderProps) {
  const uid = useId()
  const [draft, setDraft] = useState(value)
  const [plan, setPlan] = useState(() => planOf(value))
  const now = useSyncExternalStore(subscribeMinute, readMinute, () => null)
  const valid = parseCron(value) !== null
  const upcoming = now !== null && valid ? nextRuns(value, new Date(now), runs) : []
  const zone = now !== null ? Intl.DateTimeFormat().resolvedOptions().timeZone : ''
  const when = new Intl.DateTimeFormat(locale, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  })
  const weekdayName = new Intl.DateTimeFormat(locale, { weekday: 'short' })

  const update = (next: Plan) => {
    setPlan(next)
    const cron = cronOf(next, value)
    setDraft(cron)
    onChange(cron)
  }
  const time = `${String(plan.hour).padStart(2, '0')}:${String(plan.minute).padStart(2, '0')}`

  return (
    <fieldset className={cn('m-0 grid min-w-0 gap-4 border-0 p-0 font-body text-ink', className)}>
      <legend className="mb-2 p-0 text-sm font-medium">{label}</legend>
      <SegmentedControl
        label="Repeat"
        options={frequencies}
        value={plan.frequency}
        onValueChange={(next) => {
          const frequency = frequencies.find((option) => option.value === next)?.value
          if (
            frequency === 'hourly' ||
            frequency === 'daily' ||
            frequency === 'weekly' ||
            frequency === 'monthly' ||
            frequency === 'custom'
          )
            update({ ...plan, frequency })
        }}
      />
      {plan.frequency === 'hourly' ? (
        <label className="flex items-center gap-2 text-sm">
          At minute
          <input
            type="number"
            min={0}
            max={59}
            value={plan.minute}
            onChange={(event) =>
              update({
                ...plan,
                minute: Math.min(59, Math.max(0, Number(event.target.value) || 0)),
              })
            }
            className={cn(field, 'w-20')}
          />
          of every hour
        </label>
      ) : null}
      {plan.frequency === 'daily' || plan.frequency === 'weekly' || plan.frequency === 'monthly' ? (
        <div className="flex flex-wrap items-center gap-3 text-sm">
          {plan.frequency === 'monthly' ? (
            <label className="flex items-center gap-2">
              On day
              <input
                type="number"
                min={1}
                max={31}
                value={plan.day}
                onChange={(event) =>
                  update({
                    ...plan,
                    day: Math.min(31, Math.max(1, Number(event.target.value) || 1)),
                  })
                }
                className={cn(field, 'w-20')}
              />
            </label>
          ) : null}
          <label className="flex items-center gap-2">
            At
            <input
              type="time"
              value={time}
              onChange={(event) => {
                const [hour = 0, minute = 0] = event.target.value.split(':').map(Number)
                update({ ...plan, hour, minute })
              }}
              className={field}
            />
          </label>
        </div>
      ) : null}
      {plan.frequency === 'weekly' ? (
        <div role="group" aria-label="Days of the week" className="flex flex-wrap gap-1">
          {WEEK.map((day) => {
            const on = plan.weekdays.includes(day)
            return (
              <button
                key={day}
                type="button"
                aria-pressed={on}
                onClick={() =>
                  update({
                    ...plan,
                    weekdays: on
                      ? plan.weekdays.filter((other) => other !== day)
                      : [...plan.weekdays, day],
                  })
                }
                className={cn(
                  'h-8 min-w-11 cursor-pointer rounded-button border-0 px-2.5 text-xs font-medium transition-[background-color,color] duration-fast ease-standard motion-reduce:transition-none',
                  on
                    ? 'bg-[color-mix(in_oklab,var(--control-on)_12%,transparent)] text-ink'
                    : 'bg-transparent text-ink-2 hover:bg-hover',
                )}
              >
                {weekdayName.format(new Date(2024, 0, 7 + day))}
              </button>
            )
          })}
        </div>
      ) : null}
      <label className="grid gap-1.5">
        <span className="text-xs font-medium text-ink-2">Cron expression</span>
        <input
          value={draft}
          spellCheck={false}
          aria-invalid={parseCron(draft) ? undefined : true}
          aria-describedby={`${uid}-cron-hint`}
          onChange={(event) => {
            const next = event.target.value
            setDraft(next)
            // A valid expression updates the schedule; the visual settings follow when they can.
            if (parseCron(next)) {
              setPlan(planOf(next))
              onChange(next.trim().split(/\s+/).join(' '))
            }
          }}
          className={cn(field, 'font-mono aria-invalid:border-red')}
        />
        <span
          id={`${uid}-cron-hint`}
          className={cn('text-xs', parseCron(draft) ? 'text-ink-2' : 'text-red')}
        >
          {parseCron(draft)
            ? 'Minute, hour, day of month, month, day of week.'
            : 'Not a valid cron expression. Use five fields, such as 30 3 * * 1.'}
        </span>
      </label>
      <div className="grid gap-1.5">
        <span className="text-xs font-medium text-ink-2">
          Next {runs} runs{zone ? ` · ${zone}` : ''}
        </span>
        <ol className="m-0 grid list-none gap-1 p-0 text-sm tabular-nums">
          {upcoming.map((run) => (
            <li key={run.getTime()}>{when.format(run)}</li>
          ))}
        </ol>
      </div>
    </fieldset>
  )
}

export default CronBuilder
