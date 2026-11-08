'use client'

import { motion, useReducedMotion } from 'motion/react'
import { Fragment, useId, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { KeyboardEvent, PointerEvent as ReactPointerEvent } from 'react'

import { motionTokens } from '@/lib/motion-tokens'
import { useToday } from '@/lib/use-today'
import { cn } from '@/lib/utils'

export type GanttTone = 'accent' | 'green' | 'orange' | 'red' | 'neutral'
export type GanttScale = 'day' | 'week' | 'month'

export interface GanttTask {
  id: string
  name: string
  /** First day of the work. */
  start: Date
  /** Last day of the work (inclusive). */
  end: Date
  /** Tasks with the same group sit together under its heading, in the order the groups first appear. */
  group?: string
  tone?: GanttTone
  /** Share done, 0 to 1, drawn as a deeper fill from the bar's start. */
  progress?: number
}

export interface GanttMarker {
  id: string
  date: Date
  label: string
}

export interface GanttProps {
  tasks: GanttTask[]
  markers?: GanttMarker[]
  /** Column unit: days for a sprint, weeks for a quarter, months for a year. */
  scale?: GanttScale
  /**
   * Called after a bar is moved or resized by pointer or keyboard; without it the bars are
   * read-only.
   */
  onTaskChange?: (id: string, dates: { start: Date; end: Date }) => void
  /** Accessible name of the chart. */
  label?: string
  locale?: string
  className?: string
}

/* Dates are whole days counted in UTC, so daylight-saving changes never stretch or shrink a bar. */
const toDay = (date: Date) =>
  Math.round(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 864e5)
const fromDay = (day: number) => {
  const utc = new Date(day * 864e5)
  return new Date(utc.getUTCFullYear(), utc.getUTCMonth(), utc.getUTCDate())
}
const weekday = (day: number) => (day + 4) % 7 // Day 0 (1 Jan 1970) was a Thursday; 0 is Sunday.

const PX_PER_DAY: Record<GanttScale, number> = { day: 36, week: 14, month: 4 }
const ROW = 40
const GROUP_ROW = 30
const HEAD = 52

const tones: Record<GanttTone, string> = {
  accent: '[--bar:var(--accent)]',
  green: '[--bar:var(--green)]',
  orange: '[--bar:var(--orange)]',
  red: '[--bar:var(--red)]',
  neutral: '[--bar:var(--ink-3)]',
}

const NO_MARKERS: GanttMarker[] = []

type Row = { kind: 'group'; label: string } | { kind: 'task'; task: GanttTask }
interface Drag {
  id: string
  mode: 'move' | 'start' | 'end'
  x: number
  start: number
  end: number
  moved: boolean
}

/**
 * The window drawn: whole columns from a little before the earliest day to a little after the
 * latest.
 */
function windowFor(
  tasks: GanttTask[],
  markers: GanttMarker[],
  today: number | undefined,
  scale: GanttScale,
) {
  const days = [
    ...tasks.flatMap((task) => [toDay(task.start), toDay(task.end)]),
    ...markers.map((marker) => toDay(marker.date)),
    ...(today === undefined ? [] : [today]),
  ]
  // Nothing dated yet (and no client date during hydration): an empty window rather than an infinite one.
  if (days.length === 0) return { from: 0, to: 0 }
  const min = Math.min(...days)
  const max = Math.max(...days)
  if (scale === 'day') return { from: min - 3, to: max + 4 }
  if (scale === 'week') {
    const from = min - 7 - ((weekday(min) + 6) % 7) // back to a Monday
    return { from, to: max + 14 }
  }
  const first = fromDay(min)
  const last = fromDay(max)
  return {
    from: toDay(new Date(first.getFullYear(), first.getMonth() - 1, 1)),
    to: toDay(new Date(last.getFullYear(), last.getMonth() + 2, 1)),
  }
}

/**
 * A timeline of tasks as bars over days, weeks or months, with a list of names beside it, grouped
 * rows, today's line and dated markers. With `onTaskChange` a bar moves when dragged and resizes
 * from either end; with the keyboard, ← and → move it a day and Shift with them changes its end.
 */
export function Gantt({
  tasks: tasksProp,
  markers = NO_MARKERS,
  scale = 'week',
  onTaskChange,
  label = 'Timeline',
  locale = 'en-GB',
  className,
}: GanttProps) {
  const reduced = useReducedMotion()
  const statusId = useId()
  const todayDate = useToday()
  const today = todayDate ? toDay(todayDate) : undefined
  const editable = Boolean(onTaskChange)
  const px = PX_PER_DAY[scale]

  // Edits show at once and are reported up; a new `tasks` list from the parent replaces them.
  const [tasks, setTasks] = useState(tasksProp)
  const [source, setSource] = useState(tasksProp)
  if (source !== tasksProp) {
    setSource(tasksProp)
    setTasks(tasksProp)
  }
  const [drag, setDrag] = useState<Drag | null>(null)
  const [hovered, setHovered] = useState<string | null>(null)
  const [status, setStatus] = useState('')
  const scroller = useRef<HTMLDivElement>(null)

  // The window follows the tasks the parent passed (not a bar mid-drag) and only ever grows within a scale, so saving
  // an edit never shifts the columns under the pointer; a new scale starts afresh.
  const fitted = useMemo(
    () => windowFor(tasksProp, markers, today, scale),
    [tasksProp, markers, today, scale],
  )
  const [view, setView] = useState({ scale, ...fitted })
  const grown =
    view.scale !== scale
      ? { scale, ...fitted }
      : { scale, from: Math.min(view.from, fitted.from), to: Math.max(view.to, fitted.to) }
  if (grown.scale !== view.scale || grown.from !== view.from || grown.to !== view.to) setView(grown)
  const { from, to } = grown
  const width = (to - from) * px
  const x = (day: number) => (day - from) * px

  const rows = useMemo<Row[]>(() => {
    const groups = new Map<string, GanttTask[]>()
    const loose: GanttTask[] = []
    for (const task of tasks) {
      if (task.group === undefined) loose.push(task)
      else groups.set(task.group, [...(groups.get(task.group) ?? []), task])
    }
    return [
      ...loose.map((task): Row => ({ kind: 'task', task })),
      ...[...groups].flatMap(([group, list]): Row[] => [
        { kind: 'group', label: group },
        ...list.map((task): Row => ({ kind: 'task', task })),
      ]),
    ]
  }, [tasks])

  // Header: the lower tier is one cell per column unit, the upper tier names the month (or year) above it.
  const columns = useMemo(() => {
    const cells: Array<{ day: number; span: number; text: string; weekend?: boolean }> = []
    const short = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short' })
    const monthName = new Intl.DateTimeFormat(locale, { month: 'short' })
    if (scale === 'day')
      for (let day = from; day < to; day += 1)
        cells.push({
          day,
          span: 1,
          text: String(fromDay(day).getDate()),
          weekend: [0, 6].includes(weekday(day)),
        })
    else if (scale === 'week')
      for (let day = from; day < to; day += 7)
        cells.push({ day, span: 7, text: short.format(fromDay(day)) })
    else
      for (let day = from; day < to;) {
        const date = fromDay(day)
        const next = toDay(new Date(date.getFullYear(), date.getMonth() + 1, 1))
        cells.push({ day, span: next - day, text: monthName.format(date) })
        day = next
      }
    return cells
  }, [from, to, scale, locale])
  const bands = useMemo(() => {
    const out: Array<{ day: number; span: number; text: string }> = []
    const format = new Intl.DateTimeFormat(
      locale,
      scale === 'month' ? { year: 'numeric' } : { month: 'long', year: 'numeric' },
    )
    for (let day = from; day < to;) {
      const date = fromDay(day)
      const next =
        scale === 'month'
          ? toDay(new Date(date.getFullYear() + 1, 0, 1))
          : toDay(new Date(date.getFullYear(), date.getMonth() + 1, 1))
      out.push({ day, span: Math.min(next, to) - day, text: format.format(date) })
      day = next
    }
    return out
  }, [from, to, scale, locale])

  const range = useMemo(
    () => new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', year: 'numeric' }),
    [locale],
  )
  const describe = (task: GanttTask) => {
    const days = toDay(task.end) - toDay(task.start) + 1
    return `${task.name}, ${range.format(task.start)} to ${range.format(task.end)}, ${days} ${days === 1 ? 'day' : 'days'}${
      task.progress === undefined ? '' : `, ${Math.round(task.progress * 100)}% done`
    }`
  }

  // Open on today, or on the earliest bar when today is outside the window, without animating the first placement.
  const placed = useRef(false)
  const shownFrom = useRef({ from, scale })
  useLayoutEffect(() => {
    const node = scroller.current
    if (!node) return
    // Growing to the left pushes every column right; scroll by the same amount so the view stays put.
    const last = shownFrom.current
    shownFrom.current = { from, scale }
    if (placed.current && last.scale === scale && last.from !== from)
      node.scrollLeft += (last.from - from) * px
    if (placed.current || today === undefined) return
    placed.current = true
    const target =
      (today >= from && today < to) || tasksProp.length === 0
        ? today
        : Math.min(...tasksProp.map((task) => toDay(task.start)))
    node.scrollLeft = Math.max(0, x(target) - node.clientWidth / 3)
  })

  const commit = (id: string, start: number, end: number) => {
    setTasks((list) =>
      list.map((task) =>
        task.id === id ? { ...task, start: fromDay(start), end: fromDay(end) } : task,
      ),
    )
    onTaskChange?.(id, { start: fromDay(start), end: fromDay(end) })
  }

  const onPointerDown = (
    event: ReactPointerEvent<HTMLElement>,
    task: GanttTask,
    mode: Drag['mode'],
  ) => {
    if (!editable || event.button !== 0) return
    event.stopPropagation()
    event.currentTarget.setPointerCapture(event.pointerId)
    setDrag({
      id: task.id,
      mode,
      x: event.clientX,
      start: toDay(task.start),
      end: toDay(task.end),
      moved: false,
    })
  }
  const dragged = (task: GanttTask, clientX?: number) => {
    const start = toDay(task.start)
    const end = toDay(task.end)
    if (!drag || drag.id !== task.id || clientX === undefined) return { start, end }
    const delta = Math.round((clientX - drag.x) / px)
    if (drag.mode === 'move') return { start: drag.start + delta, end: drag.end + delta }
    if (drag.mode === 'start')
      return { start: Math.min(drag.start + delta, drag.end), end: drag.end }
    return { start: drag.start, end: Math.max(drag.end + delta, drag.start) }
  }
  const [pointerX, setPointerX] = useState<number | undefined>(undefined)
  const endDrag = () => {
    setDrag(null)
    setPointerX(undefined)
  }
  const onPointerMove = (event: ReactPointerEvent<HTMLElement>) => {
    if (!drag) return
    setPointerX(event.clientX)
    if (!drag.moved && Math.abs(event.clientX - drag.x) > 3) setDrag({ ...drag, moved: true })
  }
  const onPointerUp = (event: ReactPointerEvent<HTMLElement>, task: GanttTask) => {
    if (!drag || drag.id !== task.id) return
    const next = dragged(task, event.clientX)
    endDrag()
    if (next.start !== drag.start || next.end !== drag.end) {
      commit(task.id, next.start, next.end)
      setStatus(describe({ ...task, start: fromDay(next.start), end: fromDay(next.end) }))
    }
  }

  const onBarKey = (event: KeyboardEvent<HTMLElement>, task: GanttTask) => {
    if (!editable) return
    const step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0
    if (!step) return
    event.preventDefault()
    const start = toDay(task.start)
    const end = toDay(task.end)
    const next = event.shiftKey
      ? { start, end: Math.max(start, end + step) }
      : { start: start + step, end: end + step }
    if (next.start === start && next.end === end) return
    commit(task.id, next.start, next.end)
    setStatus(describe({ ...task, start: fromDay(next.start), end: fromDay(next.end) }))
  }

  const scrollTo = (task: GanttTask) => {
    const node = scroller.current
    if (!node) return
    node.scrollTo({
      left: Math.max(0, x(toDay(task.start)) - 48),
      behavior: reduced ? 'auto' : 'smooth',
    })
  }

  let rowTop = 0
  const placedRows = rows.map((row) => {
    const top = rowTop
    rowTop += row.kind === 'group' ? GROUP_ROW : ROW
    return { row, top }
  })
  const bodyHeight = rowTop

  return (
    <div
      role="group"
      aria-label={label}
      className={cn(
        'grid overflow-hidden rounded-card bg-surface text-sm text-ink shadow-card',
        'grid-cols-[minmax(120px,200px)_minmax(0,1fr)] max-[560px]:grid-cols-[minmax(0,1fr)]',
        className,
      )}
    >
      {/* Names: one row per task, aligned with the bars, and a button that brings the bar into view. */}
      <div className="border-r border-line max-[560px]:hidden">
        <div
          className="flex items-end border-b border-line bg-inset px-4 pb-2 text-xs font-medium text-ink-2"
          style={{ height: HEAD }}
        >
          Task
        </div>
        <ul className="m-0 list-none p-0">
          {placedRows.map(({ row }) =>
            row.kind === 'group' ? (
              <li
                key={`g-${row.label}`}
                className="flex items-center bg-[color-mix(in_oklab,var(--inset)_50%,transparent)] px-4 text-xs font-medium text-ink-2"
                style={{ height: GROUP_ROW }}
              >
                {row.label}
              </li>
            ) : (
              <li key={row.task.id} style={{ height: ROW }} className="border-b border-line-soft">
                <button
                  type="button"
                  onClick={() => scrollTo(row.task)}
                  onPointerEnter={() => setHovered(row.task.id)}
                  onPointerLeave={() => setHovered(null)}
                  className={cn(
                    'flex h-full w-full cursor-pointer items-center gap-2 border-0 bg-transparent px-4 text-left text-sm text-ink transition-colors duration-fast ease-standard focus-visible:-outline-offset-2 motion-reduce:transition-none',
                    hovered === row.task.id && 'bg-hover/60',
                  )}
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      'size-2 flex-none rounded-full bg-(--bar)',
                      tones[row.task.tone ?? 'accent'],
                    )}
                  />
                  <span className="truncate">{row.task.name}</span>
                </button>
              </li>
            ),
          )}
        </ul>
      </div>

      {/* The timeline scrolls sideways under a sticky two-tier header. */}
      <div ref={scroller} className="relative min-w-0 overflow-x-auto overscroll-x-contain">
        <div className="relative min-w-full" style={{ width, height: HEAD + bodyHeight }}>
          <div className="sticky top-0 z-2 border-b border-line bg-inset" style={{ height: HEAD }}>
            {bands.map((band) => (
              <div
                key={`b-${band.day}`}
                className="absolute top-0 flex h-[26px] items-center border-l border-line-soft px-2 text-xs font-medium whitespace-nowrap text-ink first:border-l-0"
                style={{ left: x(band.day), width: band.span * px }}
              >
                <span className="sticky left-2">{band.text}</span>
              </div>
            ))}
            {columns.map((cell) => (
              <div
                key={`c-${cell.day}`}
                className={cn(
                  'absolute bottom-0 flex h-[26px] items-center border-l border-line-soft text-caption whitespace-nowrap text-ink-2 tabular-nums',
                  scale === 'day' ? 'justify-center' : 'px-1.5',
                  cell.weekend && 'text-ink-3',
                  cell.day === today && 'font-semibold text-accent-ink',
                )}
                style={{ left: x(cell.day), width: cell.span * px }}
              >
                {scale === 'month' && cell.span * px < 28 ? cell.text.slice(0, 1) : cell.text}
              </div>
            ))}
          </div>

          {/* Grid: weekend shading by day, a hairline per column, group bands. */}
          <div className="absolute inset-x-0 bottom-0" style={{ top: HEAD }} aria-hidden="true">
            {columns.map((cell) => (
              <div
                key={`g-${cell.day}`}
                className={cn(
                  'absolute inset-y-0 border-l border-line-soft',
                  cell.weekend && 'bg-[color-mix(in_oklab,var(--inset)_55%,transparent)]',
                )}
                style={{ left: x(cell.day), width: cell.span * px }}
              />
            ))}
            {placedRows.map(({ row, top }) =>
              row.kind === 'group' ? (
                <div
                  key={`gb-${row.label}`}
                  className="absolute inset-x-0 bg-[color-mix(in_oklab,var(--inset)_50%,transparent)]"
                  style={{ top, height: GROUP_ROW }}
                />
              ) : (
                <div
                  key={`rb-${row.task.id}`}
                  className={cn(
                    'absolute inset-x-0 border-b border-line-soft transition-colors duration-fast motion-reduce:transition-none',
                    hovered === row.task.id && 'bg-hover/50',
                  )}
                  style={{ top, height: ROW }}
                />
              ),
            )}
          </div>

          {/* Today and markers: a line through the body and a label in the header's lower tier. */}
          {today !== undefined && today >= from && today < to ? (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute bottom-0 z-1 w-px bg-accent"
              style={{ left: x(today) + px / 2, top: HEAD - 4 }}
            >
              <span className="absolute -top-0.5 left-[-3px] size-[7px] rounded-full bg-accent" />
            </div>
          ) : null}
          {markers.map((marker) => (
            <div
              key={marker.id}
              className="pointer-events-none absolute bottom-0 z-1 border-l border-dashed border-ink-3"
              style={{ left: x(toDay(marker.date)), top: HEAD }}
            >
              <span className="absolute top-1.5 left-1.5 rounded-chip bg-surface px-1.5 py-0.5 text-caption font-medium whitespace-nowrap text-ink-2 shadow-hairline">
                {marker.label}
              </span>
            </div>
          ))}

          {/* Bars. */}
          {placedRows.map(({ row, top }, index) => {
            if (row.kind === 'group') return null
            const task = row.task
            const span = dragged(task, pointerX)
            const left = x(span.start)
            const barWidth = (span.end - span.start + 1) * px
            const active = drag?.id === task.id
            const labelInside = barWidth > task.name.length * 7 + 24
            const progress = Math.min(1, Math.max(0, task.progress ?? 0))
            return (
              <Fragment key={task.id}>
                <motion.div
                  role={editable ? 'button' : 'img'}
                  tabIndex={editable ? 0 : undefined}
                  aria-label={describe({
                    ...task,
                    start: fromDay(span.start),
                    end: fromDay(span.end),
                  })}
                  aria-roledescription={editable ? 'movable bar' : undefined}
                  aria-describedby={editable ? `${statusId}-hint` : undefined}
                  onKeyDown={(event) => onBarKey(event, task)}
                  onPointerDown={(event) => onPointerDown(event, task, 'move')}
                  onPointerMove={onPointerMove}
                  onPointerUp={(event) => onPointerUp(event, task)}
                  onPointerCancel={endDrag}
                  onPointerEnter={() => setHovered(task.id)}
                  onPointerLeave={() => setHovered(null)}
                  className={cn(
                    'group/bar absolute z-1 flex [touch-action:pan-y] items-center overflow-visible rounded-control border border-[color-mix(in_oklab,var(--bar)_40%,var(--line))] bg-[color-mix(in_oklab,var(--bar)_14%,var(--surface))] text-xs font-medium text-ink outline-offset-2 select-none',
                    editable ? 'cursor-grab' : 'cursor-default',
                    active && drag?.moved && 'z-3 cursor-grabbing shadow-raised',
                    tones[task.tone ?? 'accent'],
                  )}
                  style={{ top: HEAD + top + 7, height: ROW - 14, left, width: barWidth }}
                  initial={reduced ? false : { opacity: 0, scaleX: 0.6, originX: 0 }}
                  animate={{ opacity: 1, scaleX: 1 }}
                  transition={
                    reduced
                      ? { duration: 0 }
                      : { ...motionTokens.spring.smooth, delay: Math.min(index * 0.03, 0.3) }
                  }
                >
                  <span
                    aria-hidden="true"
                    className="absolute inset-y-0 left-0 rounded-[inherit] bg-[color-mix(in_oklab,var(--bar)_32%,var(--surface))]"
                    style={{ width: `${progress * 100}%` }}
                  />
                  <span
                    className={cn(
                      'relative truncate px-2',
                      !labelInside && 'absolute left-full ml-1.5 overflow-visible px-0 text-ink-2',
                    )}
                  >
                    {task.name}
                  </span>
                  {editable ? (
                    <>
                      <span
                        aria-hidden="true"
                        onPointerDown={(event) => onPointerDown(event, task, 'start')}
                        className="absolute inset-y-0 -left-1 w-2.5 cursor-ew-resize after:absolute after:inset-y-1.5 after:left-1 after:w-0.5 after:rounded-full after:bg-(--bar) after:opacity-0 after:transition-opacity group-hover/bar:after:opacity-60"
                      />
                      <span
                        aria-hidden="true"
                        onPointerDown={(event) => onPointerDown(event, task, 'end')}
                        className="absolute inset-y-0 -right-1 w-2.5 cursor-ew-resize after:absolute after:inset-y-1.5 after:right-1 after:w-0.5 after:rounded-full after:bg-(--bar) after:opacity-0 after:transition-opacity group-hover/bar:after:opacity-60"
                      />
                    </>
                  ) : null}
                  {active && drag?.moved ? (
                    <span className="pointer-events-none absolute -top-7 left-0 rounded-chip border border-tooltip-border bg-tooltip-bg px-1.5 py-0.5 text-caption whitespace-nowrap text-tooltip-fg tabular-nums shadow-floating">
                      {range.format(fromDay(span.start))} – {range.format(fromDay(span.end))}
                    </span>
                  ) : null}
                </motion.div>
              </Fragment>
            )
          })}
        </div>
      </div>
      {editable ? (
        <span id={`${statusId}-hint`} className="sr-only">
          Left and right arrows move it a day; with Shift they change its end.
        </span>
      ) : null}
      <span className="sr-only" role="status" aria-live="polite">
        {status}
      </span>
    </div>
  )
}

export default Gantt
