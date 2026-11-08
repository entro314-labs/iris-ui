'use client'

import { ArrowUp } from 'lucide-react'
import { useMemo, useRef, useState } from 'react'
import type { CSSProperties, KeyboardEvent, ReactNode } from 'react'

import { cn } from '@/lib/utils'
import { ColumnResizer } from '@/registry/components/sortable-data-table/sortable-data-table'

export interface DataGridColumn<T> {
  key: string
  label: string
  /** A short note after the label, such as the column's type. */
  hint?: string
  /** Width in pixels. */
  width?: number
  /** The narrowest a resize can make the column, in pixels. */
  minWidth?: number
  /** Keeps the column in place while the grid scrolls sideways. Pinned columns come first. */
  pinned?: boolean
  sortable?: boolean
  /** Right-aligns the column with tabular numerals, and sorts and edits it as a number. */
  numeric?: boolean
  /** Lets the cell be edited: Enter, F2, a double click or typing starts, Enter keeps, Escape drops. */
  editable?: boolean
  /** Draws the cell; the raw value is used by default. */
  render?: (row: T) => ReactNode
}

export interface DataGridSort {
  key: string
  direction: 'asc' | 'desc'
}

export interface DataGridProps<T extends Record<string, unknown>> {
  rows: T[]
  columns: Array<DataGridColumn<T>>
  rowKey: keyof T | ((row: T) => string)
  /** Names the grid for screen readers. */
  label: string
  /** Height of every row in pixels. Rows are virtualized, so they share one height. */
  rowHeight?: number
  /** Height of the scrolling area in pixels, header included. */
  height?: number
  defaultSort?: DataGridSort
  onSortChange?: (sort: DataGridSort) => void
  /** Called when an edit is kept, with the text turned into a number for numeric columns. */
  onCellChange?: (rowKey: string, columnKey: string, value: string | number) => void
  /** Rows rendered beyond each edge of the view, so a fast scroll never shows a gap. */
  overscan?: number
  className?: string
}

const HEADER = 40
const DEFAULT_WIDTH = 160
const DEFAULT_MIN = 72
const collator = new Intl.Collator('en', { numeric: true, sensitivity: 'base' })

function text(value: unknown): string {
  if (value == null) return ''
  if (typeof value === 'string') return value
  if (typeof value === 'number' || typeof value === 'boolean' || typeof value === 'bigint')
    return String(value)
  if (value instanceof Date) return value.toLocaleString()
  return JSON.stringify(value) ?? ''
}

function compare(a: unknown, b: unknown) {
  if (typeof a === 'number' && typeof b === 'number') return a - b
  if (a instanceof Date && b instanceof Date) return a.getTime() - b.getTime()
  return collator.compare(text(a), text(b))
}

/**
 * The rows to render for a scroll position: the ones in view plus `overscan` on each side. Shared
 * by DataGrid and LogStream, so both window their rows the same way.
 */
export function virtualRange(
  count: number,
  rowHeight: number,
  scrollTop: number,
  viewport: number,
  overscan: number,
): { first: number; last: number } {
  const top = Math.max(0, scrollTop)
  return {
    first: Math.max(0, Math.floor(top / rowHeight) - overscan),
    last: Math.min(count - 1, Math.ceil((top + viewport) / rowHeight) + overscan),
  }
}

interface Active {
  row: number
  column: number
}

/**
 * A spreadsheet-like grid for long lists: only the rows in view are rendered, so thousands scroll
 * smoothly. Leading columns can be pinned while the rest scroll sideways, columns sort and resize,
 * and editable cells take typing in place. One cell is the tab stop; the arrow keys move between
 * cells. For a short table with animated sorting and row selection, use SortableDataTable.
 */
export function DataGrid<T extends Record<string, unknown>>({
  rows,
  columns,
  rowKey,
  label,
  rowHeight = 36,
  height = 420,
  defaultSort,
  onSortChange,
  onCellChange,
  overscan = 6,
  className,
}: DataGridProps<T>) {
  const scroller = useRef<HTMLDivElement>(null)
  const [scrollTop, setScrollTop] = useState(0)
  const [sort, setSort] = useState<DataGridSort | undefined>(defaultSort)
  const [widths, setWidths] = useState<Record<string, number>>({})
  const [active, setActive] = useState<Active>({ row: 0, column: 0 })
  const [editing, setEditing] = useState<{ draft: string } | null>(null)
  // Set once an edit is kept or dropped, so the blur that follows when the editor closes does not keep it again.
  const settled = useRef(false)
  const startEditing = (draft: string) => {
    settled.current = false
    setEditing({ draft })
  }

  const keyOf = (row: T) => String(typeof rowKey === 'function' ? rowKey(row) : row[rowKey])
  const sorted = useMemo(() => {
    if (!sort) return rows
    const factor = sort.direction === 'asc' ? 1 : -1
    return rows.toSorted((a, b) => factor * compare(a[sort.key], b[sort.key]))
  }, [rows, sort])

  const widthOf = (column: DataGridColumn<T>) => widths[column.key] ?? column.width ?? DEFAULT_WIDTH
  const template = columns.map((column) => `${widthOf(column)}px`).join(' ')
  const total = columns.reduce((sum, column) => sum + widthOf(column), 0)
  // Pinned columns stick at the sum of the pinned widths before them.
  const offsets = columns.reduce<number[]>((list, column, index) => {
    const before = index === 0 ? 0 : (list[index - 1] ?? 0) + widthOf(columns[index - 1]!)
    list.push(before)
    return list
  }, [])
  const lastPinned = columns.reduce((last, column, index) => (column.pinned ? index : last), -1)

  // The window of rows to render, plus the active row so focus survives a scroll away from it.
  const { first, last } = virtualRange(
    sorted.length,
    rowHeight,
    scrollTop - HEADER,
    height,
    overscan,
  )
  const indices = Array.from({ length: Math.max(0, last - first + 1) }, (_, i) => first + i)
  if (active.row < sorted.length && (active.row < first || active.row > last))
    indices.push(active.row)

  const cellId = (row: number, column: number) => `cell-${row}-${column}`
  const focusCell = (next: Active) => {
    const row = Math.min(Math.max(0, next.row), sorted.length - 1)
    const column = Math.min(Math.max(0, next.column), columns.length - 1)
    setActive({ row, column })
    setEditing(null)
    const node = scroller.current
    if (!node) return
    // Bring the row into view under the sticky header before focusing it.
    const top = HEADER + row * rowHeight
    if (top - HEADER < node.scrollTop) node.scrollTop = top - HEADER
    else if (top + rowHeight > node.scrollTop + node.clientHeight)
      node.scrollTop = top + rowHeight - node.clientHeight
    requestAnimationFrame(() => {
      const cell = node.querySelector<HTMLElement>(`[data-cell="${cellId(row, column)}"]`)
      cell?.focus({ preventScroll: true })
      // Sideways, keep the cell clear of the pinned columns.
      if (cell && !columns[column]?.pinned) {
        const pinnedWidth =
          lastPinned >= 0 ? (offsets[lastPinned] ?? 0) + widthOf(columns[lastPinned]!) : 0
        const left = (offsets[column] ?? 0) - pinnedWidth
        const right = (offsets[column] ?? 0) + widthOf(columns[column]!) - node.clientWidth
        if (node.scrollLeft > left) node.scrollLeft = left
        else if (node.scrollLeft < right) node.scrollLeft = right
      }
    })
  }

  const commit = (row: T, column: DataGridColumn<T>, draft: string) => {
    if (settled.current) return
    settled.current = true
    setEditing(null)
    if (!onCellChange) return
    if (column.numeric) {
      const number = Number(draft.replace(',', '.'))
      if (draft.trim() !== '' && Number.isFinite(number))
        onCellChange(keyOf(row), column.key, number)
      return
    }
    onCellChange(keyOf(row), column.key, draft)
  }

  const onCellKeyDown = (
    event: KeyboardEvent<HTMLDivElement>,
    row: T,
    column: DataGridColumn<T>,
  ) => {
    if (editing) return
    const page = Math.max(1, Math.floor((height - HEADER) / rowHeight) - 1)
    const moves: Record<string, Active> = {
      ArrowDown: { row: active.row + 1, column: active.column },
      ArrowUp: { row: active.row - 1, column: active.column },
      ArrowRight: { row: active.row, column: active.column + 1 },
      ArrowLeft: { row: active.row, column: active.column - 1 },
      PageDown: { row: active.row + page, column: active.column },
      PageUp: { row: active.row - page, column: active.column },
      Home: event.ctrlKey || event.metaKey ? { row: 0, column: 0 } : { row: active.row, column: 0 },
      End:
        event.ctrlKey || event.metaKey
          ? { row: sorted.length - 1, column: columns.length - 1 }
          : { row: active.row, column: columns.length - 1 },
    }
    const move = moves[event.key]
    if (move) {
      event.preventDefault()
      focusCell(move)
      return
    }
    if (!column.editable || !onCellChange) return
    if (event.key === 'Enter' || event.key === 'F2') {
      event.preventDefault()
      startEditing(text(row[column.key]))
    } else if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
      // Typing on a cell replaces its value, as in a spreadsheet.
      event.preventDefault()
      startEditing(event.key)
    }
  }

  const sortBy = (column: DataGridColumn<T>) => {
    const next: DataGridSort = {
      key: column.key,
      direction: sort?.key === column.key && sort.direction === 'asc' ? 'desc' : 'asc',
    }
    setSort(next)
    onSortChange?.(next)
  }

  const pinnedStyle = (index: number): CSSProperties | undefined =>
    columns[index]?.pinned ? { position: 'sticky', left: offsets[index], zIndex: 1 } : undefined

  // A rounded tray: the sticky head sits on it, the rows on a card inside it.
  return (
    <div className={cn('min-w-0 rounded-window bg-canvas px-1 pb-1', className)}>
      <div
        ref={scroller}
        role="grid"
        aria-label={label}
        aria-rowcount={sorted.length + 1}
        aria-colcount={columns.length}
        aria-readonly={onCellChange ? undefined : true}
        className="relative overflow-auto overscroll-contain rounded-card font-body text-sm text-ink"
        style={{ height }}
        onScroll={(event) => setScrollTop(event.currentTarget.scrollTop)}
      >
        <div
          role="row"
          aria-rowindex={1}
          className="sticky top-0 z-2 grid bg-canvas"
          style={{ gridTemplateColumns: template, width: total, minWidth: '100%', height: HEADER }}
        >
          {columns.map((column, index) => {
            const isSorted = sort?.key === column.key
            const sortable = column.sortable !== false
            return (
              <div
                key={column.key}
                role="columnheader"
                aria-colindex={index + 1}
                aria-sort={
                  sortable
                    ? isSorted
                      ? sort.direction === 'asc'
                        ? 'ascending'
                        : 'descending'
                      : 'none'
                    : undefined
                }
                className={cn(
                  'relative flex min-w-0 items-center bg-canvas font-medium',
                  isSorted ? 'text-ink' : 'text-ink-2',
                  index === lastPinned && 'border-r border-line',
                )}
                style={pinnedStyle(index)}
              >
                {sortable ? (
                  <button
                    type="button"
                    onClick={() => sortBy(column)}
                    className={cn(
                      'group/sort flex h-full w-full min-w-0 cursor-pointer items-center gap-1.5 border-0 bg-transparent px-3 text-left font-medium text-inherit transition-[color] duration-fast ease-standard [--focus-outline-offset:-2px] hover:text-ink motion-reduce:transition-none',
                      column.numeric && 'flex-row-reverse',
                    )}
                  >
                    <span className="truncate">{column.label}</span>
                    {column.hint ? (
                      <span className="flex-none font-mono text-caption font-normal text-ink-2">
                        {column.hint}
                      </span>
                    ) : null}
                    <ArrowUp
                      size={14}
                      strokeWidth={2}
                      aria-hidden="true"
                      className={cn(
                        'flex-none transition-[opacity,rotate] duration-fast ease-standard motion-reduce:transition-none',
                        isSorted ? 'opacity-100' : 'opacity-0 group-hover/sort:opacity-40',
                        isSorted && sort.direction === 'desc' && 'rotate-180',
                      )}
                    />
                  </button>
                ) : (
                  <span className={cn('truncate px-3', column.numeric && 'ml-auto')}>
                    {column.label}
                  </span>
                )}
                <ColumnResizer
                  label={column.label}
                  value={widthOf(column)}
                  min={column.minWidth ?? DEFAULT_MIN}
                  max={2000}
                  onResize={(px) =>
                    setWidths((current) => ({
                      ...current,
                      [column.key]: Math.max(
                        column.minWidth ?? DEFAULT_MIN,
                        (current[column.key] ?? column.width ?? DEFAULT_WIDTH) + px,
                      ),
                    }))
                  }
                />
              </div>
            )
          })}
        </div>
        {/* Clipped, not hidden, so the pinned cells still stick to the scroller. */}
        <div
          role="rowgroup"
          className="relative overflow-clip rounded-card bg-surface"
          style={{
            height: sorted.length ? sorted.length * rowHeight : undefined,
            // The card runs to the foot of the scroller even when the rows end sooner.
            minHeight: `calc(100% - ${HEADER}px)`,
            width: total,
            minWidth: '100%',
          }}
        >
          {sorted.length === 0 ? (
            <p className="m-0 px-3 py-6 text-ink-2">No rows to show.</p>
          ) : null}
          {indices.map((index) => {
            const row = sorted[index]
            if (!row) return null
            return (
              <div
                key={keyOf(row)}
                role="row"
                aria-rowindex={index + 2}
                className={cn(
                  'group/row absolute left-0 grid',
                  index < sorted.length - 1 && 'border-b border-line-soft',
                )}
                style={{
                  top: index * rowHeight,
                  height: rowHeight,
                  gridTemplateColumns: template,
                  width: total,
                  minWidth: '100%',
                }}
              >
                {columns.map((column, columnIndex) => {
                  const isActive = active.row === index && active.column === columnIndex
                  const isEditing = isActive && editing !== null
                  return (
                    <div
                      key={column.key}
                      role="gridcell"
                      aria-colindex={columnIndex + 1}
                      data-cell={cellId(index, columnIndex)}
                      tabIndex={isActive && !isEditing ? 0 : -1}
                      className={cn(
                        'flex min-w-0 items-center bg-surface px-3 outline-none group-hover/row:bg-[color-mix(in_oklab,var(--hover)_60%,var(--surface))]',
                        column.numeric && 'justify-end tabular-nums',
                        columnIndex === lastPinned && 'border-r border-line',
                        // The active cell carries an inset ring instead of the page's focus outline, so it never spills over its neighbours.
                        '[--focus-outline-width:0px] focus-visible:shadow-[inset_0_0_0_2px_var(--focus-outline)]',
                      )}
                      style={pinnedStyle(columnIndex)}
                      onFocus={() => {
                        if (!isActive) setActive({ row: index, column: columnIndex })
                      }}
                      onClick={() => setActive({ row: index, column: columnIndex })}
                      onDoubleClick={() => {
                        if (column.editable && onCellChange) startEditing(text(row[column.key]))
                      }}
                      onKeyDown={(event) => onCellKeyDown(event, row, column)}
                    >
                      {isEditing ? (
                        <input
                          // The editor opens where the person asked for it.
                          // oxlint-disable-next-line jsx-a11y/no-autofocus
                          autoFocus
                          aria-label={`${column.label}, ${text(row[columns[0]?.key ?? ''])}`}
                          inputMode={column.numeric ? 'decimal' : undefined}
                          value={editing.draft}
                          onChange={(event) => setEditing({ draft: event.target.value })}
                          onBlur={() => commit(row, column, editing.draft)}
                          onKeyDown={(event) => {
                            if (event.key === 'Enter') {
                              event.preventDefault()
                              commit(row, column, editing.draft)
                              focusCell({ row: index, column: columnIndex })
                            } else if (event.key === 'Escape') {
                              event.preventDefault()
                              settled.current = true
                              setEditing(null)
                              focusCell({ row: index, column: columnIndex })
                            } else if (event.key === 'Tab') {
                              event.preventDefault()
                              commit(row, column, editing.draft)
                              focusCell({
                                row: index,
                                column: columnIndex + (event.shiftKey ? -1 : 1),
                              })
                            }
                          }}
                          className={cn(
                            '-mx-1.5 h-[calc(100%-6px)] w-[calc(100%+12px)] min-w-0 rounded-chip border border-line-strong bg-surface px-1.5 text-sm text-ink outline-none',
                            column.numeric && 'text-right tabular-nums',
                          )}
                        />
                      ) : (
                        <span className="min-w-0 truncate">
                          {column.render ? column.render(row) : text(row[column.key])}
                        </span>
                      )}
                    </div>
                  )
                })}
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

export default DataGrid
