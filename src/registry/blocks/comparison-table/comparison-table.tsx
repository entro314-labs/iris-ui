'use client'

import { Check, Minus } from 'lucide-react'
import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from 'motion/react'
import { useEffect, useId, useRef, useState } from 'react'
import type { CSSProperties } from 'react'

import { motionTokens } from '@/lib/motion-tokens'
import { cn } from '@/lib/utils'

import { comparisonColumns, comparisonSections } from './comparison-table-data'
import type { ComparisonColumn, ComparisonSection, ComparisonValue } from './comparison-table-data'

export type {
  ComparisonColumn,
  ComparisonRow,
  ComparisonSection,
  ComparisonValue,
} from './comparison-table-data'

export interface ComparisonTableProps {
  title?: string
  description?: string
  columns?: ComparisonColumn[]
  sections?: ComparisonSection[]
  /** Hide rows where every visible column has the same value (controlled). */
  differencesOnly?: boolean
  defaultDifferencesOnly?: boolean
  onDifferencesOnlyChange?: (value: boolean) => void
  /** Competitor shown beside yours in the stacked phone layout (controlled). */
  compareWith?: string
  onCompareWithChange?: (id: string) => void
  /** Call to action in your column. */
  cta?: { label: string; href?: string; onClick?: () => void; doneLabel?: string }
  /** Offset for the sticky header, such as the height of a fixed site header. Defaults to 0. */
  stickyTop?: number
  /** Caps the table height and scrolls it inside the block, with the header sticking to its top. */
  maxHeight?: number | string
  /** Width below which the table stacks into a two column comparison. Defaults to 640. */
  stackBelow?: number
  className?: string
}

const snappy = motionTokens.spring.snappy
const smooth = motionTokens.spring.smooth
const morph = motionTokens.spring.morph

/** Visually hidden but read by screen readers. */
const srOnly = 'absolute h-px w-px overflow-hidden whitespace-nowrap [clip:rect(0_0_0_0)]'
/** The included mark: a soft disc with a drawn tick, filled with the control colour in your column. */
const checkMark = (own?: boolean) =>
  cn(
    '[&_circle]:fill-[color-mix(in_oklab,var(--ink)_8%,transparent)] [&_path]:fill-none [&_path]:stroke-ink [&_path]:[stroke-width:1.9] [&_path]:[stroke-linecap:round] [&_path]:[stroke-linejoin:round]',
    own && '[&_circle]:fill-control-on [&_path]:stroke-control-glyph',
  )
const partialMark =
  '[&_circle]:fill-none [&_circle]:stroke-ink-3 [&_circle]:[stroke-width:1.5] [&_path]:fill-ink-3'
const crossMark = 'text-ink-3 opacity-70'
/** Grid tracks come from `--grid` on the table, which narrows at the container breakpoints. */
const gridRow = 'grid grid-cols-[var(--grid)]'
/** Every cell of a body row: a hairline under it and a faint wash while the row is hovered. */
const rowCell =
  'border-b border-line-soft transition-[background-color] duration-fast ease-standard group-hover/row:bg-[color-mix(in_oklab,var(--ink)_2.5%,transparent)]'

function useControllable<T>(value: T | undefined, initial: T, onChange?: (next: T) => void) {
  const [inner, setInner] = useState(initial)
  const current = value !== undefined ? value : inner
  const set = (next: T) => {
    if (value === undefined) setInner(next)
    onChange?.(next)
  }
  return [current, set] as const
}

function normalize(value: ComparisonValue | undefined) {
  if (value === undefined) return { value: false as const, note: undefined }
  if (typeof value === 'object') return value
  return { value, note: undefined }
}
const ctaClass =
  'inline-flex h-control-sm max-w-[calc(100%-var(--space-2))] cursor-pointer items-center justify-center overflow-hidden rounded-button border-0 bg-ink px-4 text-sm/[inherit] font-medium whitespace-nowrap text-page no-underline [-webkit-tap-highlight-color:transparent]'
const keyOf = (value: ComparisonValue | undefined) => {
  const item = normalize(value)
  return `${item.value}`
}

function Mark({
  value,
  own,
  index,
  reduced,
}: {
  value: ComparisonValue | undefined
  own: boolean
  index: number
  reduced: boolean
}) {
  const { value: v, note } = normalize(value)
  if (typeof v === 'string' && v !== 'partial')
    return (
      <span
        className={cn(
          'text-sm/[inherit] font-medium tabular-nums',
          !own && 'font-normal text-ink-2',
        )}
      >
        {v}
      </span>
    )
  if (v === true)
    return (
      <span className="inline-grid justify-items-center gap-0.5">
        <svg
          className={checkMark(own)}
          data-own={own || undefined}
          width="22"
          height="22"
          viewBox="0 0 22 22"
          aria-hidden="true"
        >
          <circle cx="11" cy="11" r="10" />
          <motion.path
            d="M6.6 11.3l3 3 5.9-6.4"
            initial={reduced ? false : { pathLength: 0 }}
            whileInView={{ pathLength: 1 }}
            viewport={{ once: true, amount: 1 }}
            transition={{
              duration: motionTokens.duration.considered,
              ease: [...motionTokens.ease.enter],
              delay: own ? 0.06 + Math.min(index, 12) * 0.035 : 0,
            }}
          />
        </svg>
        <span className={srOnly}>Included</span>
      </span>
    )
  if (v === 'partial')
    return (
      <span className="inline-grid justify-items-center gap-0.5">
        <svg className={partialMark} width="22" height="22" viewBox="0 0 22 22" aria-hidden="true">
          <circle cx="11" cy="11" r="9.25" />
          <path d="M11 1.75a9.25 9.25 0 0 1 0 18.5z" />
        </svg>
        <span className={srOnly}>Partial</span>
        {note && <span className="max-w-[12ch] text-xs leading-body text-ink-3">{note}</span>}
      </span>
    )
  return (
    <span className="inline-grid justify-items-center gap-0.5">
      <Minus className={crossMark} size={18} strokeWidth={1.75} aria-hidden="true" />
      <span className={srOnly}>Not included</span>
    </span>
  )
}

export function ComparisonTable({
  title = 'How CapyDB compares',
  description = 'Every project gets its own database cell, with previews, backups and point-in-time restore built in.',
  columns = comparisonColumns,
  sections = comparisonSections,
  differencesOnly: differencesProp,
  defaultDifferencesOnly = false,
  onDifferencesOnlyChange,
  compareWith: compareProp,
  onCompareWithChange,
  cta,
  stickyTop = 0,
  maxHeight,
  stackBelow = 640,
  className,
}: ComparisonTableProps) {
  const reduced = Boolean(useReducedMotion())
  const uid = useId()
  const rootRef = useRef<HTMLElement>(null)
  const [narrow, setNarrow] = useState(false)
  const [differencesOnly, setDifferencesOnly] = useControllable(
    differencesProp,
    defaultDifferencesOnly,
    onDifferencesOnlyChange,
  )
  const own = columns.find((column) => column.highlight) ?? columns[0]
  const others = columns.filter((column) => column !== own)
  const [compareWith, setCompareWith] = useControllable(
    compareProp,
    others[0]?.id ?? own!.id,
    onCompareWithChange,
  )
  const [ctaDone, setCtaDone] = useState(false)

  useEffect(() => {
    const node = rootRef.current
    if (!node) return
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setNarrow(entry.contentRect.width < stackBelow)
    })
    observer.observe(node)
    return () => observer.disconnect()
  }, [stackBelow])

  const visible = narrow
    ? columns.filter((column) => column === own || column.id === compareWith)
    : columns
  const differs = (values: Record<string, ComparisonValue>) =>
    new Set(visible.map((column) => keyOf(values[column.id]))).size > 1
  const gridStyle = {
    '--columns': visible.length,
    '--sticky-top': `${stickyTop}px`,
  } as CSSProperties
  let rowIndex = 0

  const header = (
    <div role="row" className={cn(gridRow, 'border-b border-line')}>
      <div role="columnheader" className="min-h-[84px] @max-[640px]/compare:min-h-[72px]">
        <span className={srOnly}>Feature</span>
      </div>
      {visible.map((column) => (
        // oxlint-disable-next-line jsx-a11y/control-has-associated-label -- header text is rendered inside AnimatePresence below; ARIA table built from CSS grid rows that animate their height; table elements cannot take this layout
        <div
          key={column === own ? 'own' : narrow ? 'other' : column.id}
          role="columnheader"
          className={cn(
            'relative grid min-h-[84px] items-end justify-items-center overflow-hidden px-2 py-4 text-center @max-[640px]/compare:min-h-[72px]',
            column === own && 'rounded-t-[20px] bg-(--band)',
          )}
          data-own={column === own || undefined}
        >
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span
              key={column.id}
              className="grid gap-0.5"
              initial={reduced ? { opacity: 0 } : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduced ? { opacity: 0 } : { opacity: 0, y: -8 }}
              transition={smooth}
            >
              <span
                className={cn(
                  'text-base leading-body font-medium',
                  column === own && 'text-accent-ink dark:text-ink',
                )}
              >
                {column.name}
              </span>
              {column.caption && (
                <span className="text-xs leading-body text-ink-3 tabular-nums">
                  {column.caption}
                </span>
              )}
            </motion.span>
          </AnimatePresence>
        </div>
      ))}
    </div>
  )

  return (
    <section
      ref={rootRef}
      className={cn(
        '@container/compare w-full min-w-0 bg-page font-body tracking-body text-ink',
        className,
      )}
      aria-labelledby={`${uid}-title`}
      data-narrow={narrow || undefined}
    >
      <div className="mx-auto grid max-w-[1080px] gap-8 px-6 py-16 @max-[640px]/compare:gap-6 @max-[640px]/compare:px-4 @max-[640px]/compare:py-12">
        <header className="flex flex-wrap items-end justify-between gap-6">
          <div className="grid max-w-[560px] gap-3">
            <h2
              id={`${uid}-title`}
              className="m-0 font-display text-[length:clamp(var(--text-2xl),1rem_+_3cqi,var(--text-4xl))] leading-display font-medium tracking-display text-balance"
            >
              {title}
            </h2>
            {description && (
              <p className="m-0 text-base leading-body text-pretty text-ink-2">{description}</p>
            )}
          </div>
          <label className="group/toggle relative inline-flex cursor-pointer items-center gap-3 text-sm/[inherit] font-medium text-ink-2 select-none [-webkit-tap-highlight-color:transparent] has-checked:text-ink">
            <span>Only differences</span>
            <input
              className="peer absolute inset-0 m-0 cursor-pointer opacity-0"
              type="checkbox"
              role="switch"
              aria-checked={differencesOnly}
              checked={differencesOnly}
              onChange={(event) => setDifferencesOnly(event.target.checked)}
            />
            <span
              className="relative h-[22px] w-[38px] flex-none rounded-full bg-control-track transition-[background-color] duration-fast ease-standard group-hover/toggle:peer-not-checked:bg-control-track-hover peer-checked:bg-control-on"
              aria-hidden="true"
            >
              <span className="absolute top-0.5 left-0.5 size-[18px] rounded-full bg-control-thumb shadow-thumb [transition:transform_var(--duration-spring)_var(--ease-spring),background-color_var(--duration-fast)_var(--ease-standard)] group-has-checked/toggle:[transform:translateX(16px)] group-has-checked/toggle:bg-control-thumb-on motion-reduce:transition-none" />
            </span>
          </label>
        </header>

        {narrow && others.length > 1 && (
          <div
            className="-mx-4 flex [scrollbar-width:none] gap-0.5 overflow-x-auto px-4 [&::-webkit-scrollbar]:hidden"
            role="group"
            aria-label={`Compare ${own!.name} with`}
          >
            <LayoutGroup id={`${uid}-picker`}>
              {others.map((column) => (
                <button
                  key={column.id}
                  type="button"
                  className="relative isolate h-9 flex-none cursor-pointer rounded-button border-0 bg-transparent px-4 text-sm/[inherit] font-medium whitespace-nowrap text-ink-2 transition-colors duration-fast ease-standard [-webkit-tap-highlight-color:transparent] aria-pressed:text-ink"
                  aria-pressed={column.id === compareWith}
                  onClick={() => setCompareWith(column.id)}
                >
                  {column.id === compareWith && (
                    <motion.span
                      layoutId="pick"
                      className="absolute inset-0 -z-1 rounded-[inherit] bg-hover"
                      transition={reduced ? { duration: 0 } : morph}
                    />
                  )}
                  <span>{column.name}</span>
                </button>
              ))}
            </LayoutGroup>
          </div>
        )}

        <div
          className="relative [scrollbar-width:thin] overscroll-contain"
          style={maxHeight !== undefined ? { maxHeight, overflowY: 'auto' } : undefined}
          tabIndex={maxHeight !== undefined ? 0 : undefined}
          aria-label={maxHeight !== undefined ? title : undefined}
          role={maxHeight !== undefined ? 'region' : undefined}
        >
          <div
            role="table"
            aria-labelledby={`${uid}-title`}
            className="grid [--band:color-mix(in_oklab,var(--accent)_6%,var(--surface))] [--grid:minmax(0,1.7fr)_repeat(var(--columns),minmax(0,1fr))] @max-[820px]/compare:[--grid:minmax(0,1.4fr)_repeat(var(--columns),minmax(0,1fr))] @max-[640px]/compare:[--grid:minmax(0,1.3fr)_repeat(var(--columns),minmax(0,.9fr))]"
            style={gridStyle}
          >
            <div
              role="rowgroup"
              className="sticky top-[var(--sticky-top,0)] z-3 bg-[color-mix(in_oklab,var(--page)_94%,transparent)] [backdrop-filter:blur(14px)_saturate(1.4)]"
            >
              {header}
            </div>
            {sections.map((section) => {
              const rows = differencesOnly
                ? section.rows.filter((row) => differs(row.values))
                : section.rows
              return (
                <div role="rowgroup" key={section.id} className="contents">
                  <AnimatePresence initial={false}>
                    {rows.length > 0 && (
                      <motion.div
                        key="title"
                        role="row"
                        className={cn(gridRow, 'overflow-hidden')}
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={reduced ? { duration: 0 } : smooth}
                      >
                        <div
                          role="rowheader"
                          className="pt-8 pr-2 pb-2 pl-0 text-xs/[inherit] font-medium text-ink-3"
                        >
                          {section.title}
                        </div>
                        {visible.map((column) => (
                          <div
                            key={column.id}
                            role="cell"
                            className={cn(column === own && 'bg-(--band)')}
                            data-own={column === own || undefined}
                          />
                        ))}
                      </motion.div>
                    )}
                    {rows.map((row) => {
                      const index = rowIndex++
                      return (
                        <motion.div
                          key={row.id}
                          role="row"
                          className={cn(gridRow, 'group/row overflow-hidden')}
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={reduced ? { duration: 0 } : smooth}
                        >
                          <div
                            role="rowheader"
                            className={cn(
                              rowCell,
                              'grid min-h-14 content-center gap-0.5 py-3 pr-4 pl-0 text-sm leading-body font-medium @max-[640px]/compare:pr-3',
                            )}
                          >
                            <span>{row.feature}</span>
                            {row.hint && (
                              <span className="text-xs/[inherit] font-normal text-ink-3">
                                {row.hint}
                              </span>
                            )}
                          </div>
                          {visible.map((column) => (
                            <div
                              key={column === own ? 'own' : narrow ? 'other' : column.id}
                              role="cell"
                              className={cn(
                                rowCell,
                                'relative grid place-items-center p-2 text-center',
                                column === own &&
                                  'bg-(--band) group-hover/row:bg-[color-mix(in_oklab,var(--accent)_9%,var(--surface))]',
                              )}
                              data-own={column === own || undefined}
                            >
                              <AnimatePresence mode="popLayout" initial={false}>
                                <motion.span
                                  key={column.id}
                                  className="grid place-items-center"
                                  initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.8 }}
                                  animate={{ opacity: 1, scale: 1 }}
                                  exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.8 }}
                                  transition={snappy}
                                >
                                  <Mark
                                    value={row.values[column.id]}
                                    own={column === own}
                                    index={index}
                                    reduced={reduced}
                                  />
                                </motion.span>
                              </AnimatePresence>
                            </div>
                          ))}
                        </motion.div>
                      )
                    })}
                  </AnimatePresence>
                </div>
              )
            })}
            <div role="rowgroup">
              <div role="row" className={gridRow}>
                <div
                  role="cell"
                  className="flex flex-wrap content-start gap-x-4 gap-y-2 pt-5 pr-4 text-xs/[inherit] text-ink-3 @max-[640px]/compare:flex-col [&>span]:inline-flex [&>span]:items-center [&>span]:gap-1.5"
                >
                  <span>
                    <svg
                      className={cn(checkMark(), '[&_path]:[stroke-width:2.2]')}
                      width="16"
                      height="16"
                      viewBox="0 0 22 22"
                      aria-hidden="true"
                    >
                      <circle cx="11" cy="11" r="10" />
                      <path d="M6.6 11.3l3 3 5.9-6.4" />
                    </svg>
                    Included
                  </span>
                  <span>
                    <svg
                      className={partialMark}
                      width="16"
                      height="16"
                      viewBox="0 0 22 22"
                      aria-hidden="true"
                    >
                      <circle cx="11" cy="11" r="9.25" />
                      <path d="M11 1.75a9.25 9.25 0 0 1 0 18.5z" />
                    </svg>
                    Partial
                  </span>
                  <span>
                    <Minus className={crossMark} size={14} strokeWidth={1.75} aria-hidden="true" />
                    Not included
                  </span>
                </div>
                {visible.map((column) => (
                  <div
                    key={column.id}
                    role="cell"
                    className={cn(
                      'grid place-items-center pt-5 pb-5',
                      column === own && 'rounded-b-[20px] bg-(--band)',
                    )}
                    data-own={column === own || undefined}
                  >
                    {column === own &&
                      cta &&
                      (cta.href && !cta.onClick ? (
                        <a
                          className={cn(
                            ctaClass,
                            '[transition:transform_var(--duration-instant)_var(--ease-standard)] active:[transform:scale(.97)]',
                          )}
                          href={cta.href}
                        >
                          {cta.label}
                        </a>
                      ) : (
                        <motion.button
                          type="button"
                          layout={!reduced}
                          className={cn(
                            ctaClass,
                            'transition-[background-color,color] duration-standard ease-standard',
                            ctaDone &&
                              'bg-[color-mix(in_oklab,var(--green)_14%,transparent)] text-green',
                          )}
                          style={{ borderRadius: 9999 }}
                          data-done={ctaDone || undefined}
                          whileTap={reduced ? undefined : { scale: 0.97 }}
                          transition={morph}
                          onClick={() => {
                            cta.onClick?.()
                            if (cta.doneLabel) setCtaDone(true)
                          }}
                        >
                          <AnimatePresence mode="popLayout" initial={false}>
                            <motion.span
                              key={ctaDone ? 'done' : 'idle'}
                              layout={reduced ? false : 'position'}
                              className="inline-flex items-center gap-1.5"
                              initial={
                                reduced ? { opacity: 0 } : { opacity: 0, y: 8, filter: 'blur(2px)' }
                              }
                              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                              exit={
                                reduced
                                  ? { opacity: 0 }
                                  : { opacity: 0, y: -8, filter: 'blur(2px)' }
                              }
                              transition={{
                                duration: motionTokens.duration.standard,
                                ease: [...motionTokens.ease.standard],
                              }}
                            >
                              {ctaDone ? (
                                <>
                                  <Check size={14} strokeWidth={2} aria-hidden="true" />
                                  {cta.doneLabel}
                                </>
                              ) : (
                                cta.label
                              )}
                            </motion.span>
                          </AnimatePresence>
                        </motion.button>
                      ))}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
        <p className={srOnly} aria-live="polite">
          {differencesOnly ? 'Showing only rows that differ' : 'Showing all rows'}
        </p>
      </div>
    </section>
  )
}

/** Preview: the comparison inside a capped height so the sticky header shows. */
export function ComparisonTableBlock() {
  return (
    <ComparisonTable
      maxHeight="min(760px, 82vh)"
      cta={{ label: 'Start your free month', doneLabel: 'Free month started' }}
    />
  )
}

export default ComparisonTableBlock
