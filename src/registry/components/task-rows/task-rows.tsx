'use client'

import { useReducedMotion } from 'motion/react'
import { useEffect, useState } from 'react'

import { cn } from '@/lib/utils'

/* ─────────────────────────────────────────────────────────
 * TASK ROWS
 *
 *     0ms   rows enter staggered (80ms apart)
 *   600ms   row 1 ring sweeps 0 → 66%
 *  1500ms   row 1 expands — detail steps drop down
 *  3900ms   row 1 collapses; row 2 flips to Failed + retry
 *  5300ms   row 2 resolves to Completed
 * The status run completes once; task details stay clickable.
 * With reduced motion the run lands on its settled state at once.
 * ───────────────────────────────────────────────────────── */

const TICKS = [600, 900, 2400, 1400, 2400, 600]

function useTick(intervals: number[]) {
  const [tick, setTick] = useState(0)
  const reduced = !!useReducedMotion()
  useEffect(() => {
    const last = intervals.length - 1
    if (tick >= last) return
    const t = setTimeout(() => setTick(reduced ? last : tick + 1), reduced ? 0 : intervals[tick])
    return () => clearTimeout(t)
  }, [tick, intervals, reduced])
  return tick
}

function SpinnerRing({ active, children }: { active?: boolean; children?: React.ReactNode }) {
  const size = 24,
    stroke = 2
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  return (
    <span
      className="relative inline-flex shrink-0 items-center justify-center"
      style={{ width: size, height: size }}
    >
      <svg
        width={size}
        height={size}
        className={cn('absolute inset-0', active && 'animate-task-rows-ring')}
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="var(--line)"
          strokeWidth={stroke}
        />
        {active && (
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke="var(--ink-3)"
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={`${c * 0.28} ${c * 0.72}`}
          />
        )}
      </svg>
      <span className="relative text-micro font-semibold text-ink tabular-nums">{children}</span>
    </span>
  )
}

function Badge({ tone, children }: { tone: 'red' | 'green'; children: React.ReactNode }) {
  return (
    <span
      className={cn(
        'flex size-5.5 shrink-0 animate-task-rows-badge-in items-center justify-center rounded-full text-on-status',
        tone === 'red' ? 'bg-red' : 'bg-green',
      )}
    >
      {children}
    </span>
  )
}

const XIcon = (
  <svg
    width="12"
    height="12"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="3.5"
    strokeLinecap="round"
  >
    <path d="M18 6L6 18M6 6l12 12" />
  </svg>
)
const CheckIcon = (
  <svg
    width="13"
    height="13"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="3.5"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M20 6L9 17l-5-5" />
  </svg>
)
const RetryIcon = (
  <svg
    width="12"
    height="12"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="3"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M21 12a9 9 0 1 1-2.64-6.36M21 3v6h-6" />
  </svg>
)

/* One detail line shown when a task row is expanded. */
export interface TaskDetail {
  label: string
  /** Makes the line a link, opened in a new tab: a page a search listed, a file on a host. */
  href?: string
  /** A quiet value at the end of the line: a count, a size, how long it took. */
  meta?: string
}

/* A single task row.
 *  - "done"     → green check badge + completed pill (static)
 *  - "running"  → active spinner showing `step`, no pill (static)
 *  - "failed"   → red cross badge + failed pill (static)
 *  - "pending"  → idle spinner ring, no pill (static)
 *  - "sequence" → animation-driven: pending spinner → failed → completed (the demo's own row)
 */
export interface TaskRow {
  key: string
  label: string
  /** How much the task covers, beside its label: "3 projects", "12 files". */
  amount?: string
  status: 'done' | 'running' | 'failed' | 'pending' | 'sequence'
  step?: number
  /** What the task did, shown when the row is opened. A row without any does not open. */
  details?: TaskDetail[]
}

export interface TaskRowsLabels {
  completed: string
  failed: string
}

const DEFAULT_LABELS: TaskRowsLabels = {
  completed: 'Completed',
  failed: 'Failed',
}

/* a CapyDB agent working through project upkeep */
const TASK_ROWS: TaskRow[] = [
  {
    key: 'verify',
    label: 'Verified nightly backups',
    amount: '3 projects',
    status: 'done',
    details: [
      { label: 'Checked restore points', meta: '3/3' },
      { label: 'Flagged failed backups', meta: '0' },
    ],
  },
  {
    key: 'index',
    label: 'Create a preview database',
    amount: 'pr-142',
    status: 'running',
    step: 2,
    details: [
      { label: 'Cloning shop', meta: '1.0 GiB' },
      { label: 'Applying migration 0042', meta: '68%' },
    ],
  },
  {
    key: 'draft',
    label: 'Rotate credentials',
    amount: '2 projects',
    status: 'sequence',
    step: 3,
    details: [
      { label: 'api connection strings', meta: 'queued' },
      { label: 'shop connection strings', meta: 'queued' },
    ],
  },
]

export default function TaskRows({
  variant = 'Capsules',
  rows = TASK_ROWS,
  labels,
  className,
  defaultOpen,
  pills = true,
  onToggleRow,
}: {
  variant?: string
  rows?: TaskRow[]
  labels?: Partial<TaskRowsLabels>
  className?: string
  /** Keys of the rows that start opened. A row the person toggles keeps their choice. */
  defaultOpen?: string[]
  /** The Completed and Failed pills at the end of a row. Turn them off when the badge says enough. */
  pills?: boolean
  onToggleRow?: (key: string, open: boolean) => void
}) {
  const tick = useTick(TICKS)
  const [manualOpen, setManualOpen] = useState<Record<string, boolean>>({})
  const row2: 'pending' | 'failed' | 'done' = tick < 3 ? 'pending' : tick === 3 ? 'failed' : 'done'
  const copy = { ...DEFAULT_LABELS, ...labels }

  const badgeFor = (row: TaskRow) => {
    if (row.status === 'done') return <Badge tone="green">{CheckIcon}</Badge>
    if (row.status === 'running') return <SpinnerRing active>{row.step}</SpinnerRing>
    if (row.status === 'failed') return <Badge tone="red">{XIcon}</Badge>
    if (row.status === 'pending') return <SpinnerRing>{row.step}</SpinnerRing>
    return row2 === 'pending' ? (
      <SpinnerRing>{row.step}</SpinnerRing>
    ) : row2 === 'failed' ? (
      <Badge tone="red">{XIcon}</Badge>
    ) : (
      <Badge tone="green">{CheckIcon}</Badge>
    )
  }

  const pillFor = (row: TaskRow) => {
    if (!pills) return null
    if (row.status === 'failed')
      return (
        <span className="inline-flex h-5.5 items-center rounded-full bg-red-tint px-2 text-caption font-medium text-red">
          {copy.failed}
        </span>
      )
    if (row.status === 'pending') return null
    if (row.status === 'done')
      return (
        <span className="inline-flex h-5.5 items-center rounded-full bg-green-tint px-2 text-caption font-medium text-green">
          {copy.completed}
        </span>
      )
    if (row.status === 'running') return null
    return row2 === 'failed' ? (
      <span className="inline-flex h-5.5 animate-task-rows-pill-in items-center gap-1.5 rounded-full bg-red-tint px-2 text-caption font-medium text-red">
        {copy.failed} <span className="flex animate-task-rows-retry">{RetryIcon}</span>
      </span>
    ) : row2 === 'done' ? (
      <span className="inline-flex h-5.5 animate-task-rows-pill-in items-center gap-1.5 rounded-full bg-green-tint px-2 text-caption font-medium text-green">
        {copy.completed}
      </span>
    ) : null
  }

  const list = variant === 'List'
  /** The rows the block ships with run a short status story; a caller's rows show what they say. */
  const demo = rows === TASK_ROWS
  return (
    <div
      className={cn(
        'flex w-full max-w-110 flex-col',
        list
          ? 'gap-0 self-start overflow-hidden rounded-card bg-surface shadow-card'
          : // The demo holds its height while its rows open and close; a caller's rows take their own.
            cn('gap-2', demo && 'min-h-[196px]'),
        className,
      )}
    >
      {rows.map((row, i) => {
        const details = row.details ?? []
        const opens = details.length > 0
        const open =
          opens &&
          (manualOpen[row.key] ??
            (defaultOpen?.includes(row.key) || (demo && row.key === 'index' && tick === 2)))
        const head = (
          <>
            <span className="flex size-6 shrink-0 items-center justify-center">
              {badgeFor(row)}
            </span>
            <span className="min-w-0 flex-1 truncate text-label font-medium text-ink">
              {row.label}
            </span>
            {row.amount ? (
              <span className="text-label-sm text-ink-2 tabular-nums">{row.amount}</span>
            ) : null}
            {pillFor(row)}
          </>
        )
        return (
          <div
            key={row.key}
            className={cn(
              'animate-task-rows-row-in self-stretch overflow-hidden transition-[border-radius,background-color] duration-standard hover:bg-inset',
              list ? 'border-b border-line last:border-0' : 'bg-surface shadow-card',
            )}
            style={{
              borderRadius: list ? 0 : open ? 'var(--radius-card)' : 'var(--radius-panel)',
              animationDelay: `${i * 80}ms`,
            }}
          >
            {opens ? (
              <button
                type="button"
                aria-expanded={open}
                onClick={() => {
                  setManualOpen((current) => ({ ...current, [row.key]: !open }))
                  onToggleRow?.(row.key, !open)
                }}
                className="flex h-11 w-full items-center gap-2.5 px-2.5 text-left"
              >
                {head}
                <span
                  aria-hidden="true"
                  className="-ml-2 flex size-7 shrink-0 items-center justify-center rounded-full text-ink-3"
                >
                  <svg
                    width="15"
                    height="15"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="transition-transform duration-standard"
                    style={{ transform: open ? 'rotate(180deg)' : 'rotate(0)' }}
                  >
                    <path d="M6 9l6 6 6-6" />
                  </svg>
                </span>
              </button>
            ) : (
              <div className="flex h-11 w-full items-center gap-2.5 px-2.5 pr-3.5">{head}</div>
            )}

            {/* dropdown detail — same expandable grammar as Chain of Thought */}
            <div
              className="grid transition-[grid-template-rows,opacity] duration-standard ease-standard"
              style={{
                gridTemplateRows: open ? '1fr' : '0fr',
                opacity: open ? 1 : 0,
              }}
            >
              <div className="overflow-hidden">
                <div className="mb-2.5 grid grid-cols-[24px_1fr] gap-2.5 px-2.5">
                  <span aria-hidden className="mx-auto h-full w-px bg-line" />
                  <div className="flex flex-col gap-1.5">
                    {details.map((d, j) => (
                      <div
                        // oxlint-disable-next-line react/no-array-index-key -- lines are appended and two can share a label
                        key={`${j}:${d.label}`}
                        className={cn(
                          'flex items-center justify-between',
                          open && 'animate-task-rows-detail-in',
                        )}
                        // A long list arrives together after its first few lines instead of trickling in.
                        style={
                          open ? { animationDelay: `${120 + Math.min(j, 5) * 100}ms` } : undefined
                        }
                      >
                        {d.href ? (
                          <a
                            href={d.href}
                            target="_blank"
                            rel="noreferrer"
                            tabIndex={open ? 0 : -1}
                            className="min-w-0 truncate text-xs/[inherit] text-ink-2 underline underline-offset-2 hover:text-ink"
                          >
                            {d.label}
                          </a>
                        ) : (
                          <span className="min-w-0 truncate text-xs/[inherit] text-ink-2">
                            {d.label}
                          </span>
                        )}
                        {d.meta ? (
                          <span className="flex-none pl-3 font-code text-caption text-ink-3 tabular-nums">
                            {d.meta}
                          </span>
                        ) : null}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}
