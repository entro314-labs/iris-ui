'use client'

import { ArrowUp } from 'lucide-react'
import { createContext, useContext } from 'react'
import type {
  CSSProperties,
  HTMLAttributes,
  KeyboardEvent,
  MouseEvent,
  ReactNode,
  TdHTMLAttributes,
  ThHTMLAttributes,
} from 'react'

import { cn } from '@/lib/utils'

export type TableDensity = 'compact' | 'default'
export type TableAlign = 'start' | 'center' | 'end'
export type TableSort = 'ascending' | 'descending' | 'none'

export interface TableProps extends HTMLAttributes<HTMLTableElement> {
  /** A rounded hairline frame around the table. */
  bordered?: boolean
  /** Hairlines between columns as well as rows. */
  columnBorders?: boolean
  /** Row height: 36px compact, 44px default. */
  density?: TableDensity
  /**
   * Keeps the head row in view while the table's scroll container scrolls; give that container a
   * height.
   */
  stickyHead?: boolean
  /** A caption read with the table; `captionHidden` keeps it for screen readers only. */
  caption?: ReactNode
  captionHidden?: boolean
  /** Classes for the scroll container around the table. */
  containerClassName?: string
}

interface TableOptions {
  columnBorders: boolean
  density: TableDensity
  stickyHead: boolean
}
const TableContext = createContext<TableOptions>({
  columnBorders: false,
  density: 'default',
  stickyHead: false,
})
/** Whether a row sits in the head, so its cells default to headings and skip the hover fill. */
const SectionContext = createContext<'head' | 'body' | 'foot'>('body')

/**
 * A semantic table built from parts: `TableHead`, `TableBody` and `TableFoot` hold `TableRow`s of
 * `TableHeading` and `TableCell`. It scrolls sideways inside its frame when its columns need more
 * room than they have.
 */
export function Table({
  bordered = false,
  columnBorders = false,
  density = 'default',
  stickyHead = false,
  caption,
  captionHidden = false,
  containerClassName,
  className,
  children,
  ...props
}: TableProps) {
  return (
    <TableContext.Provider value={{ columnBorders, density, stickyHead }}>
      <div
        className={cn(
          'relative w-full max-w-full overflow-auto overscroll-x-contain',
          bordered && 'rounded-card bg-surface shadow-hairline',
          containerClassName,
        )}
      >
        <table
          {...props}
          className={cn(
            'w-full border-separate border-spacing-0 text-left text-sm text-ink',
            // The frame draws the outer edge, so the last row drops its own line.
            bordered && '[&>tbody:last-child>tr:last-child>*]:border-b-0',
            // A foot draws its own top line, so the body's last row drops its line above it.
            '[&>tbody:has(+tfoot)>tr:last-child>*]:border-b-0',
            className,
          )}
        >
          {caption ? (
            <caption
              className={cn(
                'caption-top pb-3 text-left text-sm font-medium text-ink',
                bordered && 'px-4 pt-3',
                captionHidden && 'sr-only',
              )}
            >
              {caption}
            </caption>
          ) : null}
          {children}
        </table>
      </div>
    </TableContext.Provider>
  )
}

export function TableHead({ className, ...props }: HTMLAttributes<HTMLTableSectionElement>) {
  return (
    <SectionContext.Provider value="head">
      <thead {...props} className={className} />
    </SectionContext.Provider>
  )
}

export function TableBody({ className, ...props }: HTMLAttributes<HTMLTableSectionElement>) {
  return (
    <SectionContext.Provider value="body">
      <tbody {...props} className={className} />
    </SectionContext.Provider>
  )
}

export function TableFoot({ className, ...props }: HTMLAttributes<HTMLTableSectionElement>) {
  return (
    <SectionContext.Provider value="foot">
      <tfoot {...props} className={cn('font-medium', className)} />
    </SectionContext.Provider>
  )
}

export interface TableRowProps extends HTMLAttributes<HTMLTableRowElement> {
  /** Tints the row, to point at one record without selecting it. */
  highlighted?: boolean
  /** Marks the row as chosen: an accent tint and `aria-selected`. */
  selected?: boolean
}

/** A press on a control inside a row belongs to that control, not to the row. */
const fromInside = (event: MouseEvent | KeyboardEvent) =>
  event.target !== event.currentTarget &&
  event.target instanceof Element &&
  event.target.closest(
    'a, button, input, select, textarea, label, [role=button], [role=checkbox]',
  ) !== null

/**
 * A row. With `onClick` the whole row is a target: it takes focus, and Enter or Space runs it.
 * Controls inside the row keep their own clicks and keys.
 */
export function TableRow({
  highlighted = false,
  selected,
  onClick,
  onKeyDown,
  className,
  ...props
}: TableRowProps) {
  const section = useContext(SectionContext)
  const interactive = Boolean(onClick) && section === 'body'
  return (
    <tr
      {...props}
      aria-selected={selected}
      tabIndex={interactive ? 0 : props.tabIndex}
      onClick={
        onClick &&
        ((event) => {
          if (!fromInside(event)) onClick(event)
        })
      }
      onKeyDown={(event) => {
        onKeyDown?.(event)
        if (!interactive || event.defaultPrevented || fromInside(event)) return
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault()
          event.currentTarget.click()
        }
      }}
      className={cn(
        'group/row transition-[background-color] duration-fast ease-standard motion-reduce:transition-none',
        section === 'body' && 'hover:bg-hover/60',
        interactive && 'cursor-pointer focus-visible:bg-hover focus-visible:outline-offset-[-2px]',
        highlighted && 'bg-hover',
        selected && 'bg-accent-tint hover:bg-accent-tint',
        className,
      )}
    />
  )
}

interface CellOptions {
  align?: TableAlign
  /** `"auto"` shrinks the column to its content and keeps it on one line; a number is a width in px. */
  width?: 'auto' | number
  /** Right-aligns and sets digits in tabular figures, for amounts and counts. */
  numeric?: boolean
}

const aligns: Record<TableAlign, string> = {
  start: 'text-left',
  center: 'text-center',
  end: 'text-right',
}

function useCellClasses({ align, width, numeric }: CellOptions) {
  const { columnBorders, density, stickyHead } = useContext(TableContext)
  const section = useContext(SectionContext)
  return {
    className: cn(
      'border-b border-line-soft px-4 align-middle',
      density === 'compact' ? 'h-9 py-1.5' : 'h-11 py-2.5',
      columnBorders && 'border-r last:border-r-0',
      section === 'head' && 'border-line bg-inset text-xs font-medium text-ink-2',
      section === 'head' && stickyHead && 'sticky top-0 z-1',
      section === 'foot' && 'border-t border-b-0 border-line',
      aligns[align ?? (numeric ? 'end' : 'start')],
      numeric && 'tabular-nums',
      width === 'auto' && 'w-px whitespace-nowrap',
    ),
    style: typeof width === 'number' ? ({ width } satisfies CSSProperties) : undefined,
  }
}

export interface TableCellProps
  extends Omit<TdHTMLAttributes<HTMLTableCellElement>, 'align' | 'width'>, CellOptions {}

export function TableCell({ align, width, numeric, className, style, ...props }: TableCellProps) {
  const cell = useCellClasses({ align, width, numeric })
  return (
    <td {...props} className={cn(cell.className, className)} style={{ ...cell.style, ...style }} />
  )
}

export interface TableHeadingProps
  extends Omit<ThHTMLAttributes<HTMLTableCellElement>, 'align' | 'width'>, CellOptions {
  /** Makes the heading a sort button showing this direction; pair it with `onSort`. */
  sort?: TableSort
  /**
   * Called when the sort button is pressed; the caller decides the next direction and sorts the
   * rows.
   */
  onSort?: () => void
}

/**
 * A column (or, with `scope="row"`, row) heading. With `sort` it becomes a button and reports
 * `aria-sort`.
 */
export function TableHeading({
  align,
  width,
  numeric,
  sort,
  onSort,
  scope = 'col',
  className,
  style,
  children,
  ...props
}: TableHeadingProps) {
  const cell = useCellClasses({ align, width, numeric })
  const sortable = sort !== undefined
  const active = sort === 'ascending' || sort === 'descending'
  const end = (align ?? (numeric ? 'end' : 'start')) === 'end'
  return (
    <th
      {...props}
      scope={scope}
      aria-sort={sortable ? sort : undefined}
      className={cn(cell.className, scope === 'row' && 'font-medium', sortable && 'p-0', className)}
      style={{ ...cell.style, ...style }}
    >
      {sortable ? (
        <button
          type="button"
          onClick={onSort}
          className={cn(
            'group/sort inline-flex h-full min-h-[inherit] w-full cursor-pointer items-center gap-1.5 border-0 bg-transparent px-4 font-[inherit] text-[length:inherit] text-[color:inherit] transition-colors duration-fast ease-standard hover:text-ink focus-visible:outline-offset-[-2px] motion-reduce:transition-none',
            end && 'flex-row-reverse',
            align === 'center' && 'justify-center',
            active && 'text-ink',
          )}
        >
          <span>{children}</span>
          <ArrowUp
            aria-hidden="true"
            size={14}
            strokeWidth={1.75}
            className={cn(
              'flex-none transition-[opacity,rotate] duration-standard ease-standard motion-reduce:transition-none',
              active
                ? 'opacity-100'
                : 'opacity-0 group-hover/sort:opacity-50 group-focus-visible/sort:opacity-50',
              sort === 'descending' && 'rotate-180',
            )}
          />
        </button>
      ) : (
        children
      )}
    </th>
  )
}

export default Table
