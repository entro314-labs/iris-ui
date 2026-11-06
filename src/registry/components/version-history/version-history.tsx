'use client'

import { ChevronDown, RotateCcw } from 'lucide-react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useId, useMemo, useState } from 'react'

import { motionTokens } from '@/lib/motion-tokens'
import { cn } from '@/lib/utils'
import { Avatar } from '@/registry/components/avatar/avatar'
import { ConfirmMorph } from '@/registry/components/confirm-morph/confirm-morph'
import { DiffViewer, diffStat, lineDiff } from '@/registry/components/diff-viewer/diff-viewer'
import type { DiffLine } from '@/registry/components/diff-viewer/diff-viewer'
import { StatusPill } from '@/registry/components/status-pill/status-pill'

/** One saved version of a document. Give it the text before and after, or a getter for its diff. */
export interface DocumentVersion {
  id: string
  /** A person's name, or an agent as `name@agent`. */
  actor: string
  /** When it was saved, as an ISO string or epoch milliseconds. */
  at: string | number
  /** What the change did, such as a commit message. */
  message: string
  /** The document before this version. Diffed with `after` up front, for the `+N −M` count. */
  before?: string
  /** The document as of this version. */
  after?: string
  /**
   * Returns the diff when the row first opens, for diffs that are costly to compute or come from
   * elsewhere.
   */
  getDiff?: () => DiffLine[]
}

/** Text on the list. `restored` and `restorePrompt` stay short; they sit in a pill. */
export interface VersionHistoryLabels {
  current: string
  restore: string
  restorePrompt: string
  restoring: string
  restored: string
}

const DEFAULT_LABELS: VersionHistoryLabels = {
  current: 'Current',
  restore: 'Restore',
  restorePrompt: 'Restore this version?',
  restoring: 'Restoring',
  restored: 'Restored',
}

export interface VersionHistoryProps {
  /** Versions in any order; the newest shows first. */
  versions: DocumentVersion[]
  /**
   * Reference time for relative labels, in epoch milliseconds. Pass a ticking clock to keep them
   * fresh.
   */
  now: number
  /** The version on screen now, which has nothing to restore. Defaults to the newest. */
  currentId?: string
  /** The document's path or title, shown over each diff. */
  path?: string
  /** Rows open at first. */
  defaultExpanded?: string[]
  /**
   * Puts the document back to a version. Return a promise to show the pending face until it
   * settles. Without it there is no Restore.
   */
  onRestore?: (id: string) => void | Promise<unknown>
  /** Accessible name for the list. */
  label?: string
  labels?: Partial<VersionHistoryLabels>
  className?: string
}

const MINUTE = 60_000
const dateFormat = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
})

/** "12 min ago", "3 h ago", "yesterday", "4 days ago", then the date. */
function relativeTime(time: number, now: number) {
  const minutes = Math.max(0, Math.floor((now - time) / MINUTE))
  if (minutes < 1) return 'just now'
  if (minutes < 60) return `${minutes} min ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours} h ago`
  const days = Math.floor(hours / 24)
  if (days === 1) return 'yesterday'
  if (days < 7) return `${days} days ago`
  return dateFormat.format(time)
}

/**
 * Agents are `name@agent`: their avatar takes initials from the name's words, so
 * `claude-code@agent` reads "CC".
 */
function actorOf(actor: string) {
  const agent = actor.endsWith('@agent')
  return {
    agent,
    initials: agent ? actor.slice(0, -'@agent'.length).replace(/[-_.]+/g, ' ') : actor,
  }
}

const mono = '[font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace]'

function VersionRow({
  version,
  now,
  current,
  path,
  defaultOpen,
  onRestore,
  t,
}: {
  version: DocumentVersion
  now: number
  current: boolean
  path?: string
  defaultOpen: boolean
  onRestore?: (id: string) => void | Promise<unknown>
  t: VersionHistoryLabels
}) {
  const panelId = useId()
  const reduced = useReducedMotion() ?? false
  const { before, after, getDiff } = version
  const eager = useMemo(
    () => (before !== undefined && after !== undefined ? lineDiff(before, after) : null),
    [before, after],
  )
  const [fetched, setFetched] = useState<DiffLine[] | null>(() =>
    defaultOpen && !eager && getDiff ? getDiff() : null,
  )
  const lines = eager ?? fetched
  const stat = useMemo(() => (lines ? diffStat(lines) : null), [lines])
  const comparable = eager !== null || getDiff !== undefined
  const [open, setOpen] = useState(defaultOpen && comparable)
  const time = typeof version.at === 'number' ? version.at : Date.parse(version.at)
  const who = actorOf(version.actor)

  const toggle = () => {
    if (!open && !lines && getDiff) setFetched(getDiff())
    setOpen((value) => !value)
  }

  const summary = (
    <>
      <span className="flex min-w-0 items-baseline gap-2">
        <span
          className={cn(
            'min-w-0 truncate font-medium text-ink',
            who.agent && mono,
            who.agent && 'text-[13px]',
          )}
        >
          {version.actor}
        </span>
        <time className="flex-none text-xs text-ink-3" dateTime={new Date(time).toISOString()}>
          {relativeTime(time, now)}
        </time>
        {stat ? (
          <span
            className={cn(mono, 'ml-auto inline-flex flex-none gap-1.5 text-xs tabular-nums')}
            aria-label={`${stat.added} added, ${stat.removed} removed`}
          >
            <span className="text-green" aria-hidden="true">
              +{stat.added}
            </span>
            <span className="text-red" aria-hidden="true">
              −{stat.removed}
            </span>
          </span>
        ) : null}
      </span>
      <span className="flex items-center gap-2">
        <span className="min-w-0 flex-1 truncate text-ink-2">{version.message}</span>
        {comparable ? (
          <motion.span
            className="grid flex-none place-items-center text-ink-3"
            aria-hidden="true"
            initial={false}
            animate={{ rotate: open ? 180 : 0 }}
            transition={reduced ? { duration: 0 } : motionTokens.spring.snappy}
          >
            <ChevronDown size={14} strokeWidth={1.75} />
          </motion.span>
        ) : null}
      </span>
    </>
  )

  return (
    <li className="border-t border-line-soft py-2.5 first:border-t-0">
      <div className="flex items-start gap-3">
        <Avatar
          name={who.initials}
          size="sm"
          aria-hidden="true"
          className={cn('mt-1', who.agent && 'border-transparent bg-accent-tint text-accent-ink')}
        />
        {comparable ? (
          <button
            type="button"
            aria-expanded={open}
            aria-controls={panelId}
            onClick={toggle}
            className="-mx-1.5 grid min-w-0 flex-1 cursor-pointer gap-0.5 rounded-control border-0 bg-transparent px-1.5 py-1 text-left text-sm leading-body text-inherit transition-colors duration-fast ease-standard hover:bg-hover motion-reduce:transition-none"
          >
            {summary}
          </button>
        ) : (
          <div className="grid min-w-0 flex-1 gap-0.5 py-1 text-sm leading-body">{summary}</div>
        )}
        <span className="mt-0.5 flex flex-none items-center">
          {current ? (
            <StatusPill tone="accent">{t.current}</StatusPill>
          ) : onRestore ? (
            <ConfirmMorph
              label={t.restore}
              icon={<RotateCcw size={14} strokeWidth={1.75} aria-hidden="true" />}
              prompt={t.restorePrompt}
              confirmLabel={t.restore}
              pendingLabel={t.restoring}
              doneLabel={t.restored}
              tone="neutral"
              onConfirm={() => onRestore(version.id)}
            />
          ) : null}
        </span>
      </div>
      <AnimatePresence initial={false}>
        {open && lines ? (
          <motion.div
            id={panelId}
            className="overflow-hidden"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={
              reduced
                ? { duration: 0 }
                : {
                    height: motionTokens.spring.smooth,
                    opacity: { duration: motionTokens.duration.fast },
                  }
            }
          >
            <div className="pt-2 pl-10">
              <DiffViewer lines={lines} title={path} maxHeight={320} />
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </li>
  )
}

const DEFAULT_DEFAULT_EXPANDED: NonNullable<VersionHistoryProps['defaultExpanded']> = []

/**
 * The saved versions of a document, newest first: who saved each one (a person or an agent), when,
 * what it did and its `+N −M`. A row opens into its diff, rendered only once opened, and any
 * version but the current one can be restored after a confirm in place.
 */
export function VersionHistory({
  versions,
  now,
  currentId,
  path,
  defaultExpanded = DEFAULT_DEFAULT_EXPANDED,
  onRestore,
  label = 'Version history',
  labels,
  className,
}: VersionHistoryProps) {
  const t = { ...DEFAULT_LABELS, ...labels }
  const sorted = useMemo(
    () =>
      versions.toSorted(
        (a, b) =>
          (typeof b.at === 'number' ? b.at : Date.parse(b.at)) -
          (typeof a.at === 'number' ? a.at : Date.parse(a.at)),
      ),
    [versions],
  )
  const current = currentId ?? sorted[0]?.id

  return (
    <ol
      aria-label={label}
      className={cn(
        'm-0 w-full max-w-full min-w-0 list-none rounded-card bg-surface px-4 py-1.5 shadow-card',
        className,
      )}
    >
      {sorted.map((version) => (
        <VersionRow
          key={version.id}
          version={version}
          now={now}
          current={version.id === current}
          path={path}
          defaultOpen={defaultExpanded.includes(version.id)}
          onRestore={onRestore}
          t={t}
        />
      ))}
    </ol>
  )
}

export default VersionHistory
