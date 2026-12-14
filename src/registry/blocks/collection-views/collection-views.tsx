'use client'

import { AnimatePresence, motion, useIsPresent, useReducedMotion } from 'motion/react'
import { useId, useMemo, useState } from 'react'
import type { ReactNode } from 'react'

import { motionTokens } from '@/lib/motion-tokens'
import { cn } from '@/lib/utils'
import { Avatar } from '@/registry/components/avatar/avatar'
import { ChipGroup } from '@/registry/components/chip-group/chip-group'
import { EventCalendar } from '@/registry/components/event-calendar/event-calendar'
import { KanbanBoard } from '@/registry/components/kanban-board/kanban-board'
import type {
  KanbanColumn,
  KanbanItem,
  KanbanMove,
} from '@/registry/components/kanban-board/kanban-board'
import SegmentedControl from '@/registry/components/segmented-control/segmented-control'
import { SortableDataTable } from '@/registry/components/sortable-data-table/sortable-data-table'
import type { DataColumn } from '@/registry/components/sortable-data-table/sortable-data-table'
import { StatusPill } from '@/registry/components/status-pill/status-pill'
import { ValuePill } from '@/registry/components/value-pill/value-pill'

import { collectionRecords, collectionStages, collectionTypes } from './collection-views-data'
import type { CollectionStatus, CollectionRecord, CollectionType } from './collection-views-data'

export type { CollectionRecord, CollectionStatus, CollectionType } from './collection-views-data'

export type CollectionView = 'board' | 'table' | 'list' | 'calendar' | 'gallery'

export interface CollectionViewsProps {
  title?: string
  description?: string
  /** The records. The block keeps its own copy, so a move on the board shows in every view. */
  records?: CollectionRecord[]
  /** The board's columns, in order. Each kind's statuses name the stage they sit in. */
  stages?: KanbanColumn[]
  /** The kinds of record, in filter order, each with its own statuses. */
  types?: CollectionType[]
  /** The view it opens on. */
  defaultView?: CollectionView
  onViewChange?: (view: CollectionView) => void
  /** Called with every record after one moves on the board or a new one is added there. */
  onRecordsChange?: (records: CollectionRecord[]) => void
  /** What the count says the records are, as in “9 of 15 documents”. */
  noun?: { one: string; other: string }
  className?: string
}

const views: Array<{ value: CollectionView; label: string }> = [
  { value: 'board', label: 'Board' },
  { value: 'table', label: 'Table' },
  { value: 'list', label: 'List' },
  { value: 'calendar', label: 'Calendar' },
  { value: 'gallery', label: 'Gallery' },
]
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
/** “22 Sep 2026” from `2026-09-22`. */
const formatDay = (day: string | undefined) => {
  const [year, month, date] = (day ?? '').split('-').map(Number)
  return year && month && date ? `${date} ${MONTHS[month - 1] ?? ''} ${year}` : ''
}
const standard = [...motionTokens.ease.standard] as [number, number, number, number]
// oxlint-disable-next-line typescript/consistent-type-definitions -- a type alias, so rows satisfy SortableDataTable's Record<string, unknown> constraint, which an interface (no index signature) does not
type TableRow = {
  record: CollectionRecord
  id: string
  title: string
  type: string
  status: string
  priority?: string
  owner?: string
  date?: string
}

const DEFAULT_NOUN: NonNullable<CollectionViewsProps['noun']> = {
  one: 'document',
  other: 'documents',
}

/**
 * One collection shown five ways: a board by status, a sortable table, a list, a month calendar and
 * a gallery of cards, switched with a segmented control. Type filter chips and a count stay above
 * every view. Records the filter leaves out fold or fade away while the rest close up, and are
 * inert while they go. Each kind keeps its own statuses (a spec is a draft, a decision is
 * accepted); the board groups them by stage, and moving a card to a stage gives it its kind's first
 * status there, everywhere. A kind with no status in a stage refuses the move, and kinds without
 * statuses stay off the board. The board's “New” adds a record.
 */
export function CollectionViews({
  title = 'Project documents',
  description = 'Tasks, specs, decisions and meetings of the notdocs project, as markdown files in the repository.',
  records = collectionRecords,
  stages = collectionStages,
  types = collectionTypes,
  defaultView = 'board',
  onViewChange,
  onRecordsChange,
  noun = DEFAULT_NOUN,
  className,
}: CollectionViewsProps) {
  const uid = useId()
  const reduced = useReducedMotion() ?? false
  const [view, setView] = useState<CollectionView>(defaultView)
  const [filter, setFilter] = useState<string[]>([])
  const [state, setState] = useState({ source: records, list: records })
  if (state.source !== records) setState({ source: records, list: records })
  const list = state.source === records ? state.list : records

  const typeOf = useMemo(() => new Map(types.map((type) => [type.value, type])), [types])
  const statusOf = (record: CollectionRecord): CollectionStatus | undefined =>
    typeOf.get(record.type)?.statuses?.find((status) => status.id === record.status)
  /** A kind's first status in a stage: what a card becomes when it moves there. */
  const statusIn = (type: string, stage: string) =>
    typeOf.get(type)?.statuses?.find((status) => status.stage === stage)
  const shown = (record: CollectionRecord) => filter.length === 0 || filter.includes(record.type)
  const visible = useMemo(
    () => (filter.length === 0 ? list : list.filter((record) => filter.includes(record.type))),
    [list, filter],
  )

  const commit = (next: CollectionRecord[]) => {
    setState((current) => ({ ...current, list: next }))
    onRecordsChange?.(next)
  }
  const choose = (next: string) => {
    const value = views.find((entry) => entry.value === next)?.value ?? 'board'
    setView(value)
    onViewChange?.(value)
  }

  // Records whose kind has no statuses (or with an unknown status) have no stage, so they stay off the board.
  // Memoised, because the board starts over whenever it gets a new items array.
  const { boardItems, offBoard } = useMemo(() => {
    const items: KanbanItem[] = []
    for (const record of visible) {
      const type = typeOf.get(record.type)
      const status = type?.statuses?.find((entry) => entry.id === record.status)
      if (!status) continue
      // The column names the stage; a status that says more (a spec in Draft, an Accepted decision) shows on the card.
      const stage = stages.find((entry) => entry.id === status.stage)
      const own = status.label !== stage?.label ? [{ label: status.label, tone: status.tone }] : []
      items.push({
        id: record.id,
        column: status.stage,
        title: record.title,
        badges: [
          { label: type?.label ?? record.type, tone: 'neutral' },
          ...own,
          ...(record.priority ? [record.priority] : []),
        ],
        assignee: record.owner,
      })
    }
    return { boardItems: items, offBoard: visible.length - items.length }
  }, [visible, typeOf, stages])
  const onMove = (move: KanbanMove) => {
    const byId = new Map(list.map((record) => [record.id, record]))
    const record = byId.get(move.item.id)
    const next =
      record && (move.from === move.to ? statusOf(record) : statusIn(record.type, move.to))
    // A kind with no status in that stage (a decision is never blocked) refuses: the board puts the card back and says so.
    if (!record || !next) return Promise.reject(new Error(`No status for ${move.to}`))
    const moved = move.items.flatMap((item) => {
      const entry = byId.get(item.id)
      if (!entry) return []
      return [item.id === record.id ? { ...entry, status: next.id } : entry]
    })
    const placed = new Set(moved.map((entry) => entry.id))
    commit([...moved, ...list.filter((entry) => !placed.has(entry.id))])
    return
  }
  // A new card is of the first kind that has a status in its stage.
  const onCreate = (column: string, name: string): void | Promise<never> => {
    const type = types.find((entry) => statusIn(entry.value, column))
    const status = type && statusIn(type.value, column)
    if (!type || !status) return Promise.reject(new Error('No compatible type for this stage'))
    let id: string
    do {
      id = `new-${crypto.getRandomValues(new Uint32Array(4)).join('-')}`
    } while (list.some((record) => record.id === id))
    commit([...list, { id, title: name, type: type.value, status: status.id }])
  }

  const pill = (record: CollectionRecord) => {
    const status = statusOf(record)
    return status ? (
      <StatusPill tone={status.tone ?? 'neutral'}>{status.label}</StatusPill>
    ) : (
      <span className="text-sm text-ink-3">—</span>
    )
  }
  const typeChip = (record: CollectionRecord, size = 'text-xs text-ink-3') => {
    const type = typeOf.get(record.type)
    return (
      <span className={cn('inline-flex items-center gap-1.5', size)}>
        {type?.icon}
        {type?.label ?? record.type}
      </span>
    )
  }

  const columns: Array<DataColumn<TableRow>> = [
    {
      key: 'title',
      label: 'Title',
      sortable: true,
      width: '34%',
      render: (_, row) => <span className="font-medium text-ink">{row.title}</span>,
    },
    {
      key: 'type',
      label: 'Type',
      sortable: true,
      render: (_, row) => typeChip(row.record, 'text-ink-2'),
    },
    { key: 'status', label: 'Status', sortable: true, render: (_, row) => pill(row.record) },
    {
      key: 'priority',
      label: 'Priority',
      sortable: true,
      render: (_, row) => {
        const priority = row.record.priority
        return priority ? (
          <ValuePill tone={priority.tone} className="mx-0!">
            {priority.label}
          </ValuePill>
        ) : (
          <span className="text-ink-3">—</span>
        )
      },
    },
    {
      key: 'owner',
      label: 'Owner',
      sortable: true,
      render: (_, row) =>
        row.owner ? <Owner name={row.owner} /> : <span className="text-ink-3">—</span>,
    },
    {
      key: 'date',
      label: 'Date',
      sortable: true,
      render: (_, row) => (
        <span className="text-ink-2 tabular-nums">{formatDay(row.date) || '—'}</span>
      ),
    },
  ]
  const rows: TableRow[] = visible.map((record) => ({
    record,
    id: record.id,
    title: record.title,
    type: typeOf.get(record.type)?.label ?? record.type,
    status: statusOf(record)?.label ?? '',
    priority: record.priority?.label,
    owner: record.owner,
    date: record.date,
  }))

  const total = list.length
  const count = visible.length
  const word = total === 1 ? noun.one : noun.other

  return (
    <section
      className={cn(
        '@container/views w-full min-w-0 bg-page font-body tracking-body text-ink',
        className,
      )}
      aria-labelledby={`${uid}-title`}
    >
      <div className="mx-auto grid max-w-[1180px] gap-6 px-6 py-12 @max-[680px]/views:px-4">
        <header className="grid max-w-[640px] gap-2">
          <h2
            id={`${uid}-title`}
            className="m-0 font-display text-[clamp(1.5rem,1rem+2cqi,var(--text-3xl))] leading-display font-medium tracking-display text-balance"
          >
            {title}
          </h2>
          {description && (
            <p className="m-0 text-base leading-body text-pretty text-ink-2">{description}</p>
          )}
        </header>

        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <SegmentedControl options={views} value={view} onValueChange={choose} label="View" />
          <ChipGroup
            label="Filter by type"
            multiple
            options={types.map((type) => ({ value: type.value, label: type.plural }))}
            value={filter}
            onValueChange={setFilter}
          />
          <p role="status" className="m-0 ml-auto text-sm text-ink-3 tabular-nums">
            {count === total ? `${total} ${word}` : `${count} of ${total} ${word}`}
          </p>
        </div>

        {/* Views cross-fade; the first render and reduced motion are at rest. */}
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={view}
            initial={reduced ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={
              reduced
                ? { opacity: 0, transition: { duration: 0 } }
                : {
                    opacity: 0,
                    transition: { duration: motionTokens.duration.exit, ease: standard },
                  }
            }
            transition={{
              duration: motionTokens.duration.standard,
              ease: [...motionTokens.ease.enter],
            }}
            className="min-w-0"
          >
            {view === 'board' && (
              <>
                <KanbanBoard
                  label={`${title} by status`}
                  columns={stages}
                  items={boardItems}
                  onMove={onMove}
                  onCreate={onCreate}
                />
                {offBoard > 0 && (
                  <p className="m-0 mt-3 text-xs text-ink-3">
                    {offBoard} {offBoard === 1 ? noun.one : noun.other} without a status, such as
                    meetings, are not on the board.
                  </p>
                )}
              </>
            )}
            {view === 'table' && (
              <div className="overflow-hidden rounded-card border border-line bg-surface shadow-card">
                <SortableDataTable
                  rows={rows}
                  columns={columns}
                  rowKey="id"
                  caption={title}
                  emptyMessage={`No ${noun.other} match the filter`}
                  itemName={noun}
                />
              </div>
            )}
            {view === 'list' && (
              <ul className="m-0 list-none overflow-hidden rounded-card border border-line bg-surface p-0 shadow-card [&>li:last-child>div]:border-b-0">
                {list.map((record) => (
                  <Fold key={record.id} open={shown(record)} reduced={reduced}>
                    <div className="flex min-h-12 items-center gap-3 border-b border-line-soft px-4 py-2">
                      <span className="flex-none text-ink-3">{typeOf.get(record.type)?.icon}</span>
                      <span className="min-w-0 flex-1 truncate text-sm font-medium text-ink">
                        {record.title}
                      </span>
                      <span className="hidden max-w-[280px] min-w-0 truncate text-sm text-ink-3 @min-[760px]/views:block">
                        {record.summary}
                      </span>
                      {record.owner && <Avatar name={record.owner} size="sm" className="size-6" />}
                      {pill(record)}
                      <span className="w-24 flex-none text-right text-xs text-ink-3 tabular-nums">
                        {formatDay(record.date) || 'No date'}
                      </span>
                    </div>
                  </Fold>
                ))}
              </ul>
            )}
            {view === 'calendar' && (
              <EventCalendar
                label={title}
                items={visible.map((record) => ({
                  id: record.id,
                  date: record.date,
                  title: record.title,
                  tone: statusOf(record)?.tone,
                }))}
              />
            )}
            {view === 'gallery' && (
              <ul className="relative m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(232px,1fr))] gap-3 p-0">
                <AnimatePresence initial={false} mode="popLayout">
                  {visible.map((record) => (
                    <GalleryCard key={record.id} reduced={reduced}>
                      <span className="flex items-center justify-between gap-2">
                        {typeChip(record)}
                        <span className="text-xs text-ink-3 tabular-nums">
                          {formatDay(record.date)}
                        </span>
                      </span>
                      <span className="text-base leading-snug font-medium text-pretty text-ink">
                        {record.title}
                      </span>
                      {record.summary && (
                        <span className="line-clamp-2 text-sm leading-body text-ink-2">
                          {record.summary}
                        </span>
                      )}
                      <span className="mt-auto flex items-center gap-2 pt-2">
                        {pill(record)}
                        {record.priority && (
                          <ValuePill tone={record.priority.tone} className="mx-0!">
                            {record.priority.label}
                          </ValuePill>
                        )}
                        {record.owner && (
                          <Avatar name={record.owner} size="sm" className="ml-auto size-6" />
                        )}
                      </span>
                    </GalleryCard>
                  ))}
                </AnimatePresence>
              </ul>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  )
}

function Owner({ name }: { name: string }) {
  return (
    <span className="inline-flex min-w-0 items-center gap-2">
      <Avatar name={name} size="sm" className="size-6" />
      <span className="truncate text-ink-2">{name}</span>
    </span>
  )
}

/**
 * A list row the filter can fold away: its height closes and it fades, and while closed it is
 * inert.
 */
function Fold({
  open,
  reduced,
  children,
}: {
  open: boolean
  reduced: boolean
  children: ReactNode
}) {
  return (
    <motion.li
      className="overflow-hidden"
      inert={!open}
      initial={false}
      animate={open ? { height: 'auto', opacity: 1 } : { height: 0, opacity: 0 }}
      transition={
        reduced
          ? { duration: 0 }
          : { ...motionTokens.spring.smooth, opacity: { duration: motionTokens.duration.fast } }
      }
    >
      {children}
    </motion.li>
  )
}

/**
 * A gallery card. Filtered out it fades and shrinks a touch while the others close up; it is inert
 * while it goes.
 */
function GalleryCard({ reduced, children }: { reduced: boolean; children: ReactNode }) {
  const present = useIsPresent()
  return (
    <motion.li
      layout={!reduced}
      inert={!present}
      initial={reduced ? false : { opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={
        reduced
          ? { opacity: 0, transition: { duration: 0 } }
          : {
              opacity: 0,
              scale: 0.96,
              transition: { duration: motionTokens.duration.exit, ease: standard },
            }
      }
      transition={reduced ? { duration: 0 } : motionTokens.spring.smooth}
      className="flex min-h-[176px] min-w-0 flex-col gap-2 rounded-card border border-line bg-surface p-4 shadow-card"
    >
      {children}
    </motion.li>
  )
}

export function CollectionViewsBlock() {
  return <CollectionViews />
}

export default CollectionViewsBlock
