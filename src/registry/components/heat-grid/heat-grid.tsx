'use client'

import { AnimatePresence, animate, motion, useInView, useMotionValue } from 'motion/react'
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import type { CSSProperties, FocusEvent, KeyboardEvent, PointerEvent } from 'react'

import { AmbientLight } from '@/lib/aurora'
import { motionTokens } from '@/lib/motion-tokens'
import { cn } from '@/lib/utils'

export interface HeatGridAxisItem {
  /** Stable identity, such as a weekday number, an hour or a cohort's first week. */
  key: string
  /** Full name for the readout and screen readers, such as "Monday" or "Week of 5 Oct". */
  label: string
  /**
   * Short label on the axis, such as "Mon" or "6am". Leave it out on a column to keep the axis
   * quiet there.
   */
  axisLabel?: string
}

export interface HeatGridRow extends HeatGridAxisItem {
  /** A note in its own column beside the row label, such as a cohort's size ("1,204"). */
  detail?: string
}

/** The words the grid reads out, for a language other than English. */
export interface HeatGridLabels {
  /** A cell with no value (null), such as a week a cohort has not reached yet. */
  outside: string
  /** Told once when the grid takes focus. */
  keys: string
}

const DEFAULT_LABELS: HeatGridLabels = {
  outside: 'Outside the period',
  keys: 'Use the arrow keys to read each cell.',
}

/**
 * Use a heat grid for one measure across two categories, such as pageviews by weekday and hour, or
 * the share of each weekly cohort that returned in each following week.
 */
export interface HeatGridProps {
  /** The rows, top to bottom. */
  rows: HeatGridRow[]
  /** The columns, left to right. */
  columns: HeatGridAxisItem[]
  /** The value of each cell, `values[row][column]`. `null` leaves the cell blank. */
  values: Array<Array<number | null>>
  /** What is measured, such as "Pageviews by weekday and hour". Names the grid. */
  label: string
  /** Unit after each value in the readout, such as "pageviews". */
  unit?: string
  /** Prints each value inside its cell, as a retention table does. Cells grow to fit. */
  showValues?: boolean
  /**
   * The values at the two ends of the color ramp. Defaults to zero and the largest value, so the
   * busiest cell takes the full accent. Give `[0, 100]` for shares in percent.
   */
  domain?: [number, number]
  /** Header of the row labels for screen readers, such as "Day" or "Cohort". */
  rowLabel?: string
  /** Header of the detail column, such as "Users". Shown when a row has a `detail`. */
  detailLabel?: string
  formatValue?: (value: number) => string
  /** The ramp from the low end to the high end under the grid. */
  legend?: boolean
  labels?: Partial<HeatGridLabels>
  className?: string
}

const { spring, duration, ease } = motionTokens
const grouped = new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 })
const DEFAULT_FORMAT: NonNullable<HeatGridProps['formatValue']> = (value) => grouped.format(value)
const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value))
/** The ramp's legend steps, as shares of the accent. */
const LEGEND_STEPS = [0, 0.25, 0.5, 0.75, 1]

/**
 * How much accent a cell takes for its place in the domain. A value above the low end never drops
 * below a visible tint, so "a little" never reads as "none".
 */
function shareOf(value: number, [low, high]: [number, number]) {
  if (value <= low || high <= low) return 0
  return 0.12 + 0.88 * clamp((value - low) / (high - low), 0, 1)
}
const heat = (share: number) =>
  share === 0
    ? 'var(--heat-0)'
    : `color-mix(in oklab, var(--accent) ${Math.round(share * 100)}%, var(--heat-0))`
/**
 * Aurora: a cell is lit from its top-left corner, the more the higher its value, so strong values
 * read as light and weak ones recede into the surface. The fill stays a plain colour underneath, so
 * a recolour still transitions.
 */
const sheen = (share: number) =>
  share === 0
    ? 'none'
    : `radial-gradient(120% 90% at 30% 0%, color-mix(in oklab, white ${Math.round(share * 18)}%, transparent), transparent 70%)`
/** How much a cell glows, from 0 to 1: only the upper part of the ramp does. */
const glowOf = (share: number) => clamp((share - 0.4) / 0.6, 0, 1).toFixed(2)

interface Cell {
  row: number
  col: number
}
interface Tip extends Cell {
  primary: string
  secondary: string
}

export function HeatGrid({
  rows,
  columns,
  values,
  label,
  unit = '',
  showValues = false,
  domain,
  rowLabel = 'Row',
  detailLabel = '',
  formatValue = DEFAULT_FORMAT,
  legend = true,
  labels: labelsProp,
  className,
}: HeatGridProps) {
  const labels = { ...DEFAULT_LABELS, ...labelsProp }
  const id = useId()
  const rootRef = useRef<HTMLDivElement>(null)
  const gridRef = useRef<HTMLDivElement>(null)
  const inView = useInView(rootRef, { once: true, amount: 0.3 })
  const suffix = unit ? ` ${unit}` : ''
  const hasDetail = rows.some((row) => row.detail !== undefined)

  let peak = 0
  for (const line of values)
    for (const value of line) if (value !== null) peak = Math.max(peak, value)
  const range: [number, number] = domain ?? [0, peak]

  // The roving tab stop of the grid, and the cell read out: the pointed one, else the focused one.
  const [cursor, setCursor] = useState<Cell>({ row: 0, col: 0 })
  const [pointed, setPointed] = useState<Cell | null>(null)
  const [focused, setFocused] = useState<Cell | null>(null)
  const active = pointed ?? focused
  const valueAt = (cell: Cell) => values[cell.row]?.[cell.col] ?? null
  const tip: Tip | null =
    active && rows[active.row] && columns[active.col]
      ? {
          ...active,
          primary: (() => {
            const value = valueAt(active)
            return value === null ? labels.outside : `${formatValue(value)}${suffix}`
          })(),
          secondary: `${rows[active.row]!.label}, ${columns[active.col]!.label}`,
        }
      : null

  // The cells fade in on a diagonal wave once the grid is seen; reduced motion shows them at once.
  const reveal = inView ? 'shown' : 'hidden'
  const waveStep = Math.min(0.03, 0.4 / Math.max(1, rows.length + columns.length))

  // One bubble for the whole grid. It glides between cells and fades and scales from its tail.
  const tipX = useMotionValue(0),
    tipY = useMotionValue(0)
  const open = tip !== null
  // The bubble keeps its last words while it fades out.
  const [shownTip, setShownTip] = useState<Tip | null>(null)
  if (
    tip &&
    (tip.row !== shownTip?.row || tip.col !== shownTip.col || tip.primary !== shownTip.primary)
  )
    setShownTip(tip)
  const wasOpen = useRef(false)
  useLayoutEffect(() => {
    const root = rootRef.current,
      grid = gridRef.current
    if (!active || !root || !grid) return
    const cell = grid.querySelector<HTMLElement>(
      `[data-row="${active.row}"][data-col="${active.col}"]`,
    )
    if (!cell) return
    const box = root.getBoundingClientRect(),
      rect = cell.getBoundingClientRect()
    const x = rect.left - box.left + rect.width / 2,
      y = rect.top - box.top
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    // The first cell places the bubble at once; later cells glide it over.
    const glide = wasOpen.current && !reduced
    wasOpen.current = true
    if (glide) {
      const controls = [animate(tipX, x, spring.snappy), animate(tipY, y, spring.snappy)]
      return () => controls.forEach((control) => control.stop())
    }
    tipX.jump(x)
    tipY.jump(y)
  }, [active, tipX, tipY])
  useEffect(() => {
    if (!active) wasOpen.current = false
  }, [active])

  const cellOf = (target: EventTarget | null): Cell | null => {
    const cell = target instanceof Element ? target.closest<HTMLElement>('[data-col]') : null
    if (!cell || !gridRef.current?.contains(cell)) return null
    return { row: Number(cell.dataset.row), col: Number(cell.dataset.col) }
  }
  const focusCell = (cell: Cell) => {
    setCursor(cell)
    gridRef.current
      ?.querySelector<HTMLElement>(`[data-row="${cell.row}"][data-col="${cell.col}"]`)
      ?.focus()
  }
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const { row, col } = cursor
    const lastRow = rows.length - 1,
      lastCol = columns.length - 1
    const ctrl = event.ctrlKey || event.metaKey
    const moves: Partial<Record<string, Cell>> = {
      ArrowLeft: { row, col: Math.max(col - 1, 0) },
      ArrowRight: { row, col: Math.min(col + 1, lastCol) },
      ArrowUp: { row: Math.max(row - 1, 0), col },
      ArrowDown: { row: Math.min(row + 1, lastRow), col },
      PageUp: { row: 0, col },
      PageDown: { row: lastRow, col },
      Home: ctrl ? { row: 0, col: 0 } : { row, col: 0 },
      End: ctrl ? { row: lastRow, col: lastCol } : { row, col: lastCol },
    }
    const next = moves[event.key]
    if (next) {
      event.preventDefault()
      focusCell(next)
    } else if (event.key === 'Escape' && active) {
      event.preventDefault()
      setPointed(null)
      setFocused(null)
    }
  }
  const onPointerOver = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== 'mouse') return
    const cell = cellOf(event.target)
    if (cell && (cell.row !== pointed?.row || cell.col !== pointed.col)) setPointed(cell)
  }
  const onFocus = (event: FocusEvent<HTMLDivElement>) => {
    const cell = cellOf(event.target)
    if (!cell) return
    setCursor(cell)
    // A click focuses the cell too; only keyboard focus keeps a readout once the pointer leaves.
    if (event.target.matches(':focus-visible')) setFocused(cell)
  }
  const onBlur = (event: FocusEvent<HTMLDivElement>) => {
    if (!event.currentTarget.contains(event.relatedTarget)) setFocused(null)
  }

  // Rows share the grid's columns through subgrid, so labels of any length keep every column aligned.
  const columnsTemplate = `max-content ${hasDetail ? 'auto ' : ''}repeat(${columns.length}, minmax(var(--cell-min), 1fr))`
  const cellText = (row: number, col: number) => {
    const value = valueAt({ row, col })
    return `${rows[row]!.label}, ${columns[col]!.label}: ${value === null ? labels.outside : `${formatValue(value)}${suffix}`}`
  }

  return (
    <div
      ref={rootRef}
      className={cn(
        // The glow is subtle on a light surface and stronger on a dark one.
        'relative isolate grid min-w-0 gap-3 text-ink [--aurora-glow:45%] [--heat-0:color-mix(in_oklab,var(--ink)_6.5%,var(--surface))] dark:[--aurora-glow:100%]',
        className,
      )}
    >
      <AmbientLight hues={['var(--accent)']} className="-z-1" />
      <div className="m-[-6px] scrollbar-thin [scrollbar-color:var(--line-strong)_transparent] overflow-x-auto overflow-y-hidden overscroll-x-contain p-[6px]">
        {/* oxlint-disable-next-line jsx-a11y/interactive-supports-focus -- focus moves to the cells through a roving tabindex, per the ARIA grid pattern */}
        <div
          ref={gridRef}
          role="grid"
          aria-label={label}
          aria-readonly="true"
          aria-describedby={`${id}-keys`}
          className="group/grid isolate grid min-w-max gap-(--gap) outline-none sm:min-w-0"
          style={
            {
              '--gap': showValues ? '4px' : '3px',
              '--cell-min': showValues ? '48px' : '12px',
              '--cell-h': showValues ? '36px' : '22px',
              gridTemplateColumns: columnsTemplate,
            } as CSSProperties
          }
          data-reveal={reveal}
          onPointerOver={onPointerOver}
          onPointerLeave={() => setPointed(null)}
          onFocus={onFocus}
          onBlur={onBlur}
          onKeyDown={onKeyDown}
        >
          <div role="row" className="col-span-full grid grid-cols-subgrid items-end">
            {/* The corner holds a grid column, so only its words are hidden. */}
            <span role="columnheader">
              <span className="sr-only">{rowLabel}</span>
            </span>
            {hasDetail && (
              <span
                role="columnheader"
                className="pr-2 text-right text-xs leading-none whitespace-nowrap text-ink-3"
              >
                {detailLabel}
              </span>
            )}
            {columns.map((column, col) => (
              <span
                key={column.key}
                role="columnheader"
                aria-label={column.label}
                className={cn(
                  'min-w-0 overflow-visible text-xs leading-none whitespace-nowrap text-ink-3 transition-colors duration-fast ease-standard',
                  showValues ? 'text-center' : 'text-left',
                  active?.col === col && 'text-ink',
                )}
              >
                {column.axisLabel ?? (showValues ? column.label : '')}
              </span>
            ))}
          </div>
          {rows.map((row, at) => (
            <div
              key={row.key}
              role="row"
              className="col-span-full grid grid-cols-subgrid items-center"
            >
              <span
                role="rowheader"
                aria-label={row.label}
                className={cn(
                  'pr-2 text-xs leading-none whitespace-nowrap text-ink-3 transition-colors duration-fast ease-standard',
                  active?.row === at && 'text-ink',
                )}
              >
                {row.axisLabel ?? row.label}
              </span>
              {hasDetail && (
                <span
                  role="gridcell"
                  className="pr-2 text-right text-xs leading-none whitespace-nowrap text-ink-2 tabular-nums"
                >
                  {row.detail}
                </span>
              )}
              {columns.map((column, col) => {
                const value = values[at]?.[col] ?? null
                const share = value === null ? 0 : shareOf(value, range)
                const tabbable = cursor.row === at && cursor.col === col
                return (
                  <span
                    key={column.key}
                    role="gridcell"
                    tabIndex={tabbable ? 0 : -1}
                    aria-label={cellText(at, col)}
                    data-row={at}
                    data-col={col}
                    data-active={(active?.row === at && active.col === col) || undefined}
                    className={cn(
                      // tokens-allow: the 320ms recolor and 360ms reveal are the diagonal wave's choreography
                      'relative grid h-(--cell-h) min-w-0 cursor-default place-items-center rounded-[min(6px,calc(var(--cell-h)*0.28))] text-xs font-medium tabular-nums outline-[1.5px] outline-offset-1 outline-transparent outline-solid [-webkit-tap-highlight-color:transparent] [transition:background-color_320ms_var(--ease-standard)_var(--delay),transform_var(--duration-spring)_var(--ease-spring)_var(--delay),opacity_360ms_var(--ease-enter)_var(--delay),outline-color_var(--duration-fast)_var(--ease-standard),box-shadow_var(--duration-fast)_var(--ease-standard)] group-data-[reveal=hidden]/grid:transform-[scale(.6)] group-data-[reveal=hidden]/grid:opacity-0 before:pointer-events-none before:absolute before:inset-0 before:-z-1 before:rounded-[inherit] before:shadow-[0_0_calc(var(--glow)*9px)_calc(var(--glow)*1px)_color-mix(in_oklab,var(--accent)_calc(var(--glow)*var(--aurora-glow)*0.7),transparent)] before:content-[""] before:[transition:box-shadow_320ms_var(--ease-standard)_var(--delay)] focus-visible:outline-accent data-active:z-1 data-active:shadow-[0_0_0_3px_color-mix(in_oklab,var(--accent)_20%,transparent),0_0_14px_color-mix(in_oklab,var(--accent)_calc(var(--aurora-glow)*0.5),transparent)] data-active:outline-[color-mix(in_oklab,var(--ink)_55%,transparent)] motion-reduce:transform-none motion-reduce:[transition:background-color_var(--duration-fast)_var(--ease-standard),opacity_var(--duration-fast)_var(--ease-standard)] motion-reduce:before:[transition:none]',
                      share > 0.62 ? 'text-on-accent' : 'text-ink-2',
                    )}
                    style={
                      {
                        '--delay': `${((at + col) * waveStep).toFixed(3)}s`,
                        '--glow': glowOf(share),
                        backgroundColor: value === null ? 'transparent' : heat(share),
                        backgroundImage: sheen(share),
                      } as CSSProperties
                    }
                  >
                    {showValues && value !== null && (
                      <span aria-hidden="true">{formatValue(value)}</span>
                    )}
                  </span>
                )
              })}
            </div>
          ))}
        </div>
      </div>
      <span id={`${id}-keys`} className="sr-only">
        {labels.keys}
      </span>

      {legend && (
        <div
          className="flex items-center justify-end gap-2 text-xs leading-none text-ink-3 tabular-nums"
          aria-hidden="true"
        >
          <span>{formatValue(range[0])}</span>
          <span className="flex gap-[3px]">
            {LEGEND_STEPS.map((step) => (
              <span
                key={step}
                className="size-[11px] rounded-mark"
                style={{
                  backgroundColor: heat(step === 0 ? 0 : 0.12 + 0.88 * step),
                  backgroundImage: sheen(step === 0 ? 0 : 0.12 + 0.88 * step),
                }}
              />
            ))}
          </span>
          <span>
            {formatValue(range[1])}
            {suffix}
          </span>
        </div>
      )}

      <motion.div
        className="pointer-events-none absolute top-0 left-0 z-5 size-0"
        style={{ x: tipX, y: tipY }}
        aria-hidden="true"
      >
        <motion.div
          className="absolute bottom-2 left-0 block origin-bottom rounded-control border border-tooltip-border bg-tooltip-bg px-3 pt-[7px] pb-2 whitespace-nowrap text-tooltip-fg shadow-floating will-change-[transform,opacity]"
          style={{ x: '-50%' }}
          initial={false}
          animate={open ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.96 }}
          transition={
            open
              ? { ...spring.snappy, opacity: { duration: duration.fast, ease: [...ease.enter] } }
              : { duration: duration.instant, ease: [...ease.standard] }
          }
        >
          <AnimatePresence mode="popLayout" initial={false}>
            {shownTip && (
              <motion.span
                key={`${shownTip.row}:${shownTip.col}`}
                className="grid"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1, transition: { duration: duration.fast } }}
                exit={{ opacity: 0, transition: { duration: duration.instant } }}
              >
                <span className="text-sm leading-snug font-medium tabular-nums">
                  {shownTip.primary}
                </span>
                <span className="text-xs leading-snug text-tooltip-muted">
                  {shownTip.secondary}
                </span>
              </motion.span>
            )}
          </AnimatePresence>
        </motion.div>
      </motion.div>
    </div>
  )
}

export default HeatGrid
