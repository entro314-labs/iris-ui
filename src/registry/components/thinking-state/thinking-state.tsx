'use client'

import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'

import { ProvidedLink } from '@/lib/provider'
import { cn } from '@/lib/utils'

/* ─────────────────────────────────────────────────────────
 * THINKING — expandable agent trace, four variants
 *
 *   Steps      step list with spinner → muted checks
 *   Reasoning  prose reasoning that expands, then settles
 *   Search     web-search trace: query + sources read
 *   Coding     tool trace: files read, edits, commands
 *
 * The trace runs once, settles, and remains expandable. With
 * `working` it follows your work instead of a timer.
 * ───────────────────────────────────────────────────────── */

const STAGES = [800, 600, 1800, 2600, 1600]

function useSequence(steps: number[], running: boolean) {
  const [stage, setStage] = useState(0)
  useEffect(() => {
    if (!running || stage >= steps.length - 1) return
    const t = setTimeout(() => setStage((s) => s + 1), steps[stage])
    return () => clearTimeout(t)
  }, [stage, steps, running])
  return stage
}

export interface ThinkingRow {
  /** Identifies the row when two share a `primary`; the `primary` otherwise. */
  key?: string
  primary: string
  secondary?: string
  mono?: boolean
  add?: number
  del?: number
  href?: string
  /** Background and text utilities of a Search row's dot, such as `bg-green text-on-status`. */
  tone?: string
}

/* a CapyDB agent preparing a migration */
const VARIANTS: Record<
  string,
  { active: string; done: string; rows: ThinkingRow[]; query?: string; more?: string }
> = {
  Steps: {
    active: 'Thinking',
    done: 'Thought for 4 seconds',
    rows: [
      { primary: 'Reading the shop schema' },
      { primary: 'Checking connection limits' },
      { primary: 'Comparing restore points', secondary: '6 backups' },
      { primary: 'Writing the migration plan' },
    ],
  },
  Reasoning: {
    active: 'Thinking',
    done: 'Thought for 4 seconds',
    rows: [
      { primary: 'shop uses 18 of 30 connections, so a preview database still leaves headroom.' },
      { primary: 'I should run migration 0042 on a preview before it touches production.' },
    ],
  },
  Search: {
    active: 'Searching the docs',
    done: 'Searched the docs',
    query: 'point-in-time restore window',
    more: '+7 more',
    rows: [
      { primary: 'Restore points and backups', secondary: 'docs.capydb.example', href: '#' },
      { primary: 'Preview databases', secondary: 'docs.capydb.example', href: '#' },
      { primary: 'Pause when idle', secondary: 'changelog.capydb.example', href: '#' },
    ],
  },
  Coding: {
    active: 'Running tools',
    done: 'Ran 3 tools',
    rows: [
      { primary: 'Read', secondary: 'schema.sql', mono: true },
      { primary: 'Edit', secondary: '0042_add_index.sql', mono: true, add: 74, del: 41 },
      { primary: 'Run', secondary: 'npm run migrate', mono: true },
    ],
  },
}

function Dot({ tone }: { tone: string }) {
  return (
    <span className={`flex size-3.5 shrink-0 items-center justify-center rounded-full ${tone}`}>
      <svg
        width="9"
        height="9"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
      >
        <circle cx="12" cy="12" r="9" />
        <path d="M3.5 12h17M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" />
      </svg>
    </span>
  )
}

const TONES = ['bg-accent text-on-accent', 'bg-orange text-ink', 'bg-green text-on-status']

export default function ThinkingState({
  variant = 'Steps',
  working: workingProp,
  onSettled,
  rows,
  query,
  note,
  more,
  active,
  done,
  icon,
  className,
}: {
  variant?: string
  /**
   * Whether the work is still going on. Set it to drive the trace from your own state: it is open
   * while true and folds once false. Left out, a built-in timeline plays once.
   */
  working?: boolean
  onSettled?: () => void
  /** Override the built-in trace content (keeps the primitive reusable) */
  rows?: ThinkingRow[]
  /** What was searched for, above the rows. */
  query?: string
  /** A quieter line under the query, such as the other terms that were tried. */
  note?: string
  /** A line after the rows for what they leave out, such as "+7 more". */
  more?: string
  active?: string
  done?: string
  /** Override the header glyph (defaults to the sparkle) */
  icon?: ReactNode
  className?: string
}) {
  const live = workingProp !== undefined
  const stage = useSequence(STAGES, !live)
  const [manualExpanded, setManualExpanded] = useState<boolean | null>(null)
  const [selectedTool, setSelectedTool] = useState<string | null>(null)
  const base = VARIANTS[variant] ?? VARIANTS.Steps
  const v = {
    ...base,
    rows: rows ?? base!.rows,
    // the built-in query and count belong to the built-in rows
    query: query ?? (rows ? undefined : base!.query),
    more: more ?? (rows ? undefined : base!.more),
    active: active ?? base!.active,
    done: done ?? base!.done,
  }
  const working = workingProp ?? stage < 3
  const autoExpanded = live ? working : stage >= 1 && stage < 4
  const expanded = manualExpanded ?? autoExpanded
  const shownByTimeline = stage < 2 ? 0 : stage === 2 ? Math.min(2, v.rows.length) : v.rows.length
  const visible = live ? v.rows.length : shownByTimeline
  const traceRef = useRef<HTMLDivElement>(null)
  const [lineHeight, setLineHeight] = useState(0)
  useLayoutEffect(() => {
    if (traceRef.current) setLineHeight(traceRef.current.offsetHeight)
  }, [visible, expanded, variant, stage, v.query, note])

  /* let embedders sequence content after the trace settles */
  const settledRef = useRef(false)
  useEffect(() => {
    if (working || settledRef.current) return
    settledRef.current = true
    onSettled?.()
  }, [working, onSettled])

  return (
    <div
      key={variant}
      className={cn('flex w-full max-w-95 flex-col', className)}
      style={{
        // the timeline reserves its room up front; your own trace grows with its rows
        minHeight: !live && (working || expanded) ? 176 : undefined,
        transition: 'min-height var(--duration-considered) var(--ease-standard)',
      }}
    >
      {/* header — shared across variants */}
      <button
        type="button"
        aria-expanded={expanded}
        onClick={() => setManualExpanded((current) => !(current ?? autoExpanded))}
        className="-mx-1.5 flex w-fit items-center gap-2 rounded-button px-1.5 py-1 transition-colors duration-instant hover:bg-hover-2"
      >
        {icon ? (
          <span
            className="flex shrink-0 transition-colors duration-fast"
            style={{ color: working ? 'var(--ink-2)' : 'var(--ink-3)' }}
          >
            {icon}
          </span>
        ) : (
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill={working ? 'var(--ink-2)' : 'var(--ink-3)'}
          >
            <path d="M12 2l2.4 7.2L22 12l-7.6 2.8L12 22l-2.4-7.2L2 12l7.6-2.8z" />
          </svg>
        )}
        <output className="contents">
          {working ? (
            <span className="animate-thinking-state-shimmer bg-[linear-gradient(90deg,var(--ink-3)_35%,var(--ink)_50%,var(--ink-3)_65%)] bg-size-[200%_100%] bg-clip-text text-label font-medium whitespace-nowrap text-transparent">
              {v.active}
            </span>
          ) : (
            <span className="animate-thinking-state-done-in text-label font-medium whitespace-nowrap text-ink-2">
              {v.done}
            </span>
          )}
        </output>
        <svg
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="var(--ink-3)"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="transition-transform duration-standard"
          style={{ transform: expanded ? 'rotate(180deg)' : 'rotate(0)' }}
        >
          <path d="M6 9l6 6 6-6" />
        </svg>
      </button>

      {/* expandable trace */}
      <div
        className="grid transition-[grid-template-rows,opacity] duration-considered ease-standard"
        style={{
          gridTemplateRows: expanded ? '1fr' : '0fr',
          opacity: expanded ? 1 : 0,
        }}
      >
        <div className="overflow-hidden" inert={!expanded}>
          <div className="relative mt-1 ml-[5px] pl-4">
            <span
              aria-hidden
              className="absolute left-[3px] w-px bg-line"
              style={{
                top: -8,
                height: lineHeight ? lineHeight - 2 : 0,
                transition: 'height var(--duration-considered) var(--ease-standard)',
              }}
            />
            <div ref={traceRef} className="flex flex-col gap-1 py-1">
              {v.query && (
                <div
                  className={cn(
                    'flex min-h-6 items-start gap-2 px-1.5',
                    expanded && 'animate-thinking-state-query-in',
                  )}
                >
                  <svg
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="var(--ink-3)"
                    strokeWidth="2"
                    strokeLinecap="round"
                    className="mt-0.5 shrink-0"
                    aria-hidden="true"
                  >
                    <circle cx="11" cy="11" r="7" />
                    <path d="M21 21l-4.3-4.3" />
                  </svg>
                  <span className="flex min-w-0 flex-col text-label-sm text-ink-2">
                    <span>{v.query}</span>
                    {note && <span className="text-xs">{note}</span>}
                  </span>
                </div>
              )}
              {v.rows.slice(0, visible).map((row, i) => {
                const content = (
                  <>
                    {variant === 'Search' && <Dot tone={row.tone ?? TONES[i % 3]!} />}
                    {variant === 'Steps' &&
                      (i < visible - 1 || !working ? (
                        <svg
                          width="14"
                          height="14"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="var(--ink-3)"
                          strokeWidth="2.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          className="shrink-0"
                        >
                          <path d="M20 6L9 17l-5-5" />
                        </svg>
                      ) : (
                        <span className="size-3 shrink-0 animate-thinking-state-spin rounded-full border-[1.5px] border-line-strong border-t-ink-2" />
                      ))}
                    <span
                      className={cn(
                        'min-w-0 truncate text-label-sm',
                        variant === 'Reasoning'
                          ? 'leading-relaxed whitespace-normal text-ink-2'
                          : 'font-medium text-ink',
                        variant === 'Search' &&
                          "relative inline-block after:absolute after:inset-x-0 after:-bottom-px after:h-px after:origin-left after:scale-x-0 after:bg-current after:transition-transform after:duration-standard after:ease-link after:content-[''] group-hover/source:after:scale-x-100 group-focus-visible/source:after:scale-x-100",
                      )}
                    >
                      {row.primary}
                    </span>
                    {row.secondary && (
                      <span
                        className={`shrink-0 text-caption text-ink-3 ${row.mono ? 'font-code' : ''}`}
                      >
                        {row.secondary}
                      </span>
                    )}
                    {row.add !== undefined && (
                      <span className="shrink-0 font-code text-caption tabular-nums">
                        <span className="text-green">+{row.add}</span>{' '}
                        <span className="text-red">−{row.del}</span>
                      </span>
                    )}
                  </>
                )
                const rowClass =
                  'flex min-h-7 w-full animate-thinking-state-row-in items-center gap-2 rounded-chip px-1.5 py-0.5 text-left'
                const animation = { animationDelay: `${i * 120}ms` }

                if (variant === 'Search') {
                  const source = {
                    target: '_blank',
                    rel: 'noreferrer',
                    className: `group/source ${rowClass} transition-colors duration-fast hover:bg-hover`,
                    style: animation,
                  }
                  return row.href ? (
                    <ProvidedLink key={row.key ?? row.primary} {...source} href={row.href}>
                      {content}
                    </ProvidedLink>
                  ) : (
                    <a key={row.key ?? row.primary} {...source}>
                      {content}
                    </a>
                  )
                }

                if (variant === 'Coding') {
                  const selected = selectedTool === row.primary
                  return (
                    <button
                      key={row.key ?? row.primary}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => setSelectedTool(selected ? null : row.primary)}
                      className={`${rowClass} transition-colors duration-fast ${selected ? 'bg-inset' : 'hover:bg-hover'}`}
                      style={animation}
                    >
                      {content}
                    </button>
                  )
                }

                return (
                  <div key={row.key ?? row.primary} className={rowClass} style={animation}>
                    {content}
                  </div>
                )
              })}
              {v.more && !working && (
                <span className="animate-thinking-state-more-in text-xs/[inherit] text-ink-2">
                  {v.more}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
