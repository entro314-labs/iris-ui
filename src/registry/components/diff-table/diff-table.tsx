'use client'

import { useEffect, useState } from 'react'

import { Button } from '@/registry/components/button/button'

/* ─────────────────────────────────────────────────────────
 * DIFF TABLE
 * The proposed edit plays once and rests on the completed
 * diff. Each changed row is the control: click it to include
 * or exclude that specific addition/removal before applying.
 * ───────────────────────────────────────────────────────── */

function useStage(steps: number[]) {
  const [stage, setStage] = useState(0)
  useEffect(() => {
    if (stage >= steps.length) return
    const t = setTimeout(() => setStage((s) => s + 1), steps[stage])
    return () => clearTimeout(t)
  }, [stage, steps])
  return stage
}

const STAGE_DELAYS = [180, 260]

export interface DiffRow {
  key: string
  id: string
  dept: string
  email: string
  removed: boolean
}

const ROWS: DiffRow[] = [
  { key: 'pr-131', id: 'pr-131', dept: 'Preview', email: 'nefeli', removed: true },
  { key: 'pr-142', id: 'pr-142', dept: 'Preview', email: 'stelios', removed: true },
  { key: 'shop', id: 'shop', dept: 'Production', email: 'katerina', removed: false },
]

/* the row the proposed edit adds, shown below the table body once the diff settles */
const ADDED = { key: 'pr-157', id: 'pr-157', dept: 'Preview', email: 'katerina' }

const DOT: Record<string, string> = {
  Production: 'bg-accent',
  Preview: 'bg-orange',
  Ephemeral: 'bg-ink-3',
}

function IncludedMark({ included, tone }: { included: boolean; tone: 'red' | 'green' }) {
  return (
    <span
      aria-hidden
      className={`flex size-4.5 shrink-0 items-center justify-center rounded-[5px] transition-[background-color,color,transform] duration-150 ${
        included
          ? tone === 'red'
            ? 'bg-red text-white'
            : 'bg-green text-white'
          : 'bg-inset text-ink-3 shadow-hairline'
      }`}
      style={{ transform: included ? 'scale(1)' : 'scale(0.92)' }}
    >
      {included ? (
        <svg
          width="11"
          height="11"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M20 6L9 17l-5-5" />
        </svg>
      ) : null}
    </span>
  )
}

export default function DiffTable({
  rows = ROWS,
}: {
  rows?: DiffRow[]
  variant?: string
} = {}) {
  const stage = useStage(STAGE_DELAYS)
  // 0 plain · 1 removals · 2 completed diff
  const tinted = stage >= 1
  const settled = stage >= 2
  const [accepted, setAccepted] = useState(false)
  // every proposed change starts included; each changed row toggles its own entry
  const [edits, setEdits] = useState<Record<string, boolean>>(() => ({
    ...Object.fromEntries(rows.filter((row) => row.removed).map((row) => [row.key, true])),
    [ADDED.key]: true,
  }))

  const removals = rows.filter((row) => row.removed && edits[row.key]).length
  const additions = edits[ADDED.key] ? 1 : 0
  const showAdded = settled

  const toggleEdit = (key: string) => setEdits((current) => ({ ...current, [key]: !current[key] }))

  return (
    <div className="w-full max-w-95">
      {/* A rounded tray: title, head and footer sit on it, the rows on a card inside it. */}
      <div className="relative rounded-window bg-canvas px-1 pb-1">
        <div className="flex items-center justify-between px-3 py-2.5">
          <span className="text-[12.5px] font-medium text-ink">Proposed preview cleanup</span>
          {settled && !accepted && (
            <span className="text-[11px] text-ink-3">Click changed rows to toggle</span>
          )}
        </div>

        {/* The wrapper rounds the card's lower corners whichever row is last, and clips the last
            row's line; the first row's corner cells round its upper ones. */}
        <div className="overflow-hidden rounded-card">
          <table className="-mb-px w-full table-fixed border-separate border-spacing-0 text-left [&>tbody>tr:first-child>td:first-child]:rounded-tl-card [&>tbody>tr:first-child>td:last-child]:rounded-tr-card">
            <colgroup>
              <col className="w-[34%]" />
              <col className="w-[30%]" />
              <col className="w-[36%]" />
            </colgroup>
            <thead>
              <tr>
                {['Project', 'Kind', 'Owner'].map((h) => (
                  <th
                    key={h}
                    className="relative px-3 py-2.5 text-[12px] font-medium text-ink-2 after:absolute after:top-1/2 after:right-0 after:h-4 after:w-px after:-translate-y-1/2 after:bg-line-strong after:content-[''] last:after:hidden"
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => {
                const out = row.removed && tinted && edits[row.key]
                const interactive = row.removed && settled && !accepted
                return (
                  <tr
                    key={row.key}
                    tabIndex={interactive ? 0 : undefined}
                    aria-selected={row.removed ? edits[row.key] : undefined}
                    onClick={interactive ? () => toggleEdit(row.key) : undefined}
                    onKeyDown={
                      interactive
                        ? (event) => {
                            if (event.key === 'Enter' || event.key === ' ') {
                              event.preventDefault()
                              toggleEdit(row.key)
                            }
                          }
                        : undefined
                    }
                    // Cells carry the card fill and the line; a removed row tints them over that fill.
                    className={`transition-[filter,opacity] duration-150 focus-visible:ring-1 focus-visible:ring-accent focus-visible:ring-inset focus-visible:outline-none [&>td]:border-b [&>td]:border-line [&>td]:bg-surface [&>td]:shadow-[inset_0_0_0_100vmax_var(--row-tint)] [&>td]:transition-[box-shadow] [&>td]:duration-150 ${
                      out ? '[--row-tint:var(--red-tint)]' : '[--row-tint:transparent]'
                    } ${interactive ? 'cursor-pointer hover:brightness-[0.985]' : ''}`}
                  >
                    <td
                      className="px-3 py-2.5 text-[13px] font-medium tabular-nums transition-colors duration-200"
                      style={{ color: out ? 'var(--red)' : 'var(--ink)' }}
                    >
                      {row.id}
                    </td>
                    {/* oxlint-disable-next-line jsx-a11y/control-has-associated-label -- not a control; the pill's text sits deeper than the rule looks */}
                    <td className="px-3 py-2.5">
                      <span
                        className="inline-flex h-5.5 items-center gap-1.5 rounded-full bg-inset px-2 text-[11.5px] font-medium shadow-hairline transition-opacity duration-200"
                        style={{ opacity: out ? 0.55 : 1 }}
                      >
                        <span className={`size-1.5 rounded-full ${DOT[row.dept]}`} />
                        <span className="text-ink-2">{row.dept}</span>
                      </span>
                    </td>
                    <td
                      className="px-3 py-2.5 text-[12.5px] whitespace-nowrap transition-colors duration-200"
                      style={{
                        color: out ? 'var(--red)' : 'var(--ink-2)',
                        textDecorationLine: out ? 'line-through' : 'none',
                        textDecorationColor: 'color-mix(in srgb, var(--red) 50%, transparent)',
                      }}
                    >
                      <span className="flex items-center justify-between gap-2">
                        <span className="min-w-0 truncate">{row.email}</span>
                        {row.removed && settled && (
                          <IncludedMark included={edits[row.key]!} tone="red" />
                        )}
                      </span>
                    </td>
                  </tr>
                )
              })}
              {/* added row */}
              <tr>
                {/* oxlint-disable-next-line jsx-a11y/control-has-associated-label -- not a control; the row toggle inside carries its own aria-label */}
                <td colSpan={3} className="bg-surface p-0">
                  <div
                    className="grid transition-[grid-template-rows,opacity] duration-200"
                    style={{
                      gridTemplateRows: showAdded ? '1fr' : '0fr',
                      opacity: showAdded ? 1 : 0,
                      transitionTimingFunction: 'cubic-bezier(0.23, 1, 0.32, 1)',
                    }}
                  >
                    <div className="overflow-hidden">
                      <div
                        role="checkbox"
                        tabIndex={accepted ? -1 : 0}
                        aria-checked={edits[ADDED.key]}
                        aria-label={`Include adding ${ADDED.id}`}
                        onClick={accepted ? undefined : () => toggleEdit(ADDED.key)}
                        onKeyDown={
                          accepted
                            ? undefined
                            : (event) => {
                                if (event.key === 'Enter' || event.key === ' ') {
                                  event.preventDefault()
                                  toggleEdit(ADDED.key)
                                }
                              }
                        }
                        className={`grid grid-cols-[34%_30%_36%] items-center transition-[background-color,filter,opacity] duration-150 focus-visible:ring-1 focus-visible:ring-accent focus-visible:ring-inset focus-visible:outline-none ${
                          accepted ? '' : 'cursor-pointer hover:brightness-[0.985]'
                        }`}
                        style={{ background: edits[ADDED.key] ? 'var(--green-tint)' : undefined }}
                      >
                        <span
                          className="px-3 py-2.5 text-[13px] font-medium tabular-nums transition-colors duration-200"
                          style={{ color: edits[ADDED.key] ? 'var(--green)' : 'var(--ink-3)' }}
                        >
                          {ADDED.id}
                        </span>
                        <span className="px-3 py-2.5">
                          <span className="inline-flex h-5.5 items-center gap-1.5 rounded-full bg-surface px-2 text-[11.5px] font-medium shadow-hairline">
                            <span className="size-1.5 rounded-full bg-green" />
                            <span className="text-ink-2">{ADDED.dept}</span>
                          </span>
                        </span>
                        <span
                          className="px-3 py-2.5 text-[13px] transition-colors duration-200"
                          style={{ color: edits[ADDED.key] ? 'var(--green)' : 'var(--ink-3)' }}
                        >
                          <span className="flex items-center justify-between gap-2">
                            <span className="min-w-0 truncate">{ADDED.email}</span>
                            <IncludedMark included={edits[ADDED.key]!} tone="green" />
                          </span>
                        </span>
                      </div>
                    </div>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* footer — the summary follows the row-level selection */}
        {settled && (
          <div
            className="flex min-h-11 items-center justify-between px-2.5 pt-2 pb-1.5"
            style={{ animation: 'fade-up 180ms cubic-bezier(0.23,1,0.32,1) both' }}
          >
            {accepted ? (
              <span
                className="inline-flex items-center gap-1.5 rounded-full bg-green-tint py-1 pr-2.5 pl-1 text-[12.5px] font-medium text-green"
                style={{ animation: 'pop-in 180ms cubic-bezier(0.23,1,0.32,1) both' }}
              >
                <span className="flex size-4.5 items-center justify-center rounded-full bg-green text-white">
                  <svg
                    width="11"
                    height="11"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M20 6L9 17l-5-5" />
                  </svg>
                </span>
                {removals + additions} {removals + additions === 1 ? 'edit' : 'edits'} applied
              </span>
            ) : (
              <>
                <span className="text-[11.5px] text-ink-3 tabular-nums">
                  {removals} {removals === 1 ? 'removal' : 'removals'} · {additions}{' '}
                  {additions === 1 ? 'addition' : 'additions'}
                </span>
                <span className="flex items-center gap-1.5">
                  <Button
                    variant="accent"
                    size="sm"
                    disabled={removals + additions === 0}
                    onClick={() => {
                      setAccepted(true)
                    }}
                    className="text-[12px]"
                  >
                    Apply {removals + additions} {removals + additions === 1 ? 'change' : 'changes'}
                  </Button>
                </span>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
