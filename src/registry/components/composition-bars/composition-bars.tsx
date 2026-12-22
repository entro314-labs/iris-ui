'use client'

import { AnimatePresence, motion, useInView, useReducedMotion } from 'motion/react'
import { useId, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import type { CSSProperties, KeyboardEvent } from 'react'

import { motionTokens } from '@/lib/motion-tokens'
import { FLOOD_CARD, SERIES_HUES, TILE_RADIUS, floodStyle } from '@/lib/tiles'
import type { ChartSurface } from '@/lib/tiles'
import { cn } from '@/lib/utils'

export interface CompositionSegment {
  /** The key each row's `values` are stored under. */
  key: string
  label: string
  /** A verdict colour: good, warning or danger, as for Core Web Vitals or NPS groups. */
  tone?: 'good' | 'warning' | 'danger' | 'neutral'
  /** Any CSS color; wins over `tone`. Defaults to the series palette, in order. */
  color?: string
}

export interface CompositionRow {
  /** Stable identity; a row that keeps its key morphs to its new mix. */
  key: string
  label: string
  /** A note at the end of the row, such as "p75 2.1 s" or "NPS 42". */
  detail?: string
  /** Each segment's count in the row, by segment key. Shares are worked out from them. */
  values: Record<string, number | undefined>
}

/** The words the chart draws and reads out, for a language other than English. */
export interface CompositionBarsLabels {
  /** A segment's readout: "Good 76.5%, 1,071 of 1,400". */
  part: (segment: string, percent: string, count: string, total: string) => string
  /** The row's size, shown when it is small enough to make its shares noisy: "n = 42". */
  size: (count: string) => string
  explore: (label: string) => string
  columnRow: string
}

const DEFAULT_LABELS: CompositionBarsLabels = {
  part: (segment, percent, count, total) => `${segment} ${percent}, ${count} of ${total}`,
  size: (count) => `n = ${count}`,
  explore: (label) => `${label}, explore by row`,
  columnRow: 'Row',
}

/**
 * Use composition bars for the mix of a whole compared across groups, such as the share of good,
 * needing-improvement and poor page loads for each Core Web Vital, NPS detractors, passives and
 * promoters by plan, or new against returning visitors by channel.
 */
export interface CompositionBarsProps {
  rows: CompositionRow[]
  /** The parts of each whole, in order from the left. */
  segments: CompositionSegment[]
  /** What is shown, such as "Core Web Vitals". Names the chart. */
  label: string
  /**
   * Rows with fewer counts than this show their size beside the label, because a few samples make
   * noisy shares.
   */
  smallSample?: number
  locale?: string
  labels?: Partial<CompositionBarsLabels>
  /**
   * `flood` makes the chart a coloured card that takes the colour of the share being read, or of
   * the first segment's average share at rest.
   */
  surface?: ChartSurface
  className?: string
}

const { spring, duration, ease, stagger } = motionTokens
const TONE: Record<NonNullable<CompositionSegment['tone']>, string> = {
  good: 'var(--green)',
  warning: 'var(--orange)',
  danger: 'var(--red)',
  neutral: 'color-mix(in oklab, var(--ink) 30%, var(--surface))',
}
/** Dark text on a light colour and light text on a dark one. */
const textOn = (color: string) => `oklch(from ${color} clamp(0.2, (0.6 - l) * 999, 1) 0 0)`
/**
 * How strongly white shows in each part on the flood surface, in order. The strong ones carry text
 * in a deep shade of the card, the last in white; the strengths between would suit neither.
 */
const FLOOD_STRENGTHS = [100, 70, 46, 17]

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

export function CompositionBars({
  rows,
  segments,
  label,
  smallSample = 30,
  locale = 'en-US',
  labels: labelsProp,
  surface = 'plain',
  className,
}: CompositionBarsProps) {
  const labels = { ...DEFAULT_LABELS, ...labelsProp }
  const reduced = useReducedMotionSafe()
  const id = useId()
  const rootRef = useRef<HTMLElement>(null)
  const inView = useInView(rootRef, { once: true, amount: 0.3 })
  const shown = inView || reduced
  const grouped = useMemo(() => new Intl.NumberFormat(locale), [locale])
  const percent = useMemo(
    () => new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 1 }),
    [locale],
  )
  const whole = useMemo(
    () => new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 0 }),
    [locale],
  )
  const flood = surface === 'flood'
  /**
   * A part's fill, the text on it, and an outline. On flood a poor part is an outline alone, so it
   * stays apart from the good one without colour.
   */
  const paintOf = (segment: CompositionSegment, at: number): CSSProperties => {
    if (flood) {
      if (segment.tone === 'danger')
        return { boxShadow: 'inset 0 0 0 1.5px var(--ink)', color: 'var(--ink)' }
      const strength = at % FLOOD_STRENGTHS.length
      return {
        backgroundColor: `color-mix(in srgb, var(--on-flood) ${FLOOD_STRENGTHS[strength]}%, var(--surface))`,
        color:
          strength < FLOOD_STRENGTHS.length - 1
            ? 'oklch(from var(--surface) 0.27 c h)'
            : 'var(--on-flood)',
      }
    }
    const fill =
      segment.color ?? (segment.tone ? TONE[segment.tone] : SERIES_HUES[at % SERIES_HUES.length]!)
    const verdict = !segment.color && (segment.tone === 'good' || segment.tone === 'danger')
    return { backgroundColor: fill, color: verdict ? 'var(--on-status)' : textOn(fill) }
  }

  const laid = rows.map((row) => {
    const counts = segments.map((s) => Math.max(0, row.values[s.key] ?? 0))
    const total = counts.reduce((a, b) => a + b, 0)
    return { row, counts, total, shares: counts.map((c) => (total > 0 ? c / total : 0)) }
  })

  // The segment pointed at lights the same part in every row, so a mix compares at a glance.
  const [pointed, setPointed] = useState<{ row: string; segment: string } | null>(null)
  const [cursor, setCursor] = useState<number | null>(null)
  const focusedRow = cursor === null ? null : laid[cursor]
  const describe = (entry: (typeof laid)[number]) =>
    segments
      .map((s, at) =>
        labels.part(
          s.label,
          percent.format(entry.shares[at] ?? 0),
          grouped.format(entry.counts[at] ?? 0),
          grouped.format(entry.total),
        ),
      )
      .join('; ')
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const last = laid.length - 1
    const from = cursor ?? -1
    const moves: Partial<Record<string, number>> = {
      ArrowDown: from + 1,
      ArrowRight: from + 1,
      ArrowUp: from - 1,
      ArrowLeft: from - 1,
      Home: 0,
      End: last,
    }
    const next = moves[event.key]
    if (event.key === 'Escape') {
      event.preventDefault()
      setCursor(null)
    } else if (next !== undefined && last >= 0) {
      event.preventDefault()
      setCursor(Math.max(0, Math.min(last, next)))
    }
  }
  const tip = pointed
    ? (() => {
        const entry = laid.find((e) => e.row.key === pointed.row)
        const at = segments.findIndex((s) => s.key === pointed.segment)
        if (!entry || at === -1) return null
        return {
          title: entry.row.label,
          body: labels.part(
            segments[at]!.label,
            percent.format(entry.shares[at] ?? 0),
            grouped.format(entry.counts[at] ?? 0),
            grouped.format(entry.total),
          ),
        }
      })()
    : null
  // The share a flood card takes its colour from.
  const readShare = pointed
    ? (laid.find((e) => e.row.key === pointed.row)?.shares[
        segments.findIndex((s) => s.key === pointed.segment)
      ] ?? 0)
    : focusedRow
      ? (focusedRow.shares[0] ?? 0)
      : laid.reduce((sum, entry) => sum + (entry.shares[0] ?? 0), 0) / Math.max(1, laid.length)
  const step = reduced ? 0 : Math.min(stagger.line, 0.36 / Math.max(1, laid.length))

  return (
    <figure
      ref={rootRef}
      className={cn(
        'm-0 grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4 text-ink',
        flood && FLOOD_CARD,
        className,
      )}
      style={flood ? floodStyle(readShare) : undefined}
      aria-labelledby={`${id}-t`}
    >
      <figcaption id={`${id}-t`} className="sr-only">
        {label}
      </figcaption>
      <ul
        className="m-0 flex list-none flex-wrap gap-x-4 gap-y-1 p-0 text-xs leading-snug text-ink-2"
        aria-hidden="true"
      >
        {segments.map((s, at) => (
          <li
            key={s.key}
            className={cn(
              'inline-flex items-center gap-1.5 transition-opacity duration-fast ease-standard motion-reduce:transition-none',
              pointed && pointed.segment !== s.key && 'opacity-45',
            )}
          >
            <span className="size-2.5 rounded-mark" style={paintOf(s, at)} />
            {s.label}
          </li>
        ))}
      </ul>

      <div
        className="grid min-w-0 grid-cols-[fit-content(40%)_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 rounded-control outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
        role="slider"
        tabIndex={0}
        aria-label={labels.explore(label)}
        aria-orientation="vertical"
        aria-valuemin={Math.min(1, laid.length)}
        aria-valuemax={laid.length}
        aria-valuenow={(cursor ?? 0) + Math.min(1, laid.length)}
        aria-valuetext={focusedRow ? `${focusedRow.row.label}: ${describe(focusedRow)}` : label}
        onKeyDown={onKeyDown}
        onBlur={() => setCursor(null)}
      >
        {laid.map((entry, rowAt) => (
          <div
            key={entry.row.key}
            className="col-span-full grid grid-cols-subgrid items-center"
            aria-hidden="true"
          >
            <span
              className={cn(
                'min-w-0 truncate text-sm leading-snug',
                cursor === rowAt ? 'font-medium text-ink' : 'text-ink-2',
              )}
            >
              {entry.row.label}
              {entry.total < smallSample && (
                <span className="ml-1.5 text-xs text-ink-2 tabular-nums">
                  {labels.size(grouped.format(entry.total))}
                </span>
              )}
            </span>
            {/* Each part is a tile of its own, a hair apart from the next. */}
            <div
              className={cn(
                'flex h-8 min-w-0 gap-0.5 rounded-control',
                cursor === rowAt && 'outline-[1.5px] outline-offset-2 outline-ink outline-solid',
              )}
              onPointerLeave={() => setPointed(null)}
            >
              {segments.map((s, at) => {
                const share = entry.shares[at] ?? 0
                const lit = !pointed || pointed.segment === s.key
                return (
                  <motion.div
                    key={s.key}
                    className="@container flex h-full min-w-0 items-center justify-center overflow-hidden"
                    style={{ ...paintOf(s, at), borderRadius: `min(${TILE_RADIUS}px, 30%)` }}
                    initial={{ width: '0%', opacity: 1 }}
                    animate={{ width: `${(shown ? share : 0) * 100}%`, opacity: lit ? 1 : 0.35 }}
                    transition={
                      reduced
                        ? { duration: 0 }
                        : {
                            width: { ...spring.morph, delay: shown ? rowAt * step : 0 },
                            opacity: { duration: duration.fast },
                          }
                    }
                    onPointerEnter={(event) => {
                      if (event.pointerType === 'mouse')
                        setPointed({ row: entry.row.key, segment: s.key })
                    }}
                  >
                    {/* A share prints inside its part when the part is wide enough to hold it. */}
                    <span className="hidden font-display text-label-sm font-semibold whitespace-nowrap tabular-nums @min-[36px]:inline">
                      {whole.format(share)}
                    </span>
                  </motion.div>
                )
              })}
            </div>
            <span className="text-right text-xs whitespace-nowrap text-ink-2 tabular-nums">
              {entry.row.detail}
            </span>
          </div>
        ))}
      </div>

      <AnimatePresence>
        {tip && (
          <motion.p
            key={`${pointed?.row}:${pointed?.segment}`}
            className="m-0 text-xs leading-snug text-ink-2 tabular-nums"
            initial={{ opacity: 0, y: reduced ? 0 : -2 }}
            animate={{
              opacity: 1,
              y: 0,
              transition: { duration: duration.fast, ease: [...ease.enter] },
            }}
            exit={{ opacity: 0, transition: { duration: duration.instant } }}
            aria-hidden="true"
          >
            <span className="font-medium text-ink">{tip.title}</span> · {tip.body}
          </motion.p>
        )}
      </AnimatePresence>

      <div className="sr-only">
        <table>
          <caption>{label}</caption>
          <thead>
            <tr>
              <th scope="col">{labels.columnRow}</th>
              {segments.map((s) => (
                <th key={s.key} scope="col">
                  {s.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {laid.map((entry) => (
              <tr key={entry.row.key}>
                <th scope="row">
                  {entry.row.label}
                  {entry.row.detail ? `, ${entry.row.detail}` : ''}
                </th>
                {segments.map((s, at) => (
                  <td key={s.key}>
                    {percent.format(entry.shares[at] ?? 0)} ({grouped.format(entry.counts[at] ?? 0)}
                    )
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </figure>
  )
}

export default CompositionBars
