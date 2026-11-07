'use client'

import { useId, useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'

import { cn } from '@/lib/utils'

export type DayStatus = 'operational' | 'degraded' | 'outage' | 'none'
export type IncidentStatus = 'investigating' | 'identified' | 'monitoring' | 'resolved'

export interface StatusIncident {
  title: string
  status: IncidentStatus
  /** How long it lasted, in minutes. */
  minutes?: number
}

export interface StatusDay {
  /** The day as `YYYY-MM-DD`. */
  date: string
  status: DayStatus
  /** Share of the day the service was up, 0 to 100. */
  uptime?: number
  incidents?: StatusIncident[]
}

export interface StatusService {
  name: string
  /** Oldest first. Usually the last 90 days, ending today. */
  days: StatusDay[]
}

export interface StatusTimelineProps {
  services: StatusService[]
  /** Names the timeline for screen readers. */
  label?: string
  locale?: string
  className?: string
}

const statusWord: Record<DayStatus, string> = {
  operational: 'Operational',
  degraded: 'Degraded',
  outage: 'Outage',
  none: 'No data',
}
const statuses: DayStatus[] = ['operational', 'degraded', 'outage', 'none']
const statusFill: Record<DayStatus, string> = {
  operational: 'bg-green',
  degraded: 'bg-orange',
  outage: 'bg-red',
  none: 'bg-line',
}

/** The share of known days weighted by their uptime, or by their status when no uptime is given. */
function overallUptime(days: StatusDay[]) {
  const known = days.filter((day) => day.status !== 'none')
  if (!known.length) return null
  const total = known.reduce(
    (sum, day) =>
      sum +
      (day.uptime ?? (day.status === 'operational' ? 100 : day.status === 'degraded' ? 99 : 95)),
    0,
  )
  // Rounded down, so a day of trouble never rounds up to a perfect 100 %.
  return Math.floor((total / known.length) * 100) / 100
}

/**
 * Uptime bars for each service, one bar per day for the last 90 days, coloured by the day's status
 * and marked where an incident happened. Pointing at or focusing a day shows its date, status,
 * uptime and incidents. Each status is named beside its colour in the legend.
 */
export function StatusTimeline({
  services,
  label = 'Service status',
  locale = 'en-GB',
  className,
}: StatusTimelineProps) {
  const uid = useId()
  const [shown, setShown] = useState<{ service: number; day: number } | null>(null)
  const [cursor, setCursor] = useState<{ service: number; day: number }>({ service: 0, day: -1 })
  const root = useRef<HTMLDivElement>(null)
  const dayName = new Intl.DateTimeFormat(locale, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  })
  const percent = new Intl.NumberFormat(locale, { maximumFractionDigits: 2 })
  const parse = (key: string) => new Date(`${key}T00:00:00Z`)

  const focusDay = (service: number, day: number) => {
    const days = services[service]?.days.length ?? 0
    const next = { service, day: Math.min(Math.max(0, day), days - 1) }
    setCursor(next)
    setShown(next)
    root.current?.querySelector<HTMLElement>(`[data-bar="${next.service}-${next.day}"]`)?.focus()
  }
  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>, service: number, day: number) => {
    const moves: Record<string, [number, number]> = {
      ArrowLeft: [service, day - 1],
      ArrowRight: [service, day + 1],
      ArrowUp: [Math.max(0, service - 1), day],
      ArrowDown: [Math.min(services.length - 1, service + 1), day],
      Home: [service, 0],
      End: [service, Number.MAX_SAFE_INTEGER],
    }
    const move = moves[event.key]
    if (move) {
      event.preventDefault()
      focusDay(move[0], move[1])
    } else if (event.key === 'Escape') setShown(null)
  }

  return (
    <section
      ref={root}
      aria-label={label}
      className={cn('grid min-w-0 gap-5 font-body text-ink', className)}
    >
      {services.map((service, serviceIndex) => {
        const uptime = overallUptime(service.days)
        const today = service.days.at(-1)
        const active = shown?.service === serviceIndex ? service.days[shown.day] : undefined
        const tabDay =
          cursor.service === serviceIndex
            ? cursor.day < 0
              ? service.days.length - 1
              : cursor.day
            : -1
        return (
          <div key={service.name} className="grid gap-2">
            <div className="flex items-baseline justify-between gap-3">
              <h3 id={`${uid}-${serviceIndex}`} className="m-0 text-sm font-medium">
                {service.name}
              </h3>
              <span className="flex items-center gap-3 text-xs text-ink-2 tabular-nums">
                {uptime !== null ? <span>{percent.format(uptime)} % uptime</span> : null}
                {today ? (
                  <span className="inline-flex items-center gap-1.5 text-ink">
                    <span
                      className={cn('size-2 rounded-full', statusFill[today.status])}
                      aria-hidden="true"
                    />
                    {statusWord[today.status]}
                  </span>
                ) : null}
              </span>
            </div>
            <div
              role="group"
              aria-labelledby={`${uid}-${serviceIndex}`}
              className="relative flex h-9 items-end gap-[2px]"
              onPointerLeave={() => setShown(null)}
            >
              {service.days.map((day, dayIndex) => {
                const incidents = day.incidents ?? []
                return (
                  <button
                    key={day.date}
                    type="button"
                    data-bar={`${serviceIndex}-${dayIndex}`}
                    tabIndex={dayIndex === tabDay ? 0 : -1}
                    aria-label={`${dayName.format(parse(day.date))}, ${statusWord[day.status]}${
                      incidents.length
                        ? `, ${incidents.length} ${incidents.length === 1 ? 'incident' : 'incidents'}`
                        : ''
                    }`}
                    aria-describedby={active === day ? `${uid}-card` : undefined}
                    onPointerEnter={() => setShown({ service: serviceIndex, day: dayIndex })}
                    onFocus={() => {
                      setCursor({ service: serviceIndex, day: dayIndex })
                      setShown({ service: serviceIndex, day: dayIndex })
                    }}
                    onBlur={() => setShown(null)}
                    onKeyDown={(event) => onKeyDown(event, serviceIndex, dayIndex)}
                    className="group/bar relative h-full min-w-[2px] flex-1 cursor-default rounded-[2px] border-0 bg-transparent p-0 [--focus-outline-offset:1px]"
                  >
                    <span
                      className={cn(
                        'absolute inset-x-0 bottom-0 h-7 rounded-[2px] transition-opacity duration-fast ease-standard group-hover/bar:opacity-75 motion-reduce:transition-none',
                        statusFill[day.status],
                      )}
                    />
                    {incidents.length ? (
                      <span
                        aria-hidden="true"
                        className="absolute top-0 left-1/2 size-1 -translate-x-1/2 rounded-full bg-ink"
                      />
                    ) : null}
                  </button>
                )
              })}
              {active && shown ? (
                <div
                  id={`${uid}-card`}
                  role="tooltip"
                  className="pointer-events-none absolute top-full z-10 mt-2 grid w-64 gap-1.5 rounded-panel border border-line bg-surface p-3 text-xs shadow-floating"
                  style={{
                    left: `clamp(0px, calc(${((shown.day + 0.5) / service.days.length) * 100}% - 128px), calc(100% - 256px))`,
                  }}
                >
                  <span className="flex items-center justify-between gap-2">
                    <span className="font-medium text-ink">
                      {dayName.format(parse(active.date))}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span
                        className={cn('size-2 rounded-full', statusFill[active.status])}
                        aria-hidden="true"
                      />
                      {statusWord[active.status]}
                    </span>
                  </span>
                  {active.uptime !== undefined ? (
                    <span className="text-ink-2 tabular-nums">
                      {percent.format(active.uptime)} % uptime
                    </span>
                  ) : null}
                  {(active.incidents ?? []).map((incident) => (
                    <span
                      key={incident.title}
                      className="grid gap-0.5 border-t border-line-soft pt-1.5"
                    >
                      <span className="text-ink">{incident.title}</span>
                      <span className="text-ink-2">
                        {incident.status}
                        {incident.minutes !== undefined ? ` · ${incident.minutes} min` : ''}
                      </span>
                    </span>
                  ))}
                  {!active.incidents?.length && active.status === 'operational' ? (
                    <span className="text-ink-2">No incidents.</span>
                  ) : null}
                </div>
              ) : null}
            </div>
            <div className="flex justify-between text-[11px] text-ink-2" aria-hidden="true">
              <span>{service.days.length} days ago</span>
              <span>Today</span>
            </div>
          </div>
        )
      })}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-ink-2">
        {statuses.map((status) => (
          <span key={status} className="inline-flex items-center gap-1.5">
            <span
              className={cn('h-3 w-1.5 rounded-[2px]', statusFill[status])}
              aria-hidden="true"
            />
            {statusWord[status]}
          </span>
        ))}
        <span className="inline-flex items-center gap-1.5">
          <span className="size-1 rounded-full bg-ink" aria-hidden="true" />
          Incident
        </span>
      </div>
    </section>
  )
}

export default StatusTimeline
