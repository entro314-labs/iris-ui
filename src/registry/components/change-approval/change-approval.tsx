'use client'

import { ArrowRight, Check, CircleAlert, FilePen, TriangleAlert, X } from 'lucide-react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useId, useMemo, useState } from 'react'
import type { ReactNode } from 'react'

import { motionTokens } from '@/lib/motion-tokens'
import { cn } from '@/lib/utils'
import { Button } from '@/registry/components/button/button'
import { Chip } from '@/registry/components/chip/chip'
import {
  DiffViewer,
  applyHunks,
  diffHunks,
  lineDiff,
} from '@/registry/components/diff-viewer/diff-viewer'
import type { DiffVerdict } from '@/registry/components/diff-viewer/diff-viewer'
import { Spinner } from '@/registry/components/spinner/spinner'
import { StatusPill } from '@/registry/components/status-pill/status-pill'
import type { StatusPillTone } from '@/registry/components/status-pill/status-pill'

/** One property the write would change. An empty `from` is a new property; an empty `to` removes it. */
export interface PropertyChange {
  key: string
  from?: string
  to?: string
}

/**
 * What became of the write: approved as proposed, denied, applied with some changes left out,
 * failed, or refused because the file changed underneath since the agent read it.
 */
export type ChangeApprovalStatus = 'approved' | 'denied' | 'edited' | 'error' | 'stale'

/** Text on the card. `apply`, `kept`, `left` and `decided` receive counts. */
export interface ChangeApprovalLabels {
  approve: string
  deny: string
  apply: (count: number) => string
  kept: (kept: number, total: number) => string
  waiting: string
  /** Review mode: the footer while changes wait for a verdict, and once every one has one. */
  left: (left: number, total: number) => string
  decided: (accepted: number, rejected: number) => string
  acceptAll: string
  rejectAll: string
  /** Review mode: the primary action when every change was rejected. */
  discard: string
  /** While the agent is still writing. */
  writing: string
  removed: string
  body: string
  approved: string
  denied: string
  edited: string
  error: string
  stale: string
}

const DEFAULT_LABELS: ChangeApprovalLabels = {
  approve: 'Approve',
  deny: 'Deny',
  apply: (count) => `Apply ${count} ${count === 1 ? 'change' : 'changes'}`,
  kept: (kept, total) => `${kept} of ${total} ${total === 1 ? 'change' : 'changes'} kept`,
  waiting: 'Nothing is written until you approve.',
  left: (left, total) => `${left} of ${total} left to review`,
  decided: (accepted, rejected) => `${accepted} accepted · ${rejected} rejected`,
  acceptAll: 'Accept all',
  rejectAll: 'Reject all',
  discard: 'Discard all',
  writing: 'Writing changes',
  removed: 'removed',
  body: 'Body',
  approved: 'Approved',
  denied: 'Denied',
  edited: 'Applied with edits',
  error: 'Couldn’t apply the change',
  stale: 'The file changed underneath',
}

const pills: Record<ChangeApprovalStatus, { tone: StatusPillTone; icon: ReactNode }> = {
  approved: { tone: 'green', icon: <Check strokeWidth={2.5} /> },
  edited: { tone: 'green', icon: <Check strokeWidth={2.5} /> },
  denied: { tone: 'neutral', icon: <X strokeWidth={2.5} /> },
  error: { tone: 'red', icon: <CircleAlert strokeWidth={2.25} /> },
  stale: { tone: 'orange', icon: <TriangleAlert strokeWidth={2.25} /> },
}

/* An agent's edit to the notdocs task "Add login". */
const BEFORE = `# Add login

Sign in with email and a one-time code.

## Acceptance
- /sign-in opens the workspace
- A wrong code shows an error under the field
- Sessions last 30 days

## Notes
- Rate limit: 5 codes per hour per email`

const AFTER = `# Add login

Sign in with email and a one-time code.

## Acceptance
- /sign-in and /sign-up open the workspace
- A wrong code shows an error under the field
- Sessions last 30 days
- Signing out ends the session on every device

## Notes
- Rate limit: 5 codes per hour per email
- Codes expire after 10 minutes`

const PROPERTIES: PropertyChange[] = [
  { key: 'status', from: 'doing', to: 'review' },
  { key: 'reviewer', to: 'katerina' },
]

export interface ChangeApprovalProps {
  /** What the agent wants to do, such as "Update Add login". */
  title?: string
  /** Who proposes the write, such as "claude-code@agent". */
  actor?: string
  /** The file the write touches. */
  path?: string
  /**
   * The body as the agent last read it. Pass "" for a new document, and "" for both texts when only
   * properties change.
   */
  before?: string
  /** The body the agent proposes. */
  after?: string
  /** Properties the write would change, shown as "key: old → new". */
  properties?: PropertyChange[]
  /** The outcome. Without it, the card shows the outcome of the last press itself. */
  status?: ChangeApprovalStatus
  /**
   * Each body change is accepted or rejected on its own, by pointer or keyboard, instead of
   * toggled. The footer counts down what is left and offers Reject all and Accept all; once every
   * change has a verdict, it offers Apply N changes (also on Enter), or Discard all when none was
   * accepted.
   */
  review?: boolean
  /** The agent is still writing: the diff follows `after` as it grows, and the answers wait. */
  writing?: boolean
  /**
   * Called with the indices of the kept changes and the body rebuilt from them (the proposed body
   * when all are kept).
   */
  onApprove?: (kept: number[], body: string) => void
  onDeny?: () => void
  labels?: Partial<ChangeApprovalLabels>
  className?: string
}

/**
 * Approves an agent's write before it happens. The card shows the change itself: the properties
 * that move, and the body as a diff whose changes can each be kept or left out. Approve sends the
 * kept changes; with some left out it reads "Apply N changes". Once answered, the footer shows the
 * outcome as a status pill. With `review`, each change is accepted or rejected instead, and the
 * footer counts down to a single Apply.
 */
export function ChangeApproval({
  title = 'Update Add login',
  actor = 'claude-code@agent',
  path = 'tasks/add-login.md',
  before = BEFORE,
  after = AFTER,
  properties = PROPERTIES,
  status,
  review = false,
  writing = false,
  onApprove,
  onDeny,
  labels,
  className,
}: ChangeApprovalProps) {
  const t = { ...DEFAULT_LABELS, ...labels }
  const titleId = useId()
  const reduced = useReducedMotion() ?? false
  const lines = useMemo(() => lineDiff(before, after), [before, after])
  const hunks = useMemo(() => diffHunks(lines), [lines])
  const hasBody = lines.length > 0
  const [chosen, setChosen] = useState<number[] | null>(null)
  // Review mode needs a change to review; with properties alone the card asks as it does by default.
  const reviewing = review && hunks.length > 0
  const [verdicts, setVerdicts] = useState<DiffVerdict[]>([])
  const verdictOf = (index: number): DiffVerdict => verdicts[index] ?? 'pending'
  const left = hunks.filter((hunk) => verdictOf(hunk.index) === 'pending').length
  const resolved = reviewing && !writing && left === 0
  const kept = reviewing
    ? hunks.filter((hunk) => verdictOf(hunk.index) === 'accepted').map((hunk) => hunk.index)
    : (chosen ?? hunks.map((hunk) => hunk.index))
  const partial = kept.length < hunks.length
  const [answer, setAnswer] = useState<ChangeApprovalStatus | null>(null)
  const outcome = status ?? answer
  const asking = outcome === null && !writing

  const approve = () => {
    setAnswer(partial ? 'edited' : 'approved')
    onApprove?.(kept, partial ? applyHunks(before, hunks, kept) : after)
  }
  const deny = () => {
    setAnswer('denied')
    onDeny?.()
  }
  /** Review mode's last step: apply the accepted changes, or deny when none was. */
  const commit = () => (kept.length > 0 ? approve() : deny())
  const decideAll = (verdict: DiffVerdict) =>
    setVerdicts(
      hunks.map((hunk) => (verdictOf(hunk.index) === 'pending' ? verdict : verdictOf(hunk.index))),
    )
  const note = writing
    ? t.writing
    : reviewing
      ? left > 0
        ? t.left(left, hunks.length)
        : t.decided(kept.length, hunks.length - kept.length)
      : hunks.length > 1
        ? t.kept(kept.length, hunks.length)
        : t.waiting
  const swap = reduced
    ? { duration: 0 }
    : { duration: motionTokens.duration.standard, ease: [...motionTokens.ease.enter] as const }

  return (
    // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- Enter bubbles up from the focusable review group in the diff
    <section
      aria-labelledby={titleId}
      // Review mode: Enter applies once every change has a verdict, unless a control takes the key itself.
      onKeyDown={
        resolved && outcome === null
          ? (event) => {
              if (event.key !== 'Enter' || !(event.target instanceof Element)) return
              if (event.target.closest('button, a, input, textarea, select')) return
              event.preventDefault()
              commit()
            }
          : undefined
      }
      className={cn(
        'w-full max-w-full min-w-0 overflow-hidden rounded-card bg-surface shadow-card',
        className,
      )}
    >
      <header className="flex items-start gap-3 border-b border-line-soft px-4 py-3">
        <span
          className="mt-0.5 grid size-7 flex-none place-items-center rounded-control bg-inset text-ink-2"
          aria-hidden="true"
        >
          <FilePen size={15} strokeWidth={1.75} />
        </span>
        <div className="min-w-0 flex-1">
          {/* The base styles balance headings, which would wrap them; the inner span keeps the title on one line. */}
          <h3 id={titleId} className="m-0 text-sm leading-body font-medium text-ink">
            <span className="block truncate">{title}</span>
          </h3>
          <div className="truncate text-xs leading-body text-ink-3">
            {actor}
            {actor && path ? ' · ' : null}
            {path ? <span className="font-code">{path}</span> : null}
          </div>
        </div>
      </header>

      <div className="grid gap-3 p-4">
        {properties.length > 0 ? (
          <ul className="m-0 grid list-none gap-1.5 p-0 text-label leading-body text-ink-2">
            {properties.map((change) => (
              <li key={change.key} className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <Chip>{change.key}</Chip>
                {change.from ? (
                  <>
                    <del className="text-red decoration-[color-mix(in_srgb,var(--red)_55%,transparent)]">
                      <span className="sr-only">from </span>
                      {change.from}
                    </del>
                    <ArrowRight
                      size={13}
                      strokeWidth={1.75}
                      className="text-ink-3"
                      aria-hidden="true"
                    />
                  </>
                ) : null}
                <ins className="font-medium text-green no-underline">
                  <span className="sr-only">to </span>
                  {change.to || t.removed}
                </ins>
              </li>
            ))}
          </ul>
        ) : null}
        {hasBody ? (
          <DiffViewer
            lines={lines}
            title={t.body}
            selectable={!reviewing && asking && hunks.length > 1}
            kept={kept}
            onSelectionChange={setChosen}
            review={reviewing && asking}
            verdicts={verdicts}
            onVerdictsChange={setVerdicts}
            maxHeight={320}
          />
        ) : null}
      </div>

      <footer className="flex min-h-14 items-center border-t border-line-soft px-4 py-2.5">
        <AnimatePresence mode="popLayout" initial={false}>
          {outcome ? (
            <motion.div
              key="outcome"
              role="status"
              initial={
                reduced
                  ? false
                  : { opacity: 0, y: 4, filter: `blur(${motionTokens.blur.subtle}px)` }
              }
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              transition={swap}
            >
              <StatusPill tone={pills[outcome].tone} icon={pills[outcome].icon}>
                {t[outcome]}
              </StatusPill>
            </motion.div>
          ) : (
            <motion.div
              key="ask"
              className="flex w-full flex-wrap items-center justify-between gap-x-3 gap-y-2"
              exit={
                reduced
                  ? { opacity: 0, transition: { duration: 0 } }
                  : { opacity: 0, y: -4, transition: swap }
              }
            >
              <span className="flex min-w-0 items-center gap-2.5 text-label text-ink-3 tabular-nums">
                {reviewing && hunks.length <= 12 ? (
                  // One dash per change, coloured by its verdict; the text beside it says the same.
                  <span className="flex flex-none items-center gap-0.5" aria-hidden="true">
                    {hunks.map((hunk) => {
                      const verdict = verdictOf(hunk.index)
                      return (
                        <span
                          key={hunk.index}
                          className={cn(
                            'h-[3px] w-3 rounded-mark transition-colors duration-fast ease-standard motion-reduce:transition-none',
                            verdict === 'accepted'
                              ? 'bg-green'
                              : verdict === 'rejected'
                                ? 'bg-ink-3'
                                : 'bg-line-strong',
                          )}
                        />
                      )
                    })}
                  </span>
                ) : null}
                {writing ? <Spinner size="xs" tone="muted" label={false} /> : null}
                <AnimatePresence mode="popLayout" initial={false}>
                  <motion.span
                    key={note}
                    className="truncate"
                    initial={reduced ? { opacity: 0 } : { opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={
                      reduced ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, y: -4 }
                    }
                    transition={swap}
                  >
                    {note}
                  </motion.span>
                </AnimatePresence>
              </span>
              {reviewing ? (
                <span className="flex items-center gap-2">
                  <AnimatePresence mode="popLayout" initial={false}>
                    {resolved ? null : (
                      <motion.span
                        key="reject-all"
                        className="flex"
                        exit={
                          reduced
                            ? { opacity: 0, transition: { duration: 0 } }
                            : { opacity: 0, scale: 0.96, transition: swap }
                        }
                      >
                        <Button
                          variant="secondary"
                          size="sm"
                          disabled={writing}
                          onClick={() => decideAll('rejected')}
                        >
                          {t.rejectAll}
                        </Button>
                      </motion.span>
                    )}
                  </AnimatePresence>
                  {/* One button that morphs: Accept all, then Apply N changes or Discard all. */}
                  <Button
                    size="sm"
                    disabled={writing}
                    onClick={resolved ? commit : () => decideAll('accepted')}
                  >
                    {resolved ? (kept.length > 0 ? t.apply(kept.length) : t.discard) : t.acceptAll}
                    {resolved ? (
                      <kbd
                        aria-hidden="true"
                        className="grid h-4 min-w-4 place-items-center rounded-chip bg-[color-mix(in_srgb,var(--on-accent)_20%,transparent)] px-1 font-code text-micro leading-none"
                      >
                        ↵
                      </kbd>
                    ) : null}
                  </Button>
                </span>
              ) : (
                <span className="flex items-center gap-2">
                  <Button variant="secondary" size="sm" disabled={writing} onClick={deny}>
                    {t.deny}
                  </Button>
                  <Button
                    size="sm"
                    disabled={writing || (hunks.length > 0 && kept.length === 0)}
                    onClick={approve}
                  >
                    {partial ? t.apply(kept.length) : t.approve}
                  </Button>
                </span>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </footer>
    </section>
  )
}

export default ChangeApproval
