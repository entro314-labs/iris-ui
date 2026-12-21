'use client'

import { ArrowUpRight } from 'lucide-react'
import { AnimatePresence, motion, useInView, useReducedMotion } from 'motion/react'
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import type { CSSProperties, ReactNode } from 'react'

import { motionTokens } from '@/lib/motion-tokens'
import { RollingNumber } from '@/lib/rolling-number'
import { cn } from '@/lib/utils'
import { Button } from '@/registry/components/button/button'

export interface BarListItem {
  /** Stable identity of the row. A row whose key survives an update glides to its new place. */
  key: string
  /** What the row is: a path, a country, a referrer. */
  label: ReactNode
  /** The measure the bar is drawn from. */
  value: number
  /**
   * The value as shown ("1.2K", "3m 05s"). Defaults to `value` grouped in `locale`. Text rolls
   * digit by digit when it changes; other markup is shown as given.
   */
  formattedValue?: ReactNode
  /**
   * Full text of the row, for the truncation tooltip and the link's accessible name. Defaults to
   * `label` when it is a string, else `key`.
   */
  title?: string
  /** An external page for the row, opened in a new tab by an arrow shown on hover and on focus. */
  href?: string
  /** A flag, favicon or icon before the label. */
  leading?: ReactNode
  /** Makes the row a button, such as to filter by it. */
  onSelect?: () => void
}

/** The words the list says, for a language other than English. */
export interface BarListLabels {
  loading: (label: string | undefined) => string
  error: string
  retry: string
  empty: string
  /** Names a row's external link: "Open /pricing in a new tab". */
  open: (title: string) => string
}

const DEFAULT_LABELS: BarListLabels = {
  loading: (label) => (label ? `Loading ${label.toLowerCase()}` : 'Loading'),
  error: 'Could not load this list',
  retry: 'Try again',
  empty: 'Nothing here yet',
  open: (title) => `Open ${title} in a new tab`,
}

/**
 * Use a bar list for a ranked list where each row has a bar behind it in proportion to its value:
 * top pages, countries, referrers, campaigns, user journeys.
 */
export interface BarListProps {
  /** The rows, in display order. */
  items: readonly BarListItem[]
  /**
   * The whole the bars are a share of. When left out, the largest value fills its row, as in a top
   * list; when given, each bar is `value / total` (the visitors of all pages, not only the top
   * 10).
   */
  total?: number
  /** Adds a percentage column: `value / total`, or `value / sum of values` when `total` is left out. */
  showPercentage?: boolean
  /** Caps the list's height and scrolls the rest, with soft edges (300 or "18rem"). */
  maxHeight?: number | string
  /** Shows placeholder rows instead of the list. */
  loading?: boolean
  /** Placeholder rows while loading. */
  loadingRows?: number
  /** Any truthy value shows the error state instead of the list; a failed load never reads as empty. */
  error?: unknown
  /** Adds a retry button to the error state. */
  onRetry?: () => void
  /** Accessible name of the list, such as "Top pages". */
  label?: string
  /** BCP 47 language tag of the default value and percent formats. "en-US" by default. */
  locale?: string
  labels?: Partial<BarListLabels>
  className?: string
}

const { spring, duration, stagger } = motionTokens

const subscribeNothing = () => () => {}
/**
 * Reduced motion is only known in the browser, so the first client render matches the server before
 * it takes effect.
 */
function useReducedMotionSafe() {
  const hydrated = useSyncExternalStore(
    subscribeNothing,
    () => true,
    () => false,
  )
  return !!useReducedMotion() && hydrated
}

function itemTitle(item: BarListItem) {
  if (item.title !== undefined) return item.title
  return typeof item.label === 'string' ? item.label : item.key
}

const PLACEHOLDER_WIDTHS = ['62%', '48%', '40%', '33%', '27%', '22%', '18%', '15%']

export function BarList({
  items,
  total,
  showPercentage = false,
  maxHeight,
  loading = false,
  loadingRows = 5,
  error,
  onRetry,
  label,
  locale = 'en-US',
  labels: labelsProp,
  className,
}: BarListProps) {
  const labels = { ...DEFAULT_LABELS, ...labelsProp }
  const reduced = useReducedMotionSafe()
  const root = useRef<HTMLDivElement>(null)
  const inView = useInView(root, { once: true, amount: 0.2 })
  const shown = inView || reduced
  // The first reveal runs row by row; once it has played, bars that change move together.
  const [revealed, setRevealed] = useState(false)
  useEffect(() => {
    if (!shown || revealed) return
    const timer = window.setTimeout(() => setRevealed(true), 700)
    return () => window.clearTimeout(timer)
  }, [revealed, shown])
  const number = new Intl.NumberFormat(locale)
  const percent = new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 1 })

  if (loading)
    return (
      <div className={cn('grid gap-1.5', className)} aria-busy="true">
        <output className="sr-only" aria-live="polite">
          {labels.loading(label)}
        </output>
        {Array.from({ length: Math.max(1, loadingRows) }, (_, at) => (
          <span
            // Placeholder rows have no identity but their place.
            // oxlint-disable-next-line react/no-array-index-key
            key={at}
            className="block h-8 animate-skeleton-pulse rounded-control bg-[color-mix(in_oklab,var(--line-strong)_38%,var(--surface))] motion-reduce:animate-none"
            style={
              {
                '--index': at,
                width: PLACEHOLDER_WIDTHS[at % PLACEHOLDER_WIDTHS.length],
              } as CSSProperties
            }
            aria-hidden="true"
          />
        ))}
      </div>
    )

  if (error)
    return (
      <div
        className={cn('grid justify-items-center gap-3 py-8 text-center', className)}
        role="alert"
      >
        <p className="m-0 text-sm leading-body text-ink-2">{labels.error}</p>
        {onRetry && (
          <Button variant="secondary" size="sm" onClick={onRetry}>
            {labels.retry}
          </Button>
        )}
      </div>
    )

  if (items.length === 0)
    return (
      <p className={cn('m-0 py-8 text-center text-sm leading-body text-ink-3', className)}>
        {labels.empty}
      </p>
    )

  const max = Math.max(...items.map((item) => item.value))
  const base = total ?? max
  const percentBase = total ?? items.reduce((sum, item) => sum + item.value, 0)
  const step = Math.min(stagger.item, 0.36 / items.length)

  const list = (
    <ul className="m-0 grid list-none gap-0.5 p-0" aria-label={label}>
      <AnimatePresence initial={false}>
        {items.map((item, at) => {
          const share = base > 0 ? Math.min(1, Math.max(0, item.value / base)) : 0
          const title = itemTitle(item)
          const display = item.formattedValue ?? number.format(item.value)
          const content = (
            <>
              <span className="flex min-w-0 flex-1 items-center gap-2">
                {item.leading && <span className="flex flex-none">{item.leading}</span>}
                <span className="truncate text-sm leading-snug" title={title}>
                  {item.label}
                </span>
              </span>
              <span className="ml-4 flex flex-none items-baseline gap-3 text-sm leading-snug tabular-nums">
                <span className="font-medium text-ink">
                  {typeof display === 'string' ? (
                    <>
                      <span aria-hidden="true">
                        <RollingNumber value={item.value} text={display} />
                      </span>
                      <span className="sr-only">{display}</span>
                    </>
                  ) : (
                    display
                  )}
                </span>
                {showPercentage && (
                  <span className="w-12 text-right text-xs text-ink-2">
                    {percent.format(percentBase > 0 ? item.value / percentBase : 0)}
                  </span>
                )}
              </span>
            </>
          )
          return (
            <motion.li
              key={item.key}
              layout={reduced ? false : 'position'}
              className="group/row relative isolate min-w-0"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, transition: { duration: duration.instant } }}
              transition={{ layout: spring.smooth, opacity: { duration: duration.fast } }}
            >
              {/* The bar grows from the left the first time the list is seen, each a beat after the row above, and springs to new values. */}
              {/* Aurora: the bar is light that fades in from the left and glows at its tip; pointing at the row brightens it. */}
              <motion.span
                className="absolute inset-y-0 left-0 -z-1 rounded-control bg-[linear-gradient(90deg,color-mix(in_oklab,var(--accent)_2%,transparent),color-mix(in_oklab,var(--accent)_15%,transparent))] dark:bg-[linear-gradient(90deg,color-mix(in_oklab,var(--accent)_3%,transparent),color-mix(in_oklab,var(--accent)_22%,transparent))]"
                initial={{ width: '0%' }}
                animate={{ width: `${(shown ? share : 0) * 100}%` }}
                transition={
                  reduced ? { duration: 0 } : { ...spring.morph, delay: revealed ? 0 : at * step }
                }
                aria-hidden="true"
              >
                <span className="absolute inset-0 rounded-control bg-[linear-gradient(90deg,transparent_40%,color-mix(in_oklab,var(--accent)_12%,transparent))] opacity-0 transition-opacity duration-fast ease-standard group-hover/row:opacity-100 motion-reduce:transition-none" />
                {shown && share > 0 && (
                  <span className="absolute inset-y-0 right-0 w-3 max-w-full rounded-r-control bg-[linear-gradient(90deg,transparent,color-mix(in_oklab,var(--accent)_34%,transparent))] shadow-[inset_-1px_0_0_color-mix(in_oklab,var(--accent)_50%,transparent),4px_0_10px_-6px_var(--accent)] dark:bg-[linear-gradient(90deg,transparent,color-mix(in_oklab,var(--accent)_48%,transparent))] dark:shadow-[inset_-1px_0_0_color-mix(in_oklab,var(--accent)_70%,transparent),5px_0_14px_-6px_var(--accent)]" />
                )}
              </motion.span>
              <span className="flex min-h-8 min-w-0 items-center gap-2 px-2.5 py-1.5 text-ink-2 group-hover/row:text-ink">
                {item.href && (
                  <a
                    href={item.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={labels.open(title)}
                    className="-ml-1 grid size-5 flex-none place-items-center rounded-chip text-ink-3 opacity-0 transition-opacity duration-fast ease-standard outline-none group-hover/row:opacity-100 hover:text-ink focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-accent motion-reduce:transition-none"
                  >
                    <ArrowUpRight className="size-3.5" aria-hidden="true" />
                  </a>
                )}
                {item.onSelect ? (
                  <button
                    type="button"
                    className="-my-1.5 -mr-2.5 flex min-w-0 flex-1 cursor-pointer items-center justify-between rounded-control border-0 bg-transparent py-1.5 pr-2.5 pl-0 text-left text-inherit outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                    onClick={item.onSelect}
                  >
                    {content}
                  </button>
                ) : (
                  content
                )}
              </span>
            </motion.li>
          )
        })}
      </AnimatePresence>
    </ul>
  )

  return (
    <div
      ref={root}
      className={cn(
        'min-w-0 text-ink',
        maxHeight !== undefined && 'overflow-y-auto overscroll-y-contain scroll-fade-y',
        className,
      )}
      style={maxHeight === undefined ? undefined : { maxHeight }}
    >
      {list}
    </div>
  )
}

export default BarList
