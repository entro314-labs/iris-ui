'use client'

import { Check, ChevronRight, Undo2, X } from 'lucide-react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useEffect, useId, useMemo, useRef, useState } from 'react'

import { contentMotion, contentStill, panelMotion, panelStill } from '@/lib/collapse-motion'
import { motionTokens } from '@/lib/motion-tokens'
import { usePointerFocus } from '@/lib/use-pointer-focus'
import { cn } from '@/lib/utils'
import { Button } from '@/registry/components/button/button'
import { DiffViewer, diffStat, lineDiff } from '@/registry/components/diff-viewer/diff-viewer'
import type { DiffLine, DiffVerdict } from '@/registry/components/diff-viewer/diff-viewer'

/** One file an agent edited, before and after. */
export interface ChangesetFile {
  /** The file's path, which also keys it. The folder part is set in a quieter tone. */
  path: string
  /** The file as it was. "" for a file the agent created, which shows a New tag. */
  before: string
  /** The file as the agent leaves it. */
  after: string
}

/** Text on the review. The functions receive counts or the file's path. */
export interface ChangesetReviewLabels {
  changed: (count: number) => string
  writing: string
  kept: (kept: number, total: number) => string
  acceptAll: string
  rejectAll: string
  accept: (path: string) => string
  reject: (path: string) => string
  undo: (path: string) => string
  accepted: string
  rejected: string
  created: string
  waiting: string
}

const DEFAULT_LABELS: ChangesetReviewLabels = {
  changed: (count) => `${count} ${count === 1 ? 'file' : 'files'} changed`,
  writing: 'Editing files',
  kept: (kept, total) => `${kept} of ${total} kept`,
  acceptAll: 'Accept all',
  rejectAll: 'Reject all',
  accept: (path) => `Accept ${path}`,
  reject: (path) => `Reject ${path}`,
  undo: (path) => `Undo for ${path}`,
  accepted: 'Accepted',
  rejected: 'Reverted',
  created: 'New',
  waiting: 'Waiting for edits',
}

/* An agent's edit across a notdocs project: a new decision, the spec it settles and the roadmap. */
const FILES: ChangesetFile[] = [
  {
    path: 'decisions/use-capydb-for-the-hosted-index.md',
    before: '',
    after: `# Use CapyDB for the hosted index

Status: accepted · Date: 2026-10-22

Search reads from a hosted index in a CapyDB cell in EU North.`,
  },
  {
    path: 'specs/search.md',
    before: `# Search

Status: draft · Owner: stelios

## Scope
- Title and path match, ranked by recency
- Filters for type and status
- Results in under 200 ms for 5,000 documents`,
    after: `# Search

Status: review · Owner: stelios

## Scope
- Title and path match, ranked by recency
- Body text match with highlighted snippets
- Filters for type and status
- Results in under 150 ms for 10,000 documents`,
  },
  {
    path: 'Roadmap.md',
    before: `## Now
- Add login

## Next
- Search across documents
- Custom domains`,
    after: `## Now
- Add login
- Search across documents

## Next
- Custom domains`,
  },
]

export interface ChangesetReviewProps {
  /** The files the agent edited, in the order it wrote them. */
  files?: ChangesetFile[]
  /**
   * The agent is still writing: the last file stays open while it grows, and the decisions wait.
   * Pass `files` as they arrive.
   */
  writing?: boolean
  /** Called when a file is accepted, rejected, or put back to pending with Undo. */
  onDecision?: (path: string, decision: DiffVerdict) => void
  labels?: Partial<ChangesetReviewLabels>
  className?: string
}

/** Five blocks for a file's share of added against removed lines; the counts beside it say the same. */
function ChangeBar({ added, removed }: { added: number; removed: number }) {
  const total = added + removed
  const green = total === 0 ? 0 : Math.round((added / total) * 5)
  return (
    <span aria-hidden="true" className="hidden gap-px sm:flex">
      {[0, 1, 2, 3, 4].map((block) => (
        <span
          key={block}
          className={cn(
            'size-1.5 rounded-mark',
            total === 0 ? 'bg-line-strong' : block < green ? 'bg-green' : 'bg-red',
          )}
        />
      ))}
    </span>
  )
}

/**
 * The files an agent changed, each decided on its own: accept or reject it from its row, open it
 * into its diff, and undo a decision. Accept all and Reject all settle the rest at once, and the
 * title turns into how many files were kept.
 */
export function ChangesetReview({
  files = FILES,
  writing = false,
  onDecision,
  labels,
  className,
}: ChangesetReviewProps) {
  const t = { ...DEFAULT_LABELS, ...labels }
  const reduced = useReducedMotion() ?? false
  const listId = useId()
  const rootRef = useRef<HTMLElement>(null)
  const pointerFocus = usePointerFocus()
  const diffs = useMemo(
    () =>
      files.map((file) => {
        const lines: DiffLine[] = lineDiff(file.before, file.after)
        return { lines, ...diffStat(lines) }
      }),
    [files],
  )
  const [decisions, setDecisions] = useState<Partial<Record<string, DiffVerdict>>>({})
  const [opened, setOpened] = useState<Partial<Record<string, boolean>>>({})
  const decisionOf = (path: string): DiffVerdict => decisions[path] ?? 'pending'
  const decide = (path: string, decision: DiffVerdict) => {
    setDecisions((current) => ({ ...current, [path]: decision }))
    onDecision?.(path, decision)
  }

  const pending = files.filter((file) => decisionOf(file.path) === 'pending')
  const kept = files.filter((file) => decisionOf(file.path) === 'accepted').length
  const allDecided = !writing && files.length > 0 && pending.length === 0
  // While the agent writes, only the file it is writing is open.
  const writingPath = writing ? files.at(-1)?.path : undefined
  const isOpen = (path: string) =>
    writingPath === undefined ? (opened[path] ?? false) : path === writingPath
  const totals = diffs.reduce(
    (sum, diff) => ({ added: sum.added + diff.added, removed: sum.removed + diff.removed }),
    { added: 0, removed: 0 },
  )

  // The pressed button leaves with its group, so focus moves to the one that replaces it.
  const focusNext = useRef<{ path: string; target: 'undo' | 'accept' } | null>(null)
  const takeFocus = (path: string, target: 'undo' | 'accept') => (node: HTMLElement | null) => {
    if (!node || focusNext.current?.path !== path || focusNext.current.target !== target) return
    focusNext.current = null
    pointerFocus.focus(node)
  }
  const decideFrom = (path: string, decision: DiffVerdict) => {
    focusNext.current = { path, target: decision === 'pending' ? 'accept' : 'undo' }
    decide(path, decision)
  }
  // Accept all and Reject all leave with the header buttons; focus moves to the first Undo.
  const bulkFocus = useRef(false)
  const decideAll = (decision: DiffVerdict) => {
    bulkFocus.current = rootRef.current?.contains(document.activeElement) ?? false
    for (const file of pending) decide(file.path, decision)
  }
  useEffect(() => {
    if (!allDecided || !bulkFocus.current) return
    bulkFocus.current = false
    pointerFocus.focus(rootRef.current?.querySelector<HTMLElement>('[data-undo]'))
  }, [allDecided, pointerFocus])

  const title = writing
    ? t.writing
    : allDecided
      ? t.kept(kept, files.length)
      : t.changed(files.length)
  const swapIn = reduced
    ? { duration: 0 }
    : { duration: motionTokens.duration.standard, ease: [...motionTokens.ease.enter] as const }
  const swapOut = reduced
    ? { duration: 0 }
    : { duration: motionTokens.duration.exit, ease: [...motionTokens.ease.standard] as const }
  const blur = reduced ? 'none' : `blur(${motionTokens.blur.subtle}px)`
  const crossfade = {
    initial: { opacity: 0, filter: blur },
    animate: { opacity: 1, filter: reduced ? 'none' : 'blur(0px)', transition: swapIn },
    exit: { opacity: 0, filter: blur, transition: swapOut },
  }

  return (
    <section
      ref={rootRef}
      aria-label={title}
      className={cn('w-full max-w-lg min-w-0 rounded-window bg-canvas p-1', className)}
    >
      <div className="flex min-h-10 items-center gap-2 py-1 pr-1 pl-3">
        <output className="relative text-label font-medium text-ink">
          <AnimatePresence initial={false} mode="popLayout">
            <motion.span key={title} className="inline-block whitespace-nowrap" {...crossfade}>
              {title}
            </motion.span>
          </AnimatePresence>
        </output>
        <motion.span
          layout={reduced ? false : 'position'}
          transition={motionTokens.spring.snappy}
          className="font-code text-xs tabular-nums"
          aria-label={`${totals.added} added, ${totals.removed} removed`}
        >
          <span className="text-green" aria-hidden="true">
            +{totals.added}
          </span>{' '}
          <span className="text-red" aria-hidden="true">
            −{totals.removed}
          </span>
        </motion.span>
        <div className="ml-auto flex min-h-8 items-center">
          <AnimatePresence initial={false} mode="popLayout">
            {!writing && !allDecided && files.length > 0 ? (
              <motion.div key="all" className="flex items-center gap-1" {...crossfade}>
                <Button size="xs" variant="ghost" onClick={() => decideAll('rejected')}>
                  {t.rejectAll}
                </Button>
                <Button size="xs" onClick={() => decideAll('accepted')}>
                  {t.acceptAll}
                </Button>
              </motion.div>
            ) : null}
          </AnimatePresence>
        </div>
      </div>
      <ul
        id={listId}
        className="m-0 list-none overflow-hidden rounded-card bg-surface p-0 shadow-card"
      >
        <AnimatePresence initial={false}>
          {files.map((file, index) => {
            const decision = decisionOf(file.path)
            const open = isOpen(file.path) && decision === 'pending'
            const busy = file.path === writingPath
            const { lines, added, removed } = diffs[index]!
            const slash = file.path.lastIndexOf('/')
            const panelId = `${listId}-${index}`
            return (
              <motion.li
                key={file.path}
                className="overflow-hidden border-t border-line-soft first:border-t-0"
                initial={reduced ? false : { height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={
                  reduced
                    ? { duration: 0 }
                    : { height: motionTokens.spring.smooth, opacity: swapIn }
                }
              >
                <div className="flex min-h-11 items-center gap-2 py-1.5 pr-1.5 pl-1.5">
                  <button
                    type="button"
                    aria-expanded={open}
                    aria-controls={panelId}
                    disabled={decision !== 'pending' || busy}
                    onClick={() => setOpened((current) => ({ ...current, [file.path]: !open }))}
                    className="flex min-h-8 min-w-0 flex-1 cursor-pointer items-center gap-2 rounded-button border-0 bg-transparent px-2 text-left transition-colors duration-fast ease-standard enabled:hover:bg-hover disabled:cursor-default motion-reduce:transition-none"
                  >
                    <ChevronRight
                      size={14}
                      strokeWidth={2}
                      aria-hidden="true"
                      className={cn(
                        'flex-none text-ink-3 transition-[rotate,opacity] duration-fast ease-standard motion-reduce:transition-none',
                        open && 'rotate-90',
                        decision !== 'pending' && 'opacity-0',
                      )}
                    />
                    <span
                      className={cn(
                        'min-w-0 truncate font-code text-label-sm transition-colors duration-fast ease-standard',
                        decision === 'rejected' && 'line-through decoration-ink-3',
                      )}
                    >
                      <span className="text-ink-3">{file.path.slice(0, slash + 1)}</span>
                      <span className={decision === 'rejected' ? 'text-ink-3' : 'text-ink'}>
                        {file.path.slice(slash + 1)}
                      </span>
                    </span>
                    {file.before === '' ? (
                      <span
                        className={cn(
                          'flex-none rounded-chip bg-green-tint px-1.5 text-micro leading-4 font-medium text-green transition-opacity duration-fast ease-standard',
                          decision === 'rejected' && 'opacity-0',
                        )}
                      >
                        {t.created}
                      </span>
                    ) : null}
                  </button>
                  <AnimatePresence initial={false} mode="popLayout">
                    {decision === 'pending' ? (
                      <motion.div key="ask" className="flex items-center gap-2" {...crossfade}>
                        <span
                          className="font-code text-xs tabular-nums"
                          aria-label={`${added} added, ${removed} removed`}
                        >
                          <span className="text-green" aria-hidden="true">
                            +{added}
                          </span>{' '}
                          <span className="text-red" aria-hidden="true">
                            −{removed}
                          </span>
                        </span>
                        <ChangeBar added={added} removed={removed} />
                        {/* Kept in the layout while the file is written, so the counts never jump. */}
                        <span
                          className={cn(
                            'flex items-center transition-opacity duration-fast ease-standard',
                            busy && 'opacity-0',
                          )}
                          inert={busy}
                        >
                          <Button
                            size="xs"
                            variant="ghost"
                            aria-label={t.reject(file.path)}
                            className="not-disabled:hover:text-red"
                            onClick={() => decideFrom(file.path, 'rejected')}
                          >
                            <X size={14} strokeWidth={2} aria-hidden="true" />
                          </Button>
                          <Button
                            ref={takeFocus(file.path, 'accept')}
                            size="xs"
                            variant="ghost"
                            aria-label={t.accept(file.path)}
                            className="not-disabled:hover:text-green"
                            onClick={() => decideFrom(file.path, 'accepted')}
                          >
                            <Check size={14} strokeWidth={2} aria-hidden="true" />
                          </Button>
                        </span>
                      </motion.div>
                    ) : (
                      <motion.div
                        key="decided"
                        className="flex items-center gap-1.5"
                        {...crossfade}
                      >
                        <span
                          className={cn(
                            'text-xs',
                            decision === 'accepted' ? 'text-green' : 'text-ink-2',
                          )}
                        >
                          {decision === 'accepted' ? t.accepted : t.rejected}
                        </span>
                        <Button
                          ref={takeFocus(file.path, 'undo')}
                          size="xs"
                          variant="ghost"
                          aria-label={t.undo(file.path)}
                          data-undo=""
                          onClick={() => decideFrom(file.path, 'pending')}
                        >
                          <Undo2 size={14} strokeWidth={2} aria-hidden="true" />
                        </Button>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
                <motion.div
                  id={panelId}
                  className="overflow-hidden"
                  variants={reduced ? panelStill : panelMotion}
                  initial={false}
                  animate={open ? 'open' : 'closed'}
                  inert={!open}
                >
                  <motion.div
                    className="px-2 pb-2"
                    variants={reduced ? contentStill : contentMotion}
                  >
                    <DiffViewer lines={lines} header={false} maxHeight={280} />
                  </motion.div>
                </motion.div>
              </motion.li>
            )
          })}
          {files.length === 0 ? (
            <motion.li
              key="waiting"
              className="flex min-h-11 items-center overflow-hidden px-3 text-sm text-ink-3"
              initial={reduced ? false : { height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={reduced ? { duration: 0 } : swapIn}
            >
              {t.waiting}
            </motion.li>
          ) : null}
        </AnimatePresence>
      </ul>
    </section>
  )
}

export default ChangesetReview
