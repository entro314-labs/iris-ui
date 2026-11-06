'use client'

import { Fragment, useLayoutEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'

import { cn } from '@/lib/utils'
import { Badge } from '@/registry/components/badge/badge'
import { Tooltip } from '@/registry/components/tooltip/tooltip'

/** The space between chips in px, matching the row's `gap-1`. */
const GAP = 4

/**
 * How many of a row's chips fit on one line, leaving room for a "+N" chip after them: every chip
 * when they all fit, otherwise the most that fit beside the "+N" chip, which may be none.
 *
 * @example
 *   fitChips([40, 40, 40], 128, 24) // 3: all three fit (40 + 4 + 40 + 4 + 40)
 *   fitChips([40, 40, 40], 112, 24) // 2: two and "+1" fit
 *   fitChips([40, 40, 40], 100, 24) // 1
 *   fitChips([40, 40], 30, 24) // 0: only "+2" shows
 *
 * @param widths The chips' own widths in order, in px.
 * @param available The row's width in px.
 * @param overflowWidth The width of the "+N" chip in px.
 * @param gap The space between chips in px.
 */
export function fitChips(
  widths: readonly number[],
  available: number,
  overflowWidth: number,
  gap = GAP,
): number {
  const total = (count: number, withOverflow: boolean) => {
    let sum = 0
    for (let index = 0; index < count; index++) sum += widths[index] ?? 0
    const pieces = count + (withOverflow ? 1 : 0)
    return sum + (withOverflow ? overflowWidth : 0) + Math.max(pieces - 1, 0) * gap
  }
  if (total(widths.length, false) <= available) return widths.length
  for (let count = widths.length - 1; count >= 0; count--) {
    if (total(count, true) <= available) return count
  }
  return 0
}

export interface ChipRowProps {
  /** The chips' labels, in order. Each label is also its key, so keep them unique. */
  items: readonly string[]
  /** Draws one chip. Defaults to a small neutral `Badge`. */
  render?: (item: string) => ReactNode
  className?: string
}

const defaultRender = (item: string) => <Badge size="sm">{item}</Badge>
const overflowClass = 'tabular-nums'

/**
 * Chips on one line in a space that cannot grow, such as a table cell: as many as fit, then a "+N"
 * chip that names the rest in a tooltip and to screen readers. Nothing is cut mid-chip and nothing
 * is hidden without a sign that it is there. The chips are measured in a hidden twin of the row, so
 * the count follows the row's width as it resizes and as web fonts load.
 */
export function ChipRow({ items, render = defaultRender, className }: ChipRowProps) {
  const rowRef = useRef<HTMLDivElement>(null)
  const twinRef = useRef<HTMLDivElement>(null)
  // How many chips show; null until measured, which shows every one.
  const [count, setCount] = useState<number | null>(null)
  const signature = items.join('\u0000')

  useLayoutEffect(() => {
    const row = rowRef.current
    const twin = twinRef.current
    if (!row || !twin) return
    const measure = () => {
      const available = row.getBoundingClientRect().width
      const widths = Array.from(twin.children, (child) => child.getBoundingClientRect().width)
      const overflowWidth = widths.pop() ?? 0
      // No layout yet (a hidden parent): show everything until there is one.
      setCount(available > 0 ? fitChips(widths, available, overflowWidth) : null)
    }
    measure()
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure)
    observer?.observe(row)
    observer?.observe(twin)
    // Chip widths change when a web font replaces its fallback.
    const fonts = typeof document === 'undefined' ? undefined : document.fonts
    fonts?.addEventListener('loadingdone', measure)
    return () => {
      observer?.disconnect()
      fonts?.removeEventListener('loadingdone', measure)
    }
    // oxlint-disable-next-line react/exhaustive-effect-dependencies -- the twin's chips are what this measures; their joined labels say they changed, so a new set is fitted before it paints
  }, [signature])

  const shown = count === null ? items : items.slice(0, count)
  const rest = count === null ? [] : items.slice(count)
  const names = rest.join(', ')

  return (
    <div
      ref={rowRef}
      className={cn(
        'relative flex min-w-0 items-center gap-1 overflow-clip [overflow-clip-margin:4px]',
        className,
      )}
    >
      {shown.map((item) => (
        <Fragment key={item}>{render(item)}</Fragment>
      ))}
      {rest.length > 0 ? (
        <Tooltip content={names}>
          <Badge size="sm" tabIndex={0} className={overflowClass}>
            {`+${rest.length}`}
            <span className="sr-only">: {names}</span>
          </Badge>
        </Tooltip>
      ) : null}
      {/* The twin holds every chip and the widest "+N", for measuring only. */}
      <div
        ref={twinRef}
        aria-hidden="true"
        className="pointer-events-none invisible absolute top-0 left-0 flex w-max items-center gap-1"
      >
        {items.map((item) => (
          <Fragment key={item}>{render(item)}</Fragment>
        ))}
        <Badge size="sm" className={overflowClass}>{`+${items.length}`}</Badge>
      </div>
    </div>
  )
}

export default ChipRow
