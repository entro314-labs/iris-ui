'use client'

import { Check, CircleAlert, X } from 'lucide-react'
import { useId, useState } from 'react'
import type { KeyboardEvent, ReactNode } from 'react'

import { cn } from '@/lib/utils'
import { DiffViewer } from '@/registry/components/diff-viewer/diff-viewer'

export type EvalStatus = 'pass' | 'fail' | 'error'

export interface EvalResult {
  status: EvalStatus
  /** What the case expected, compared with `actual` when the cell is opened. */
  expected?: string
  actual?: string
  /** A note such as a grader's reason. */
  note?: string
}

export interface EvalCase {
  id: string
  name: string
  /** Results by version id. A missing result means the case did not run on that version. */
  results: Record<string, EvalResult>
}

export interface EvalScorecardProps {
  /** Model or prompt versions, oldest first. */
  versions: Array<{ id: string; label: string }>
  cases: EvalCase[]
  label?: string
  className?: string
}

const statusInfo: Record<
  EvalStatus,
  { word: string; icon: ReactNode; cell: string; text: string }
> = {
  pass: {
    word: 'Pass',
    icon: <Check size={14} strokeWidth={2.2} />,
    cell: 'bg-green-tint text-green',
    text: 'text-green',
  },
  fail: {
    word: 'Fail',
    icon: <X size={14} strokeWidth={2.2} />,
    cell: 'bg-red-tint text-red',
    text: 'text-red',
  },
  error: {
    word: 'Error',
    icon: <CircleAlert size={14} strokeWidth={2} />,
    cell: 'bg-orange-tint text-orange',
    text: 'text-orange',
  },
}

/**
 * Eval cases down the side and versions across the top, each cell a pass, fail or error with its
 * word. The bottom row gives each version's pass rate. Opening a cell shows that case's expected
 * and actual output as a diff, with the grader's note.
 */
export function EvalScorecard({ versions, cases, label = 'Evals', className }: EvalScorecardProps) {
  const uid = useId()
  const [open, setOpen] = useState<{ caseId: string; versionId: string } | null>(null)
  const opened = open ? cases.find((item) => item.id === open.caseId) : undefined
  const openedResult = opened && open ? opened.results[open.versionId] : undefined
  const openedVersion = open ? versions.find((version) => version.id === open.versionId) : undefined

  const rate = (versionId: string) => {
    const ran = cases.filter((item) => item.results[versionId])
    const passed = ran.filter((item) => item.results[versionId]?.status === 'pass').length
    return { passed, ran: ran.length }
  }

  const move = (event: KeyboardEvent<HTMLButtonElement>, row: number, column: number) => {
    const steps: Record<string, [number, number]> = {
      ArrowUp: [row - 1, column],
      ArrowDown: [row + 1, column],
      ArrowLeft: [row, column - 1],
      ArrowRight: [row, column + 1],
    }
    const step = steps[event.key]
    if (!step) return
    event.preventDefault()
    document.getElementById(`${uid}-${step[0]}-${step[1]}`)?.focus()
  }

  return (
    <section aria-label={label} className={cn('grid min-w-0 gap-4 font-body text-ink', className)}>
      <div className="overflow-x-auto rounded-card bg-surface shadow-card">
        <table className="w-full border-separate border-spacing-0 text-sm">
          <caption className="sr-only">{label}: cases by version</caption>
          <thead>
            <tr>
              <th
                scope="col"
                className="h-10 border-b border-line-soft px-4 text-left text-xs font-medium text-ink-2"
              >
                Case
              </th>
              {versions.map((version) => (
                <th
                  key={version.id}
                  scope="col"
                  className="h-10 border-b border-line-soft px-2 text-center font-mono text-xs font-medium text-ink-2"
                >
                  {version.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {cases.map((item, row) => (
              <tr key={item.id}>
                <th
                  scope="row"
                  className="h-10 border-b border-line-soft px-4 text-left font-normal"
                >
                  {item.name}
                </th>
                {versions.map((version, column) => {
                  const result = item.results[version.id]
                  const isOpen = open?.caseId === item.id && open.versionId === version.id
                  return (
                    <td key={version.id} className="border-b border-line-soft px-2 text-center">
                      {result ? (
                        <button
                          id={`${uid}-${row}-${column}`}
                          type="button"
                          aria-expanded={isOpen}
                          aria-controls={isOpen ? `${uid}-detail` : undefined}
                          aria-label={`${item.name}, ${version.label}: ${statusInfo[result.status].word}`}
                          onClick={() =>
                            setOpen(isOpen ? null : { caseId: item.id, versionId: version.id })
                          }
                          onKeyDown={(event) => move(event, row, column)}
                          className={cn(
                            'inline-flex h-7 min-w-16 cursor-pointer items-center justify-center gap-1 rounded-chip border-0 px-2 text-xs font-medium transition-[box-shadow] duration-fast ease-standard motion-reduce:transition-none',
                            statusInfo[result.status].cell,
                            isOpen && 'shadow-[0_0_0_2px_var(--accent)]',
                          )}
                        >
                          <span aria-hidden="true">{statusInfo[result.status].icon}</span>
                          {statusInfo[result.status].word}
                        </button>
                      ) : (
                        <span className="text-xs text-ink-3">Not run</span>
                      )}
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <th scope="row" className="h-10 px-4 text-left text-xs font-medium text-ink-2">
                Pass rate
              </th>
              {versions.map((version) => {
                const { passed, ran } = rate(version.id)
                return (
                  <td key={version.id} className="px-2 text-center text-xs tabular-nums">
                    <span className="font-medium">
                      {ran ? Math.round((passed / ran) * 100) : 0} %
                    </span>
                    <span className="text-ink-2">
                      {' '}
                      · {passed} of {ran}
                    </span>
                  </td>
                )
              })}
            </tr>
          </tfoot>
        </table>
      </div>
      {opened && openedResult && openedVersion ? (
        <div id={`${uid}-detail`} className="grid gap-2">
          <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
            <span className="font-medium">
              {opened.name} · <span className="font-mono text-xs">{openedVersion.label}</span>
            </span>
            <span className={cn('text-xs font-medium', statusInfo[openedResult.status].text)}>
              {statusInfo[openedResult.status].word}
            </span>
          </div>
          {openedResult.note ? <p className="m-0 text-sm text-ink-2">{openedResult.note}</p> : null}
          {openedResult.expected !== undefined && openedResult.actual !== undefined ? (
            <DiffViewer
              title="Expected → actual"
              before={openedResult.expected}
              after={openedResult.actual}
              view="split"
            />
          ) : null}
        </div>
      ) : null}
    </section>
  )
}

export default EvalScorecard
