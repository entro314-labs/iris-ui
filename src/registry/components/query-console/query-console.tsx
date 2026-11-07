'use client'

import { CircleAlert, Download, Play } from 'lucide-react'
import { useState } from 'react'
import type { KeyboardEvent } from 'react'

import { cn } from '@/lib/utils'
import { Button } from '@/registry/components/button/button'
import { highlightCode } from '@/registry/components/code-block/code-block'
import { DataGrid } from '@/registry/components/data-grid/data-grid'
import { Spinner } from '@/registry/components/spinner/spinner'

export interface QueryColumn {
  name: string
  /** The database type, shown in the header, such as `int8`, `text` or `timestamptz`. */
  type: string
}

export interface QueryResult {
  columns: QueryColumn[]
  rows: Array<Record<string, unknown>>
  /** How long the query took, in milliseconds. */
  durationMs: number
}

export interface QueryError {
  message: string
  /** The 1-based line the error points at, marked in the editor. */
  line?: number
}

export interface QueryConsoleProps {
  /** Runs the query. Resolve with a result, or reject with a `QueryError` to show it. */
  onRun: (sql: string) => Promise<QueryResult>
  defaultQuery?: string
  /** A result to show before the first run, such as the last one. */
  defaultResult?: QueryResult
  /** Names the editor for screen readers. */
  label?: string
  /** Height of the result grid in pixels. */
  resultHeight?: number
  /** Base name of the exported file. */
  exportName?: string
  className?: string
}

const NUMERIC =
  /^(?:int[248]?|integer|bigint|smallint|numeric|decimal|real|float[48]?|double precision|money|serial|bigserial)$/i
const LINE = 22

function isQueryError(value: unknown): value is QueryError {
  return (
    typeof value === 'object' &&
    value !== null &&
    'message' in value &&
    typeof value.message === 'string'
  )
}

/**
 * A value as it reads in a CSV cell: quotes doubled, and quoted when it holds a comma, quote or
 * line break.
 */
function csvCell(value: unknown) {
  const text =
    value == null
      ? ''
      : typeof value === 'string'
        ? value
        : value instanceof Date
          ? value.toISOString()
          : JSON.stringify(value)
  return /[",\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text
}

/**
 * A SQL console: an editor with line numbers and highlighting, Run on ⌘ or Ctrl and Enter, and the
 * result in a grid with each column's type, the row count and the time it took. A failed query
 * keeps the last result and marks the line the error points at. The result exports as CSV.
 */
export function QueryConsole({
  onRun,
  defaultQuery = '',
  defaultResult,
  label = 'Query',
  resultHeight = 280,
  exportName = 'query-result',
  className,
}: QueryConsoleProps) {
  const [sql, setSql] = useState(defaultQuery)
  const [result, setResult] = useState<QueryResult | undefined>(defaultResult)
  const [error, setError] = useState<QueryError | null>(null)
  const [running, setRunning] = useState(false)
  const lines = sql.split('\n')

  const run = async () => {
    if (running || !sql.trim()) return
    setRunning(true)
    setError(null)
    try {
      setResult(await onRun(sql))
    } catch (err) {
      setError(
        isQueryError(err)
          ? err
          : { message: err instanceof Error ? err.message : 'The query failed.' },
      )
    } finally {
      setRunning(false)
    }
  }

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
      event.preventDefault()
      void run()
    } else if (event.key === 'Tab' && !event.shiftKey) {
      // Two spaces, as SQL is usually indented; Shift+Tab still leaves the editor.
      event.preventDefault()
      const area = event.currentTarget
      const { selectionStart, selectionEnd } = area
      const next = `${sql.slice(0, selectionStart)}  ${sql.slice(selectionEnd)}`
      setSql(next)
      requestAnimationFrame(() => area.setSelectionRange(selectionStart + 2, selectionStart + 2))
    }
  }

  const exportCsv = () => {
    if (!result) return
    const csv = [
      result.columns.map((column) => csvCell(column.name)).join(','),
      ...result.rows.map((row) =>
        result.columns.map((column) => csvCell(row[column.name])).join(','),
      ),
    ].join('\n')
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }))
    const link = document.createElement('a')
    link.href = url
    link.download = `${exportName}.csv`
    link.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div
      className={cn(
        'grid min-w-0 overflow-hidden rounded-card border border-line bg-surface font-body text-ink shadow-card',
        className,
      )}
    >
      <div className="relative flex max-h-72 min-h-32 overflow-auto bg-inset font-mono text-[13px]">
        <div
          aria-hidden="true"
          className="sticky left-0 z-1 flex-none border-r border-line-soft bg-inset py-2.5 text-right text-ink-2 tabular-nums select-none"
        >
          {lines.map((_, index) => {
            const marked = error?.line === index + 1
            return (
              <div
                // Lines are numbered by position.
                // oxlint-disable-next-line react/no-array-index-key
                key={index}
                className={cn('relative px-3', marked && 'bg-red-tint text-red')}
                style={{ height: LINE, lineHeight: `${LINE}px` }}
              >
                {marked ? <span className="absolute inset-y-0 left-0 w-0.5 bg-red" /> : null}
                {index + 1}
              </div>
            )
          })}
        </div>
        {/* The highlighted copy sits under a transparent textarea, so the caret and selection stay native. */}
        <div className="relative w-max min-w-0 flex-1">
          {error?.line ? (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bg-red-tint"
              style={{ top: 10 + (error.line - 1) * LINE, height: LINE }}
            />
          ) : null}
          <pre
            aria-hidden="true"
            className="pointer-events-none relative m-0 px-3 py-2.5 whitespace-pre text-ink"
            style={{ lineHeight: `${LINE}px` }}
          >
            {highlightCode(sql, 'sql')}
            {'\n'}
          </pre>
          <textarea
            aria-label={label}
            aria-invalid={error ? true : undefined}
            value={sql}
            spellCheck={false}
            autoCapitalize="off"
            autoCorrect="off"
            wrap="off"
            onChange={(event) => setSql(event.target.value)}
            onKeyDown={onKeyDown}
            className="absolute inset-0 m-0 h-full w-full resize-none overflow-hidden border-0 bg-transparent px-3 py-2.5 font-mono text-[13px] whitespace-pre text-transparent caret-ink outline-none [--focus-outline-offset:-2px] selection:bg-accent-tint selection:text-transparent"
            style={{ lineHeight: `${LINE}px` }}
          />
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2 border-y border-line-soft px-3 py-2">
        <Button
          size="sm"
          onClick={() => {
            void run()
          }}
          disabled={running || !sql.trim()}
        >
          {running ? (
            <Spinner size="xs" tone="current" />
          ) : (
            <Play size={14} strokeWidth={2} aria-hidden="true" />
          )}
          Run
        </Button>
        <span className="text-xs text-ink-2">⌘ Enter</span>
        <span role="status" className="ml-auto flex min-w-0 items-center gap-1.5 text-xs">
          {error ? (
            <>
              <CircleAlert
                size={14}
                strokeWidth={2}
                className="flex-none text-red"
                aria-hidden="true"
              />
              <span className="min-w-0 truncate text-red">
                {error.line ? `Line ${error.line}: ` : ''}
                {error.message}
              </span>
            </>
          ) : running ? (
            <span className="text-ink-2">Running…</span>
          ) : result ? (
            <span className="text-ink-2 tabular-nums">
              {result.rows.length} {result.rows.length === 1 ? 'row' : 'rows'} ·{' '}
              {result.durationMs < 1000
                ? `${Math.round(result.durationMs)} ms`
                : `${(result.durationMs / 1000).toFixed(2)} s`}
            </span>
          ) : null}
        </span>
        <Button size="sm" variant="ghost" onClick={exportCsv} disabled={!result}>
          <Download size={14} strokeWidth={1.8} aria-hidden="true" />
          Export CSV
        </Button>
      </div>
      {result ? (
        <DataGrid
          label="Query result"
          className="rounded-none border-0"
          rows={result.rows.map((row, index) => ({ ...row, __row: String(index) }))}
          rowKey="__row"
          height={resultHeight}
          rowHeight={32}
          columns={result.columns.map((column) => ({
            key: column.name,
            label: column.name,
            hint: column.type,
            numeric: NUMERIC.test(column.type),
            width: Math.max(120, column.name.length * 9 + column.type.length * 7 + 48),
          }))}
        />
      ) : (
        <p className="m-0 px-3 py-6 text-center text-sm text-ink-2">
          Run a query to see its result.
        </p>
      )}
    </div>
  )
}

export default QueryConsole
