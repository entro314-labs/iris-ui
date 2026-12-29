'use client'

import { ChevronDown, Download } from 'lucide-react'
import { Fragment, useEffect, useId, useRef, useState } from 'react'
import type { ReactNode } from 'react'

import { authErrorMessage } from '@/lib/auth-flow'
import { cn } from '@/lib/utils'
import { AccountSection } from '@/registry/components/account-section/account-section'
import { Alert } from '@/registry/components/alert/alert'
import { Button } from '@/registry/components/button/button'
import { CopyButton } from '@/registry/components/copy-button/copy-button'
import { DateRangePicker } from '@/registry/components/date-range-picker/date-range-picker'
import type { DateRange } from '@/registry/components/date-range-picker/date-range-picker'
import { EmptyState } from '@/registry/components/empty-state/empty-state'
import { MiddleTruncation } from '@/registry/components/middle-truncation/middle-truncation'
import { SearchField } from '@/registry/components/search-field/search-field'
import { Select } from '@/registry/components/select/select'
import { Skeleton } from '@/registry/components/skeleton/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeading,
  TableRow,
} from '@/registry/components/table/table'

/** A flat value an entry's payload holds. */
export type AuditLogValue = string | number | boolean | null

/**
 * One entry of the log. Leave out what the reader may not see or what was never recorded: the block
 * draws an absent field as absent, and never as an empty value.
 */
export interface AuditLogEntry {
  id: string
  /** When it happened: a `Date`, or an ISO 8601 string. */
  occurredAt: Date | string
  /** What happened: a `value` of `eventTypes`, or a type of your own, shown as it is. */
  type: string
  /**
   * Who acted, as seen from the person the entry is about: themselves, someone else, or nobody
   * signed in (provisioning, server code). Leave it out when the log does not record who acted.
   */
  actor?: 'self' | 'other' | null
  /** The one who acted, by id, when the reader may know it. */
  actorId?: string
  /** Their name or address, when the data names them. */
  actorName?: string
  /** Someone acting in the actor's place, such as an administrator impersonating them. */
  impersonatorId?: string
  /** An automated agent the request came from. */
  agentId?: string
  /** The person the entry is about. */
  user?: { id: string; name?: string }
  /** The organization the entry is about. */
  organization?: { id: string; name?: string }
  ipAddress?: string
  userAgent?: string
  /** What the event carried, as flat keys and values. */
  payload?: Record<string, AuditLogValue>
  /** The server shortened the payload to keep it within its size. */
  truncated?: boolean
}

/** A kind of event the log can be narrowed to, and how it reads. */
export interface AuditLogEventType {
  value: string
  label: string
}

/** What a reading of the log asks for. Absent keys do not narrow it. */
export interface AuditLogQuery {
  type?: string
  /** What the person searched for, with `searchOnServer`. */
  search?: string
  /** The first instant included. */
  from?: Date
  /** The last instant included. */
  to?: Date
  /** The `nextCursor` of the page before, for the entries before it. */
  cursor?: string
}

/** A page of entries, newest first. */
export interface AuditLogPage {
  entries: AuditLogEntry[]
  /** Where earlier entries start; `null` or left out when there are none. */
  nextCursor?: string | null
}

export type AuditLogExportFormat = 'csv' | 'json'

/** Every word the block draws or announces. */
export interface AuditLogLabels {
  title: string
  intro: string
  /** A handler failed without a message of its own. */
  failed: string
  retry: string
  eventFilter: string
  allEvents: string
  dates: string
  datesPlaceholder: string
  search: string
  searchPlaceholder: string
  /** Under the search field: what it searches. */
  searchHint: (loaded: number) => string
  clearFilters: string
  exportAs: (format: string) => string
  /** `onExport` failed without a message of its own. */
  exportFailed: string
  /** The table's caption, read by screen readers. */
  caption: string
  /** The time column's heading, with the time zone the times are in. */
  time: (zone: string) => string
  event: string
  actor: string
  about: string
  source: string
  /** The narrow layout's two columns. */
  entry: string
  by: string
  details: string
  showDetails: (event: string, time: string) => string
  self: string
  other: string
  nobody: string
  /** A cell with nothing the reader may see, for screen readers. */
  absent: string
  entryId: string
  eventType: string
  actorId: string
  impersonator: string
  agent: string
  user: string
  organization: string
  ipAddress: string
  userAgent: string
  payload: string
  truncated: string
  copyJson: string
  loading: string
  emptyTitle: string
  emptyIntro: string
  noMatchTitle: string
  noMatchIntro: string
  shown: (shown: number, loaded: number) => string
  loadEarlier: string
  loadedEarlier: (count: number) => string
  noEarlier: string
}

export const defaultAuditLogLabels: AuditLogLabels = {
  title: 'Audit log',
  intro: 'What happened to accounts, who did it and from where, newest first.',
  failed: 'The log did not load. Try again.',
  retry: 'Try again',
  eventFilter: 'Event',
  allEvents: 'All events',
  dates: 'Dates',
  datesPlaceholder: 'Any date',
  search: 'Search the entries',
  searchPlaceholder: 'Search by actor, address or value',
  searchHint: (loaded) =>
    `Searches the ${loaded === 1 ? 'entry' : `${loaded} entries`} loaded. Load earlier ones to search further back.`,
  clearFilters: 'Clear filters',
  exportAs: (format) => `Export ${format}`,
  exportFailed: 'The log was not exported. Try again.',
  caption: 'Audit log entries, newest first',
  time: (zone) => `Time (${zone})`,
  event: 'Event',
  actor: 'Actor',
  about: 'About',
  source: 'Source',
  entry: 'Entry',
  by: 'By',
  details: 'Details',
  showDetails: (event, time) => `Details of ${event} at ${time}`,
  self: 'Themselves',
  other: 'Someone else',
  nobody: 'No one signed in',
  absent: 'None',
  entryId: 'Entry ID',
  eventType: 'Event type',
  actorId: 'Actor ID',
  impersonator: 'Acting for them',
  agent: 'Agent',
  user: 'User',
  organization: 'Organization',
  ipAddress: 'IP address',
  userAgent: 'User agent',
  payload: 'Payload',
  truncated: 'The server shortened this payload to keep it within its size.',
  copyJson: 'Copy as JSON',
  loading: 'Loading the audit log',
  emptyTitle: 'Nothing recorded yet',
  emptyIntro: 'Entries appear here as people sign in and their accounts change.',
  noMatchTitle: 'Nothing matches',
  noMatchIntro: 'No entry fits these filters. Change them or clear them.',
  shown: (shown, loaded) =>
    shown === loaded
      ? `${loaded} ${loaded === 1 ? 'entry' : 'entries'}`
      : `${shown} of ${loaded} entries loaded`,
  loadEarlier: 'Load earlier entries',
  loadedEarlier: (count) => `Loaded ${count} earlier ${count === 1 ? 'entry' : 'entries'}.`,
  noEarlier: 'No earlier entries.',
}

/**
 * The block reads the log through `onLoad`, one page at a time, newest first: again from the top
 * when a filter changes, and the entries before the last one with "Load earlier entries". The
 * search looks through the entries loaded, or goes to `onLoad` with `searchOnServer`. Handlers
 * follow `@/lib/auth-flow`: throw an `Error` to show its message.
 */
export interface AuditLogProps {
  /** Reads a page of the log for a filter. */
  onLoad: (query: AuditLogQuery) => Promise<AuditLogPage>
  /**
   * The first page of the log without a filter, when it is already read (by a route's loader, on
   * the server). The block shows it at once and asks `onLoad` only for what comes after.
   */
  initialPage?: AuditLogPage
  /**
   * Send the search to `onLoad` as `query.search`, once typing rests, and read the log again from
   * the top. Without it the search looks through the entries loaded, in the browser.
   */
  searchOnServer?: boolean
  /** Shown above the filters: the log in numbers, or a note about it. */
  summary?: ReactNode
  /** The kinds of event, and how each reads. Shows the event filter. */
  eventTypes?: AuditLogEventType[]
  /** The IANA time zone every time is shown in and the date filter counts days in. UTC by default. */
  timeZone?: string
  /** The locale dates are written in. */
  locale?: string
  /** The files the entries shown can be saved as, in the browser. None hides the buttons. */
  exportFormats?: AuditLogExportFormat[]
  /** The name of a saved file, before its extension. */
  fileName?: string
  /**
   * Take the log away yourself, for a file the server writes: the export buttons call this with the
   * filter in force and save nothing in the browser. Throw an `Error` to show its message.
   */
  onExport?: (format: AuditLogExportFormat, query: AuditLogQuery) => Promise<void>
  /** Replace any of the block's words. */
  labels?: Partial<AuditLogLabels>
  className?: string
}

const bothFormats: AuditLogExportFormat[] = ['csv', 'json']
const noTypes: AuditLogEventType[] = []

/** The parts of an instant as the clock in a time zone shows them. */
function zonedParts(at: number, timeZone: string) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: 'numeric',
    minute: 'numeric',
    second: 'numeric',
  }).formatToParts(new Date(at))
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((item) => item.type === type)?.value ?? 0)
  return Date.UTC(
    part('year'),
    part('month') - 1,
    part('day'),
    part('hour'),
    part('minute'),
    part('second'),
  )
}

/**
 * The instant a calendar day starts in a time zone (or the last millisecond of it, with `end`). The
 * picker gives days on the browser's calendar; the log counts them in the zone it shows.
 */
function dayEdge(day: Date, timeZone: string, end: boolean) {
  const wall = Date.UTC(day.getFullYear(), day.getMonth(), day.getDate() + (end ? 1 : 0))
  // The zone's offset at that wall time, read twice to land on the right side of a DST change.
  let at = wall - (zonedParts(wall, timeZone) - wall)
  at = wall - (zonedParts(at, timeZone) - at)
  return new Date(end ? at - 1 : at)
}

const timeOf = (entry: AuditLogEntry) => new Date(entry.occurredAt)

/**
 * One cell of a CSV row. Text that a spreadsheet would run as a formula (a user agent or a ban
 * reason starting with "=", "+", "-" or "@") gets a leading apostrophe, so it stays text.
 */
function csvCell(value: string | number | boolean | null | undefined) {
  if (value === null || value === undefined) return ''
  const raw = String(value)
  const text = typeof value === 'string' && /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text
}

/** An entry as it is saved: the time in ISO 8601, and only the fields it has. */
function plainEntry(entry: AuditLogEntry) {
  return { ...entry, occurredAt: timeOf(entry).toISOString() }
}

function toCsv(entries: AuditLogEntry[], label: (type: string) => string) {
  const head = [
    'id',
    'occurredAt',
    'type',
    'event',
    'actor',
    'actorId',
    'actorName',
    'impersonatorId',
    'agentId',
    'userId',
    'userName',
    'organizationId',
    'organizationName',
    'ipAddress',
    'userAgent',
    'payload',
    'truncated',
  ]
  const rows = entries.map((entry) =>
    [
      entry.id,
      timeOf(entry).toISOString(),
      entry.type,
      label(entry.type),
      entry.actor ?? '',
      entry.actorId,
      entry.actorName,
      entry.impersonatorId,
      entry.agentId,
      entry.user?.id,
      entry.user?.name,
      entry.organization?.id,
      entry.organization?.name,
      entry.ipAddress,
      entry.userAgent,
      entry.payload ? JSON.stringify(entry.payload) : undefined,
      entry.truncated ? true : undefined,
    ]
      .map(csvCell)
      .join(','),
  )
  return [head.join(','), ...rows].join('\r\n')
}

/** Saves text as a file, from the browser. */
function saveFile(name: string, content: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }))
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.click()
  URL.revokeObjectURL(url)
}

/** Every text of an entry the search looks through. */
function haystack(entry: AuditLogEntry, label: string) {
  return [
    label,
    entry.type,
    entry.actorId,
    entry.actorName,
    entry.impersonatorId,
    entry.agentId,
    entry.user?.id,
    entry.user?.name,
    entry.organization?.id,
    entry.organization?.name,
    entry.ipAddress,
    entry.userAgent,
    ...Object.entries(entry.payload ?? {}).flatMap(([key, value]) => [key, String(value)]),
  ]
    .filter((text): text is string => !!text)
    .join('\n')
    .toLowerCase()
}

/** An identifier, cut in the middle when it does not fit, in the code face. */
function Id({ children }: { children: string }) {
  return <MiddleTruncation className="font-code text-xs">{children}</MiddleTruncation>
}

/** Nothing the reader may see: a dash, read as the word. */
function Absent({ label }: { label: string }) {
  return (
    <span className="text-ink-2">
      <span aria-hidden="true">—</span>
      <span className="sr-only">{label}</span>
    </span>
  )
}

/** A row of the details: a term and what it is. Rendered only for what the entry has. */
function Fact({ term, children }: { term: string; children: ReactNode }) {
  return (
    <div className="grid min-w-0 gap-0.5 @min-[520px]/audit:grid-cols-[10rem_minmax(0,1fr)] @min-[520px]/audit:gap-3">
      <dt className="text-xs leading-body text-ink-2">{term}</dt>
      <dd className="m-0 min-w-0 text-sm leading-body break-words text-ink">{children}</dd>
    </div>
  )
}

type Status = 'loading' | 'ready' | 'error'

/** What a reading answered, and for which filter. */
type Reading =
  | { key: string; entries: AuditLogEntry[]; cursor: string | null }
  | { key: string; error: string }

const noEntries: AuditLogEntry[] = []
/** How long typing rests before a search goes to the server. */
const SEARCH_REST_MS = 250
/** Names one reading of the log. */
const readingKey = (
  type: string,
  from: number | undefined,
  to: number | undefined,
  term: string,
  attempt: number,
) => `${type}|${from ?? ''}|${to ?? ''}|${term}|${attempt}`
const firstKey = readingKey('', undefined, undefined, '', 0)
/** The event filter's value for every event: a Select cannot hold an empty one. */
const ALL = '*'

export function AuditLog({
  onLoad,
  initialPage,
  searchOnServer = false,
  summary,
  eventTypes = noTypes,
  timeZone = 'UTC',
  locale = 'en-GB',
  exportFormats = bothFormats,
  fileName = 'audit-log',
  onExport,
  labels: labelOverrides,
  className,
}: AuditLogProps) {
  const labels = { ...defaultAuditLogLabels, ...labelOverrides }
  const id = useId()
  const [type, setType] = useState('')
  const [range, setRange] = useState<DateRange | null>(null)
  const [search, setSearch] = useState('')
  /** The search as last sent to the server, with `searchOnServer`. */
  const [sent, setSent] = useState('')
  const [attempt, setAttempt] = useState(0)
  /** The last reading's answer, for the filter it was read with. */
  const [reading, setReading] = useState<Reading | null>(() =>
    initialPage
      ? { key: firstKey, entries: initialPage.entries, cursor: initialPage.nextCursor ?? null }
      : null,
  )
  /** The reading `initialPage` already answered, until another one is asked for. */
  const given = useRef(initialPage ? firstKey : null)
  const [exporting, setExporting] = useState<AuditLogExportFormat | null>(null)
  const [exportError, setExportError] = useState('')
  const [more, setMore] = useState<{ key: string; error: string; busy: boolean } | null>(null)
  const [announcement, setAnnouncement] = useState('')
  const [open, setOpen] = useState<ReadonlySet<string>>(new Set())
  // The latest handler and words, so a new function on every render does not read the log again.
  const latest = useRef({ onLoad, failed: labels.failed })
  useEffect(() => {
    latest.current = { onLoad, failed: labels.failed }
  })
  useEffect(() => {
    if (!searchOnServer) return
    const timer = setTimeout(() => setSent(search.trim()), SEARCH_REST_MS)
    return () => clearTimeout(timer)
  }, [search, searchOnServer])
  const term = searchOnServer ? sent : ''
  // Counts the readings asked for, so an answer that arrives late is not shown over a newer one.
  const asked = useRef(0)

  const query: AuditLogQuery = {
    ...(type ? { type } : {}),
    ...(term ? { search: term } : {}),
    ...(range
      ? { from: dayEdge(range.start, timeZone, false), to: dayEdge(range.end, timeZone, true) }
      : {}),
  }
  const from = query.from?.getTime()
  const to = query.to?.getTime()
  /** Names one reading: a new filter, or "Try again", is a new one. */
  const key = readingKey(type, from, to, term, attempt)
  const current = reading?.key === key ? reading : null
  const status: Status = !current ? 'loading' : 'error' in current ? 'error' : 'ready'
  const entries = current && 'entries' in current ? current.entries : noEntries
  const cursor = current && 'entries' in current ? current.cursor : null
  const moreNow = more?.key === key ? more : null

  useEffect(() => {
    if (given.current === key) return
    given.current = null
    const mine = ++asked.current
    const read = async () => {
      try {
        const page = await latest.current.onLoad({
          ...(type ? { type } : {}),
          ...(term ? { search: term } : {}),
          ...(from !== undefined ? { from: new Date(from) } : {}),
          ...(to !== undefined ? { to: new Date(to) } : {}),
        })
        if (asked.current !== mine) return
        setReading({ key, entries: page.entries, cursor: page.nextCursor ?? null })
      } catch (err) {
        if (asked.current !== mine) return
        setReading({ key, error: authErrorMessage(err, latest.current.failed) })
      }
    }
    void read()
  }, [key, type, term, from, to])

  async function loadEarlier() {
    if (!cursor || moreNow?.busy) return
    const mine = asked.current
    setMore({ key, error: '', busy: true })
    setAnnouncement('')
    try {
      const page = await latest.current.onLoad({ ...query, cursor })
      if (asked.current !== mine) return
      setReading({
        key,
        entries: [...entries, ...page.entries],
        cursor: page.nextCursor ?? null,
      })
      setMore(null)
      setAnnouncement(labels.loadedEarlier(page.entries.length))
    } catch (err) {
      if (asked.current === mine)
        setMore({ key, error: authErrorMessage(err, labels.failed), busy: false })
    }
  }

  const typeLabel = (value: string) =>
    eventTypes.find((item) => item.value === value)?.label ?? value
  const words = searchOnServer ? [] : search.trim().toLowerCase().split(/\s+/).filter(Boolean)
  const shown = words.length
    ? entries.filter((entry) => {
        const text = haystack(entry, typeLabel(entry.type))
        return words.every((word) => text.includes(word))
      })
    : entries
  const filtered = !!type || !!range || words.length > 0 || !!term

  const clock = new Intl.DateTimeFormat(locale, {
    timeZone,
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  })
  const zone = timeZone
  /** What kind of actor it was, or nothing when the log does not say. */
  const actorWords = (entry: AuditLogEntry) =>
    entry.actor === undefined
      ? undefined
      : entry.actor === 'self'
        ? labels.self
        : entry.actor === 'other'
          ? labels.other
          : labels.nobody

  async function saveAs(format: AuditLogExportFormat) {
    if (onExport) {
      setExporting(format)
      setExportError('')
      try {
        await onExport(format, query)
      } catch (err) {
        setExportError(authErrorMessage(err, labels.exportFailed))
      } finally {
        setExporting(null)
      }
      return
    }
    const stamp = new Date().toISOString().slice(0, 10)
    if (format === 'json')
      saveFile(
        `${fileName}-${stamp}.json`,
        `${JSON.stringify(shown.map(plainEntry), null, 2)}\n`,
        'application/json',
      )
    else saveFile(`${fileName}-${stamp}.csv`, `${toCsv(shown, typeLabel)}\r\n`, 'text/csv')
  }

  function toggle(entryId: string) {
    setOpen((opened) => {
      const next = new Set(opened)
      if (next.has(entryId)) next.delete(entryId)
      else next.add(entryId)
      return next
    })
  }

  /** The actor: who, when the data says; what kind of actor, always. */
  function actorCell(entry: AuditLogEntry) {
    const who = entry.actorName ?? entry.actorId
    const kind = actorWords(entry)
    if (!who && !kind) return <Absent label={labels.absent} />
    return (
      <span className="grid min-w-0 gap-0.5">
        {who ? (
          entry.actorName ? (
            <span className="wrap-break-word text-ink">{entry.actorName}</span>
          ) : (
            <Id>{who}</Id>
          )
        ) : (
          <span className="text-ink">{kind}</span>
        )}
        {who && kind && <span className="text-xs text-ink-2">{kind}</span>}
      </span>
    )
  }

  function aboutCell(entry: AuditLogEntry) {
    if (!entry.user && !entry.organization) return <Absent label={labels.absent} />
    return (
      <span className="grid min-w-0 gap-0.5">
        {entry.user &&
          (entry.user.name ? (
            <span className="wrap-break-word text-ink">{entry.user.name}</span>
          ) : (
            <Id>{entry.user.id}</Id>
          ))}
        {entry.organization &&
          (entry.organization.name ? (
            <span className="text-xs wrap-break-word text-ink-2">{entry.organization.name}</span>
          ) : (
            <span className="text-ink-2">
              <Id>{entry.organization.id}</Id>
            </span>
          ))}
      </span>
    )
  }

  function details(entry: AuditLogEntry) {
    const payload = Object.entries(entry.payload ?? {})
    return (
      <div className="grid gap-4 py-2">
        <dl className="m-0 grid gap-2">
          <Fact term={labels.time(zone)}>
            <span className="tabular-nums">{clock.format(timeOf(entry))}</span>
            <span className="block font-code text-xs text-ink-2">
              {timeOf(entry).toISOString()}
            </span>
          </Fact>
          <Fact term={labels.eventType}>
            <span className="font-code text-xs">{entry.type}</span>
          </Fact>
          <Fact term={labels.entryId}>
            <span className="font-code text-xs">{entry.id}</span>
          </Fact>
          {(entry.actorName || actorWords(entry)) && (
            <Fact term={labels.actor}>
              {entry.actorName && <span className="block">{entry.actorName}</span>}
              <span className={entry.actorName ? 'text-xs text-ink-2' : undefined}>
                {actorWords(entry)}
              </span>
            </Fact>
          )}
          {entry.actorId && (
            <Fact term={labels.actorId}>
              <span className="font-code text-xs">{entry.actorId}</span>
            </Fact>
          )}
          {entry.impersonatorId && (
            <Fact term={labels.impersonator}>
              <span className="font-code text-xs">{entry.impersonatorId}</span>
            </Fact>
          )}
          {entry.agentId && (
            <Fact term={labels.agent}>
              <span className="font-code text-xs">{entry.agentId}</span>
            </Fact>
          )}
          {entry.user && (
            <Fact term={labels.user}>
              {entry.user.name && <span className="block">{entry.user.name}</span>}
              <span className="font-code text-xs">{entry.user.id}</span>
            </Fact>
          )}
          {entry.organization && (
            <Fact term={labels.organization}>
              {entry.organization.name && <span className="block">{entry.organization.name}</span>}
              <span className="font-code text-xs">{entry.organization.id}</span>
            </Fact>
          )}
          {entry.ipAddress && (
            <Fact term={labels.ipAddress}>
              <span className="font-code text-xs">{entry.ipAddress}</span>
            </Fact>
          )}
          {entry.userAgent && (
            <Fact term={labels.userAgent}>
              <span className="font-code text-xs">{entry.userAgent}</span>
            </Fact>
          )}
        </dl>
        {(payload.length > 0 || entry.truncated) && (
          <div className="grid gap-2">
            <h4 className="m-0 text-label leading-body font-medium text-ink">{labels.payload}</h4>
            {payload.length > 0 && (
              <dl className="m-0 grid gap-2 rounded-control bg-inset p-3">
                {payload.map(([name, value]) => (
                  <Fact key={name} term={name}>
                    <span className="font-code text-xs">
                      {value === null ? 'null' : String(value)}
                    </span>
                  </Fact>
                ))}
              </dl>
            )}
            {entry.truncated && (
              <p className="m-0 text-xs leading-body text-ink-2">{labels.truncated}</p>
            )}
          </div>
        )}
        <div>
          <CopyButton value={JSON.stringify(plainEntry(entry), null, 2)} label={labels.copyJson} />
        </div>
      </div>
    )
  }

  return (
    <div
      className={cn(
        '@container/audit grid w-full min-w-0 font-body tracking-body text-ink',
        className,
      )}
    >
      <AccountSection title={labels.title} intro={labels.intro}>
        {summary}
        <div className="grid gap-2">
          <div className="grid gap-2 @min-[560px]/audit:flex @min-[560px]/audit:flex-wrap @min-[560px]/audit:items-center">
            {eventTypes.length > 0 && (
              <div className="min-w-0 @min-[560px]/audit:w-56">
                <Select
                  label={labels.eventFilter}
                  labelHidden
                  size="sm"
                  options={[{ value: ALL, label: labels.allEvents }, ...eventTypes]}
                  value={type || ALL}
                  onValueChange={(value) => setType(value === ALL ? '' : value)}
                />
              </div>
            )}
            <DateRangePicker
              label={labels.dates}
              placeholder={labels.datesPlaceholder}
              value={range}
              onChange={setRange}
              locale={locale}
            />
            <div className="min-w-0 @min-[560px]/audit:flex-[1_1_16rem]">
              <SearchField
                label={labels.search}
                labelHidden
                size="sm"
                placeholder={labels.searchPlaceholder}
                value={search}
                onValueChange={setSearch}
                aria-describedby={
                  !searchOnServer && status === 'ready' && entries.length > 0
                    ? `${id}-search-hint`
                    : undefined
                }
              />
            </div>
          </div>
          {!searchOnServer && status === 'ready' && entries.length > 0 && (
            <p id={`${id}-search-hint`} className="m-0 text-xs leading-body text-ink-2">
              {labels.searchHint(entries.length)}
            </p>
          )}
        </div>

        <div className="flex min-h-control-sm flex-wrap items-center gap-2">
          <p
            className="m-0 mr-auto text-sm leading-body text-ink-2 tabular-nums @max-[560px]/audit:basis-full"
            aria-live="polite"
          >
            {status === 'ready' ? labels.shown(shown.length, entries.length) : ''}
          </p>
          {filtered && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                setType('')
                setRange(null)
                setSearch('')
                setSent('')
              }}
            >
              {labels.clearFilters}
            </Button>
          )}
          {exportFormats.map((format) => (
            <Button
              key={format}
              type="button"
              variant="secondary"
              size="sm"
              loading={exporting === format}
              disabled={
                onExport
                  ? exporting !== null && exporting !== format
                  : status !== 'ready' || shown.length === 0
              }
              onClick={() => {
                void saveAs(format)
              }}
            >
              <Download size={14} strokeWidth={1.75} aria-hidden="true" />
              {labels.exportAs(format.toUpperCase())}
            </Button>
          ))}
        </div>

        {exportError && (
          <p role="alert" className="m-0 text-sm leading-body text-red">
            {exportError}
          </p>
        )}

        {status === 'loading' && <Skeleton label={labels.loading} lines={6} />}

        {status === 'error' && (
          <Alert tone="danger" title={current && 'error' in current ? current.error : ''}>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              className="mt-2"
              onClick={() => setAttempt((count) => count + 1)}
            >
              {labels.retry}
            </Button>
          </Alert>
        )}

        {status === 'ready' && shown.length === 0 && (
          <EmptyState
            title={filtered ? labels.noMatchTitle : labels.emptyTitle}
            description={filtered ? labels.noMatchIntro : labels.emptyIntro}
          />
        )}

        {status === 'ready' && shown.length > 0 && (
          <Table framed density="compact" caption={labels.caption} captionHidden>
            <TableHead>
              <TableRow>
                <TableHeading className="hidden @min-[720px]/audit:table-cell" width="auto">
                  {labels.time(zone)}
                </TableHeading>
                <TableHeading className="hidden @min-[720px]/audit:table-cell">
                  {labels.event}
                </TableHeading>
                <TableHeading className="hidden @min-[720px]/audit:table-cell">
                  {labels.actor}
                </TableHeading>
                <TableHeading className="hidden @min-[720px]/audit:table-cell">
                  {labels.about}
                </TableHeading>
                <TableHeading className="hidden @min-[720px]/audit:table-cell">
                  {labels.source}
                </TableHeading>
                <TableHeading className="@min-[720px]/audit:hidden">
                  {labels.entry} · {zone}
                </TableHeading>
                <TableHeading className="@min-[720px]/audit:hidden">{labels.by}</TableHeading>
                <TableHeading width="auto" className="px-2">
                  <span className="sr-only">{labels.details}</span>
                </TableHeading>
              </TableRow>
            </TableHead>
            <TableBody>
              {shown.map((entry) => {
                const time = clock.format(timeOf(entry))
                const event = typeLabel(entry.type)
                const expanded = open.has(entry.id)
                const panel = `${id}-${entry.id}`
                const eventCell = (
                  <span
                    className={cn(
                      'font-medium',
                      event === entry.type && 'font-code text-xs font-normal',
                    )}
                  >
                    {event}
                  </span>
                )
                return (
                  <Fragment key={entry.id}>
                    <TableRow>
                      <TableCell
                        width="auto"
                        className="hidden text-xs text-ink-2 tabular-nums @min-[720px]/audit:table-cell"
                      >
                        <time dateTime={timeOf(entry).toISOString()}>{time}</time>
                      </TableCell>
                      <TableCell className="hidden @min-[720px]/audit:table-cell">
                        {eventCell}
                      </TableCell>
                      <TableCell className="hidden max-w-48 @min-[720px]/audit:table-cell">
                        {actorCell(entry)}
                      </TableCell>
                      <TableCell className="hidden max-w-48 @min-[720px]/audit:table-cell">
                        {aboutCell(entry)}
                      </TableCell>
                      <TableCell className="hidden max-w-56 @min-[720px]/audit:table-cell">
                        {entry.ipAddress || entry.userAgent ? (
                          <span className="grid min-w-0 gap-0.5">
                            {entry.ipAddress ? (
                              <span className="font-code text-xs text-ink">{entry.ipAddress}</span>
                            ) : (
                              <Absent label={labels.absent} />
                            )}
                            {entry.userAgent && (
                              <span className="truncate text-xs text-ink-2" title={entry.userAgent}>
                                {entry.userAgent}
                              </span>
                            )}
                          </span>
                        ) : (
                          <Absent label={labels.absent} />
                        )}
                      </TableCell>
                      <TableCell className="py-2 @min-[720px]/audit:hidden">
                        <span className="grid min-w-0 gap-0.5">
                          <time
                            dateTime={timeOf(entry).toISOString()}
                            className="text-xs text-ink-2 tabular-nums"
                          >
                            {time}
                          </time>
                          {eventCell}
                        </span>
                      </TableCell>
                      <TableCell className="max-w-40 py-2 @min-[720px]/audit:hidden">
                        <span className="grid min-w-0 gap-0.5">
                          {actorCell(entry)}
                          {entry.ipAddress && (
                            <span className="font-code text-xs text-ink">{entry.ipAddress}</span>
                          )}
                        </span>
                      </TableCell>
                      <TableCell width="auto" className="px-2">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          aria-expanded={expanded}
                          aria-controls={expanded ? panel : undefined}
                          aria-label={labels.showDetails(event, time)}
                          onClick={() => toggle(entry.id)}
                        >
                          <ChevronDown
                            size={16}
                            strokeWidth={1.75}
                            aria-hidden="true"
                            className={cn(
                              'transition-transform duration-fast ease-standard motion-reduce:transition-none',
                              expanded && 'rotate-180',
                            )}
                          />
                        </Button>
                      </TableCell>
                    </TableRow>
                    {expanded && (
                      <TableRow>
                        <TableCell id={panel} colSpan={8} className="h-auto bg-canvas">
                          {details(entry)}
                        </TableCell>
                      </TableRow>
                    )}
                  </Fragment>
                )
              })}
            </TableBody>
          </Table>
        )}

        {status === 'ready' && entries.length > 0 && (
          <div className="grid justify-items-start gap-2">
            {cursor ? (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                loading={!!moreNow?.busy}
                onClick={() => {
                  void loadEarlier()
                }}
              >
                {labels.loadEarlier}
              </Button>
            ) : (
              <p className="m-0 text-sm leading-body text-ink-2">{labels.noEarlier}</p>
            )}
            {moreNow?.error && (
              <p role="alert" className="m-0 text-sm leading-body text-red">
                {moreNow.error}
              </p>
            )}
          </div>
        )}
        <p role="status" className="sr-only">
          {announcement}
        </p>
      </AccountSection>
    </div>
  )
}

export default AuditLog
