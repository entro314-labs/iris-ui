'use client'

import { useState } from 'react'

/* ─────────────────────────────────────────────────────────
 * FILTER TABLE
 * Status chips directly filter the task table.
 * ───────────────────────────────────────────────────────── */

type Status = 'todo' | 'progress' | 'done'

export interface TableRow {
  task: string
  date: string
  status: Status
  owner: string
}

export interface FilterTableLabels {
  columns: { task: string; date: string; status: string; owner: string }
}

const FILTERS: Array<{ key: 'all' | Status; label: string; dot?: string; count: number }> = [
  { key: 'all', label: 'All', count: 5 },
  { key: 'todo', label: 'To do', dot: '#f09a2f', count: 2 },
  { key: 'progress', label: 'In progress', dot: '#16a6c7', count: 2 },
  { key: 'done', label: 'Completed', dot: '#25a878', count: 1 },
]

const ROWS: TableRow[] = [
  { task: 'Write the first spec', date: '18 Sep', status: 'todo', owner: 'Katerina Vlachou' },
  { task: 'Add login', date: '22 Sep', status: 'progress', owner: 'Katerina Vlachou' },
  { task: 'Connect an agent', date: '24 Sep', status: 'todo', owner: 'Stelios Antoniou' },
  { task: 'Move pricing page to EUR', date: '29 Sep', status: 'progress', owner: 'Nefeli Kontou' },
  { task: 'Ship the changelog', date: '22 Sep', status: 'done', owner: 'Tomasz Wrona' },
]

const LABELS: FilterTableLabels = {
  columns: { task: 'Task name', date: 'Date', status: 'Status', owner: 'Owner' },
}

/* Each pill tints one base hue (--tag-base) against the surface: soft pastel with a matching border in light, a
 * richer fill with brighter text in dark. */
const PILL_TINT =
  'border-[color-mix(in_srgb,var(--tag-base)_34%,var(--surface))] bg-[color-mix(in_srgb,var(--tag-base)_20%,var(--surface))] text-[color-mix(in_srgb,var(--tag-base)_92%,var(--ink))] dark:bg-[color-mix(in_srgb,var(--tag-base)_34%,var(--surface))] dark:text-[color-mix(in_srgb,var(--tag-base)_86%,white)]'

const PILLS: Record<Status, { label: string; cls: string }> = {
  todo: { label: 'To do', cls: '[--tag-base:oklch(0.757_0.153_66.401)]' },
  progress: { label: 'In progress', cls: '[--tag-base:oklch(0.671_0.118_219.351)]' },
  done: { label: 'Completed', cls: '[--tag-base:oklch(0.652_0.131_162.865)]' },
}

/** A heading on the tray, with a short rule at its end in place of a full column line. */
const headingClass =
  "relative px-3 py-2 after:absolute after:top-1/2 after:right-0 after:h-4 after:w-px after:-translate-y-1/2 after:bg-line-strong after:content-['']"

export default function FilterTable({
  rows = ROWS,
  labels = LABELS,
}: {
  rows?: TableRow[]
  labels?: FilterTableLabels
  variant?: string
} = {}) {
  const [filter, setFilter] = useState<'all' | Status>('all')

  return (
    <div className="w-full max-w-105">
      {/* filter chips */}
      <div
        className="-mx-1 mb-1 flex items-center gap-1 overflow-x-auto px-1 py-1"
        style={{ scrollbarWidth: 'none' }}
      >
        {FILTERS.map((f) => {
          const active = filter === f.key
          return (
            <button
              key={f.key}
              type="button"
              aria-pressed={active}
              onClick={() => setFilter(f.key)}
              className={`flex h-6.5 shrink-0 items-center gap-1.5 rounded-button px-2.5 text-[12px] font-medium transition-[background-color,box-shadow,color] duration-200 ${active ? 'bg-surface text-ink shadow-btn' : 'text-ink-2 hover:bg-hover'}`}
            >
              {f.dot && <span className="size-1.5 rounded-full" style={{ background: f.dot }} />}
              {f.label}
              <span
                className={`rounded-[4px] px-1 text-[10.5px] tabular-nums ${active ? 'bg-field text-ink-2' : 'text-ink-3'}`}
              >
                {f.count}
              </span>
            </button>
          )
        })}
      </div>

      {/* table: the head sits on a rounded tray, the rows on a card inside it */}
      <div className="min-w-0 rounded-window bg-canvas px-1 pb-1">
        <section
          aria-label="Scrollable task table"
          className="overflow-x-auto rounded-card"
          // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- the table scrolls sideways; a focusable region lets keyboard users scroll it
          tabIndex={0}
          style={{ scrollbarWidth: 'none' }}
        >
          <div className="min-w-[420px]">
            <div className="grid grid-cols-[minmax(0,1.3fr)_minmax(0,0.6fr)_minmax(0,0.95fr)_minmax(0,0.9fr)] text-[12.5px] font-medium text-ink-2">
              <span className={headingClass}>{labels.columns.task}</span>
              <span className={headingClass}>{labels.columns.date}</span>
              <span className={headingClass}>{labels.columns.status}</span>
              <span className="px-3 py-2">{labels.columns.owner}</span>
            </div>
            {/* The rows overhang the card by the last row's line, which the card clips. */}
            <div className="overflow-hidden rounded-card bg-surface">
              <div className="-mb-px">
                {rows.map((row) => {
                  const shown = filter === 'all' || row.status === filter
                  const pill = PILLS[row.status]
                  return (
                    <div
                      key={row.task}
                      className="grid transition-[grid-template-rows,opacity] duration-300"
                      style={{
                        gridTemplateRows: shown ? '1fr' : '0fr',
                        opacity: shown ? 1 : 0,
                        transitionTimingFunction: 'cubic-bezier(0.23, 1, 0.32, 1)',
                      }}
                    >
                      <div className="overflow-hidden">
                        <div className="grid grid-cols-[minmax(0,1.3fr)_minmax(0,0.6fr)_minmax(0,0.95fr)_minmax(0,0.9fr)] border-b border-(--grid-line) text-[13px] transition-colors duration-100 hover:bg-hover">
                          <span className="flex min-w-0 items-center border-r border-(--grid-line) px-3 py-2">
                            <span className="truncate font-medium text-ink">{row.task}</span>
                          </span>
                          <span className="flex items-center border-r border-(--grid-line) px-3 py-2 whitespace-nowrap text-ink-2 tabular-nums">
                            {row.date}
                          </span>
                          <span className="flex items-center border-r border-(--grid-line) px-3 py-2">
                            <span
                              className={`inline-flex h-[23px] shrink-0 items-center rounded-[8px] border px-[7px] text-[13px] font-medium whitespace-nowrap ${PILL_TINT} ${pill.cls}`}
                            >
                              {pill.label}
                            </span>
                          </span>
                          <span className="flex min-w-0 items-center px-3 py-2 text-ink-2">
                            <span className="truncate">{row.owner}</span>
                          </span>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  )
}
