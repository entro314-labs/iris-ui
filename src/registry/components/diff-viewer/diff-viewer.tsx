'use client'

import { Check, FileText, Undo2, X } from 'lucide-react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import type { Transition } from 'motion/react'
import { Fragment, useEffect, useId, useMemo, useRef, useState } from 'react'
import type { KeyboardEvent, ReactNode } from 'react'

import { motionTokens } from '@/lib/motion-tokens'
import { RollingNumber } from '@/lib/rolling-number'
import { usePointerFocus } from '@/lib/use-pointer-focus'
import { cn } from '@/lib/utils'
import { Button } from '@/registry/components/button/button'
import { StatusPill } from '@/registry/components/status-pill/status-pill'

import { diffPieceClass, renderCodeTokens, sliceCodeTokens } from '../code-block/code-block'
import type { CodePiece, CodeToken } from '../code-block/code-block'

/**
 * One line of a unified diff: unchanged (`ctx`), added or removed, with its line number on each
 * side.
 */
export interface DiffLine {
  type: 'ctx' | 'add' | 'del'
  text: string
  /** Line number in the old text, from 1; null for an added line. */
  old: number | null
  /** Line number in the new text, from 1; null for a removed line. */
  cur: number | null
}

/**
 * A run of changed lines, self-describing so it can be applied to the old text on its own: where it
 * starts in the old text, which lines it removes and which it adds. `start` and `end` index the
 * diff lines it covers.
 */
export interface DiffHunk {
  index: number
  start: number
  end: number
  /**
   * Zero-based line in the old text where the removed lines begin, or after which the added lines
   * go in.
   */
  oldStart: number
  removed: string[]
  added: string[]
}

/** Where a change stands in review mode: not decided yet, taken, or turned down. */
export type DiffVerdict = 'pending' | 'accepted' | 'rejected'

/** Lines added and removed by a diff. */
export interface DiffStat {
  added: number
  removed: number
}

/**
 * An empty text has no lines, so a new document diffs as all additions rather than as one emptied
 * line.
 */
const splitLines = (text: string) => (text === '' ? [] : text.split('\n'))

/**
 * A line-level diff of two texts by longest common subsequence. Removals come before additions
 * within a change. Memory grows with the product of the two line counts: fine for a document, not
 * for a log file.
 */
export function lineDiff(before: string, after: string): DiffLine[] {
  const a = splitLines(before)
  const b = splitLines(after)
  const n = a.length
  const m = b.length
  // lcs[i][j] is the length of the longest common subsequence of a[i..] and b[j..].
  const lcs = Array.from({ length: n + 1 }, () => new Uint32Array(m + 1))
  for (let i = n - 1; i >= 0; i -= 1) {
    for (let j = m - 1; j >= 0; j -= 1) {
      lcs[i]![j] =
        a[i] === b[j] ? lcs[i + 1]![j + 1]! + 1 : Math.max(lcs[i + 1]![j]!, lcs[i]![j + 1]!)
    }
  }
  const out: DiffLine[] = []
  let i = 0
  let j = 0
  while (i < n && j < m) {
    if (a[i] === b[j]) {
      out.push({ type: 'ctx', text: a[i]!, old: i + 1, cur: j + 1 })
      i += 1
      j += 1
    } else if (lcs[i + 1]![j]! >= lcs[i]![j + 1]!) {
      out.push({ type: 'del', text: a[i]!, old: i + 1, cur: null })
      i += 1
    } else {
      out.push({ type: 'add', text: b[j]!, old: null, cur: j + 1 })
      j += 1
    }
  }
  for (; i < n; i += 1) out.push({ type: 'del', text: a[i]!, old: i + 1, cur: null })
  for (; j < m; j += 1) out.push({ type: 'add', text: b[j]!, old: null, cur: j + 1 })
  return out
}

/** Counts the added and removed lines of a diff. */
export function diffStat(lines: readonly DiffLine[]): DiffStat {
  let added = 0
  let removed = 0
  for (const line of lines) {
    if (line.type === 'add') added += 1
    else if (line.type === 'del') removed += 1
  }
  return { added, removed }
}

/**
 * The changed runs of a diff, in order. Each hunk's place in the old text comes from the line
 * numbers, so this also works on precomputed lines that start partway through a file.
 */
export function diffHunks(lines: readonly DiffLine[]): DiffHunk[] {
  const hunks: DiffHunk[] = []
  let at = 0
  while (at < lines.length) {
    if (lines[at]!.type === 'ctx') {
      at += 1
      continue
    }
    const start = at
    while (at < lines.length && lines[at]!.type !== 'ctx') at += 1
    const run = lines.slice(start, at)
    const firstRemoved = run.find((line) => line.type === 'del')
    let oldStart = 0
    if (firstRemoved?.old != null) oldStart = firstRemoved.old - 1
    else {
      // A pure insertion goes in after the old line before it, or before the old line after it.
      const previous = lines.slice(0, start).findLast((line) => line.old != null)
      const next = lines.slice(at).find((line) => line.old != null)
      if (previous?.old != null) oldStart = previous.old
      else if (next?.old != null) oldStart = next.old - 1
    }
    hunks.push({
      index: hunks.length,
      start,
      end: at,
      oldStart,
      removed: run.filter((line) => line.type === 'del').map((line) => line.text),
      added: run.filter((line) => line.type === 'add').map((line) => line.text),
    })
  }
  return hunks
}

/**
 * Rebuilds a text from the old one with only the kept hunks applied: a kept hunk swaps its removed
 * lines for its added ones, a left-out hunk keeps the old lines. With every hunk kept this is the
 * new text; with none, the old. The hunks must come from a diff of this same `before`.
 */
export function applyHunks(
  before: string,
  hunks: readonly DiffHunk[],
  kept: Iterable<number>,
): string {
  const lines = splitLines(before)
  const keep = new Set(kept)
  const out: string[] = []
  let at = 0
  for (const hunk of hunks.toSorted((x, y) => x.oldStart - y.oldStart)) {
    if (!keep.has(hunk.index)) continue
    out.push(...lines.slice(at, hunk.oldStart), ...hunk.added)
    at = hunk.oldStart + hunk.removed.length
  }
  out.push(...lines.slice(at))
  return out.join('\n')
}

/** Words, runs of spaces and single punctuation marks: the units a changed line is compared in. */
const tokens = (line: string) => line.match(/\s+|[\p{L}\p{N}_]+|[^\s\p{L}\p{N}_]/gu) ?? []

/** How many of a line's tokens are words rather than spaces. */
const wordCount = (list: readonly string[]) => list.filter((token) => token.trim()).length

/**
 * Spaces between two changed words belong to the change, so the highlight does not break at every
 * gap.
 */
const bridge = (list: readonly CodePiece[], change: 'add' | 'del'): CodePiece[] =>
  list.map((part, k) =>
    !part.change &&
    !part.text.trim() &&
    list[k - 1]?.change === change &&
    list[k + 1]?.change === change
      ? { ...part, change }
      : part,
  )

/**
 * Joins tokens into pieces, merging neighbours that share a change, so a highlight spans a phrase
 * rather than each word.
 */
function piecesOf(parts: readonly CodePiece[]): CodePiece[] {
  const out: CodePiece[] = []
  for (const part of parts) {
    const last = out.at(-1)
    if (last && last.change === part.change) last.text += part.text
    else out.push({ ...part })
  }
  return out
}

/**
 * A word-level diff of one removed line against the added line that replaced it: both lines split
 * into pieces, with the words only one side has marked `del` or `add`. Returns null when the lines
 * share less than a third of their words, because highlighting nearly everything says less than the
 * line tints already do.
 */
export function wordDiff(
  before: string,
  after: string,
): { removed: CodePiece[]; added: CodePiece[] } | null {
  const a = tokens(before)
  const b = tokens(after)
  const lcs = Array.from({ length: a.length + 1 }, () => new Uint32Array(b.length + 1))
  for (let i = a.length - 1; i >= 0; i -= 1) {
    for (let j = b.length - 1; j >= 0; j -= 1) {
      lcs[i]![j] =
        a[i] === b[j] ? lcs[i + 1]![j + 1]! + 1 : Math.max(lcs[i + 1]![j]!, lcs[i]![j + 1]!)
    }
  }
  const shared: string[] = []
  const removed: CodePiece[] = []
  const added: CodePiece[] = []
  let i = 0
  let j = 0
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i] === b[j]) {
      shared.push(a[i]!)
      removed.push({ text: a[i]! })
      added.push({ text: b[j]! })
      i += 1
      j += 1
    } else if (j >= b.length || (i < a.length && lcs[i + 1]![j]! >= lcs[i]![j + 1]!)) {
      removed.push({ text: a[i]!, change: 'del' })
      i += 1
    } else {
      added.push({ text: b[j]!, change: 'add' })
      j += 1
    }
  }
  if (wordCount(shared) * 3 < Math.max(wordCount(a), wordCount(b))) return null
  return { removed: piecesOf(bridge(removed, 'del')), added: piecesOf(bridge(added, 'add')) }
}

/**
 * Word-level pieces for the changed lines of each hunk, by line index: the n-th removed line of a
 * hunk is compared with its n-th added line. Lines without a close partner keep their plain text.
 */
function wordPieces(
  lines: readonly DiffLine[],
  hunks: readonly DiffHunk[],
): Map<number, CodePiece[]> {
  const out = new Map<number, CodePiece[]>()
  for (const hunk of hunks) {
    const dels: number[] = []
    const adds: number[] = []
    for (let k = hunk.start; k < hunk.end; k += 1) (lines[k]!.type === 'del' ? dels : adds).push(k)
    for (let n = 0; n < Math.min(dels.length, adds.length); n += 1) {
      const pair = wordDiff(lines[dels[n]!]!.text, lines[adds[n]!]!.text)
      if (!pair) continue
      out.set(dels[n]!, pair.removed)
      out.set(adds[n]!, pair.added)
    }
  }
  return out
}

type Segment =
  | { kind: 'line'; at: number }
  | { kind: 'hunk'; hunk: DiffHunk }
  | { kind: 'fold'; from: number; to: number }

/**
 * Splits a diff into what is shown: changed runs, the unchanged lines within `context` of one, and
 * folds for the rest.
 */
function segmentsOf(
  lines: readonly DiffLine[],
  hunks: readonly DiffHunk[],
  context: number,
): Segment[] {
  const near = new Uint8Array(lines.length)
  for (const hunk of hunks) {
    for (
      let k = Math.max(0, hunk.start - context);
      k < Math.min(lines.length, hunk.end + context);
      k += 1
    )
      near[k] = 1
  }
  const starts = new Map(hunks.map((hunk) => [hunk.start, hunk]))
  const out: Segment[] = []
  let at = 0
  while (at < lines.length) {
    const hunk = starts.get(at)
    if (hunk) {
      out.push({ kind: 'hunk', hunk })
      at = hunk.end
    } else if (near[at]) {
      out.push({ kind: 'line', at })
      at += 1
    } else {
      let to = at
      while (to < lines.length && !near[to] && lines[to]!.type === 'ctx') to += 1
      // A fold that hides a single line saves nothing, so that line just shows.
      if (to - at < 2) for (let k = at; k < to; k += 1) out.push({ kind: 'line', at: k })
      else out.push({ kind: 'fold', from: at, to })
      at = to
    }
  }
  return out
}

/* The same row look as CodeBlock's diff: tinted rows, a green bar for additions and a hatched red bar for removals,
   so a change still reads without colour. */
const hatch =
  'repeating-linear-gradient(45deg, var(--red) 0, var(--red) 1.5px, transparent 1.5px, transparent 3px)'
const mono = 'font-code'

function Row({
  line,
  kept,
  toggle,
  pieces,
  tokens,
  onComment,
  side,
  fade,
}: {
  line: DiffLine
  kept: boolean
  toggle: boolean
  pieces?: readonly CodePiece[]
  /** The line's text as coloured tokens, when a highlighter supplied them. */
  tokens?: readonly CodeToken[]
  /** Shows a comment button in the gutter, on hover or focus. */
  onComment?: (line: DiffLine) => void
  /** In split view, which column the row sits in, so the number follows that side. */
  side?: 'old' | 'new'
  /** Fades the tint, for a reviewed change settling into plain lines. */
  fade?: boolean
}) {
  const add = line.type === 'add'
  const del = line.type === 'del'
  const tinted = kept && (add || del)
  // Each word-level piece starts where the one before it ended, so its tokens are a slice of the line's.
  let offset = 0
  const pieceText = (piece: CodePiece): ReactNode => {
    const from = offset
    offset += piece.text.length
    return tokens ? renderCodeTokens(sliceCodeTokens(tokens, from, offset)) : piece.text
  }
  return (
    <span
      className={cn(
        'group/row relative grid grid-cols-[3rem_minmax(0,1fr)]',
        toggle ? 'pr-11' : 'pr-4',
        tinted && (add ? 'bg-green-tint' : 'bg-red-tint'),
        fade && 'transition-colors duration-standard ease-standard motion-reduce:transition-none',
      )}
    >
      {tinted ? (
        <span
          className="absolute inset-y-0 left-0 w-[3px]"
          style={{ background: add ? 'var(--green)' : hatch }}
          aria-hidden="true"
        />
      ) : null}
      <span
        className={cn(
          'pr-4 text-right tabular-nums select-none',
          tinted ? (add ? 'text-green' : 'text-red') : 'text-ink-3',
        )}
        aria-hidden="true"
      >
        {(side === 'old' ? line.old : side === 'new' ? line.cur : del ? line.old : line.cur) ?? ''}
      </span>
      {onComment ? (
        <button
          type="button"
          aria-label={`Comment on ${del || side === 'old' ? 'old' : 'new'} line ${(del || side === 'old' ? line.old : line.cur) ?? ''}`}
          onClick={() => onComment(line)}
          className="absolute top-0.5 left-1 grid size-[18px] cursor-pointer place-items-center rounded-chip border-0 bg-accent p-0 font-body text-xs leading-none text-on-accent opacity-0 group-hover/row:opacity-100 focus-visible:opacity-100"
        >
          +
        </button>
      ) : null}
      <span
        className={cn(
          'min-w-0 wrap-anywhere whitespace-pre-wrap',
          !kept && add && 'line-through decoration-ink-3',
        )}
      >
        {add || del ? <span className="sr-only">{add ? 'Added: ' : 'Removed: '}</span> : null}
        {pieces && kept
          ? pieces.map((piece, at) =>
              piece.change ? (
                <span key={at} className={diffPieceClass(piece.change)}>
                  {pieceText(piece)}
                </span>
              ) : (
                <Fragment key={at}>{pieceText(piece)}</Fragment>
              ),
            )
          : tokens?.length
            ? renderCodeTokens(tokens)
            : line.text || ' '}
      </span>
    </span>
  )
}

/** A note anchored under a line: `side` says whether `line` counts in the old or the new text. */
export interface DiffComment {
  id: string
  side: 'old' | 'new'
  line: number
  content: ReactNode
}

/** Text the viewer shows. `unchanged` and `hide` receive the line count. */
export interface DiffViewerLabels {
  hint: string
  unchanged: (count: number) => string
  hide: (count: number) => string
  change: (index: number, total: number) => string
  empty: string
  /** Review mode: the bar over each change. */
  heading: (index: number, total: number) => string
  accept: string
  reject: string
  undo: string
  accepted: string
  rejected: string
  /** Review mode: how the keyboard reviews, read out when the lines take focus. */
  keys: string
}

const DEFAULT_LABELS: DiffViewerLabels = {
  hint: 'Press a change to leave it out',
  unchanged: (count) => `${count} unchanged ${count === 1 ? 'line' : 'lines'}`,
  hide: (count) => `Hide ${count} unchanged ${count === 1 ? 'line' : 'lines'}`,
  change: (index, total) => `Change ${index} of ${total}.`,
  empty: 'No changes',
  heading: (index, total) => `Change ${index} of ${total}`,
  accept: 'Accept',
  reject: 'Reject',
  undo: 'Undo',
  accepted: 'Accepted',
  rejected: 'Rejected',
  keys: 'J and K move between changes, A accepts, R rejects, U undoes.',
}

/* The notdocs "Search" spec, before and after an agent's edit. */
const BEFORE = `# Search

Status: draft · Owner: stelios

## Goal
Find any page, task or decision from the command palette.

## Scope
- Title and path match, ranked by recency
- Filters for type and status
- Results in under 200 ms for 5,000 documents

## Out of scope
- Semantic search
- Search inside attachments`

const AFTER = `# Search

Status: draft · Owner: stelios

## Goal
Find any page, task or decision from the command palette.

## Scope
- Title and path match, ranked by recency
- Body text match with highlighted snippets
- Filters for type and status
- Results in under 150 ms for 10,000 documents

## Out of scope
- Search inside attachments`

export interface DiffViewerProps {
  /** The old text. Diffed against `after` unless `lines` is given. */
  before?: string
  /** The new text. */
  after?: string
  /** A precomputed unified diff, used instead of `before` and `after`. */
  lines?: DiffLine[]
  /**
   * The old and the new text as coloured lines from your own highlighter, one array of tokens per
   * line (see CodeBlock's `tokens`). A row is coloured when its line's tokens spell its text;
   * otherwise it stays plain, so tokens that lag behind an edit do no harm.
   */
  beforeTokens?: CodeToken[][] | null
  afterTokens?: CodeToken[][] | null
  /** A file name or title shown in the header, before the `+N −M` count. */
  title?: string
  /** Unchanged lines kept around each change; longer unchanged runs fold away. */
  context?: number
  /** Each change becomes a toggle that keeps it or leaves it out. */
  selectable?: boolean
  /** Indices of the kept hunks, to control the selection. Uncontrolled, every hunk starts kept. */
  kept?: number[]
  /** Called with the indices of the kept hunks after each toggle. */
  onSelectionChange?: (kept: number[]) => void
  /** Height at which the lines scroll. */
  maxHeight?: number | string
  /** `unified` shows one column; `split` shows the old text on the left and the new on the right. */
  view?: 'unified' | 'split'
  /**
   * Shows a comment button in each line's gutter on hover or focus. Not with `selectable`, whose
   * changes are buttons themselves.
   */
  onLineComment?: (line: DiffLine) => void
  /** Notes shown under the lines they belong to: `line` is the old or new line number. */
  comments?: DiffComment[]
  /**
   * Each change gets Accept and Reject, and the keyboard reviews them: J and K (or the arrows)
   * move, A accepts, R rejects, U undoes. A decided change settles into the lines it leaves. Not
   * with `selectable` or `onLineComment`.
   */
  review?: boolean
  /**
   * Review mode: the verdict on each change by index, to control it. Uncontrolled, all start
   * pending.
   */
  verdicts?: DiffVerdict[]
  /** Review mode: called with the verdict on every change after each decision. */
  onVerdictsChange?: (verdicts: DiffVerdict[]) => void
  /** Shows the header. Turn it off for a diff set inside something that already names the file. */
  header?: boolean
  labels?: Partial<DiffViewerLabels>
  className?: string
}

/**
 * A unified diff of two texts, or of precomputed lines: one gutter of line numbers, tinted rows
 * with a solid bar for additions and a hatched bar for removals, and unchanged runs folded into a
 * hairline that opens on a press. With `selectable`, each changed run is a toggle button: a
 * left-out change dims, loses its tick, and its added lines are struck through. `applyHunks`
 * rebuilds the text from the kept changes. With `review`, each change is accepted or rejected
 * instead, by pointer or keyboard, and settles into the lines it leaves.
 */
export function DiffViewer({
  before = BEFORE,
  after = AFTER,
  lines: given,
  beforeTokens,
  afterTokens,
  title,
  context = 2,
  selectable = false,
  kept,
  onSelectionChange,
  maxHeight,
  view = 'unified',
  onLineComment,
  comments,
  review = false,
  verdicts,
  onVerdictsChange,
  header = true,
  labels,
  className,
}: DiffViewerProps) {
  const t = { ...DEFAULT_LABELS, ...labels }
  const reduced = useReducedMotion() ?? false
  const lines = useMemo(() => given ?? lineDiff(before, after), [given, before, after])
  const hunks = useMemo(() => diffHunks(lines), [lines])
  const segments = useMemo(() => segmentsOf(lines, hunks, context), [lines, hunks, context])
  const words = useMemo(() => wordPieces(lines, hunks), [lines, hunks])
  const { added, removed } = useMemo(() => diffStat(lines), [lines])
  const [leftOut, setLeftOut] = useState<ReadonlySet<number>>(() => new Set())
  const [open, setOpen] = useState<ReadonlySet<number>>(() => new Set())
  const keptSet = useMemo(() => (kept ? new Set(kept) : null), [kept])
  const isKept = (index: number) => (keptSet ? keptSet.has(index) : !leftOut.has(index))

  const toggle = (index: number) => {
    const next = hunks
      .map((hunk) => hunk.index)
      .filter((i) => (i === index ? !isKept(i) : isKept(i)))
    if (!kept) setLeftOut(new Set(hunks.map((hunk) => hunk.index).filter((i) => !next.includes(i))))
    onSelectionChange?.(next)
  }
  const toggleFold = (from: number) =>
    setOpen((current) => {
      const next = new Set(current)
      if (next.has(from)) next.delete(from)
      else next.add(from)
      return next
    })
  const reviewing = review && !selectable
  const [ownVerdicts, setOwnVerdicts] = useState<DiffVerdict[]>([])
  const verdictOf = (index: number): DiffVerdict => (verdicts ?? ownVerdicts)[index] ?? 'pending'
  const [activeAt, setActive] = useState(0)
  const active = Math.min(activeAt, Math.max(0, hunks.length - 1))
  const linesRef = useRef<HTMLDivElement>(null)
  const keysId = useId()
  const pointerFocus = usePointerFocus()
  // Set by a keyboard move, so only that scrolls the active change into view.
  const revealActive = useRef(false)
  useEffect(() => {
    if (!revealActive.current) return
    revealActive.current = false
    linesRef.current
      ?.querySelector(`[data-change="${active}"]`)
      ?.scrollIntoView({ block: 'nearest', behavior: reduced ? 'auto' : 'smooth' })
  }, [active, reduced])

  /** Records a verdict, then moves on to the next change still pending, wrapping round. */
  const decide = (index: number, verdict: DiffVerdict) => {
    const next = hunks.map((hunk) => (hunk.index === index ? verdict : verdictOf(hunk.index)))
    if (!verdicts) setOwnVerdicts(next)
    onVerdictsChange?.(next)
    const onward = [...hunks.slice(index + 1), ...hunks.slice(0, index)]
    const up =
      verdict === 'pending' ? undefined : onward.find((hunk) => next[hunk.index] === 'pending')
    setActive(up?.index ?? index)
  }
  /** A press on a change's button hands focus back to the lines, so the keys keep working. */
  const decideByPress = (index: number, verdict: DiffVerdict) => {
    decide(index, verdict)
    pointerFocus.focus(linesRef.current, { preventScroll: true })
  }
  const onReviewKey = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.target !== event.currentTarget || event.metaKey || event.ctrlKey || event.altKey)
      return
    if (hunks.length === 0) return
    const move = (step: number) => {
      revealActive.current = true
      setActive(Math.max(0, Math.min(hunks.length - 1, active + step)))
    }
    const pending = verdictOf(active) === 'pending'
    const actions: Record<string, () => void> = {
      j: () => move(1),
      arrowdown: () => move(1),
      k: () => move(-1),
      arrowup: () => move(-1),
      a: () => pending && decide(active, 'accepted'),
      r: () => pending && decide(active, 'rejected'),
      u: () => !pending && decide(active, 'pending'),
    }
    const action = actions[event.key.toLowerCase()]
    if (!action) return
    event.preventDefault()
    action()
  }
  /* The count follows the review: a rejected change no longer adds or removes anything. */
  const shownStat = reviewing
    ? hunks.reduce(
        (sum, hunk) =>
          verdictOf(hunk.index) === 'rejected'
            ? sum
            : {
                added: sum.added + hunk.added.length,
                removed: sum.removed + hunk.removed.length,
              },
        { added: 0, removed: 0 },
      )
    : { added, removed }

  const commentable = selectable || reviewing ? undefined : onLineComment
  const notes = useMemo(() => {
    const map = new Map<string, DiffComment[]>()
    for (const comment of comments ?? []) {
      const key = `${comment.side}:${comment.line}`
      map.set(key, [...(map.get(key) ?? []), comment])
    }
    return map
  }, [comments])
  const notesOn = (side: 'old' | 'new', number: number | null) =>
    number === null ? [] : (notes.get(`${side}:${number}`) ?? [])
  const note = (comment: DiffComment) => (
    <div
      key={comment.id}
      className="mx-4 my-1.5 ml-12 rounded-control border border-line bg-surface p-3 font-body text-sm leading-body shadow-resting"
    >
      {comment.content}
    </div>
  )

  /**
   * Lines as rows for the current view. Split view pairs the n-th removed line of a run with its
   * n-th added line, and leaves a blank cell where one side has fewer.
   */
  const renderLines = (
    slice: readonly DiffLine[],
    offset: number,
    keptRows: boolean,
    asToggle: boolean,
    /** Each line's index in the whole diff, when `slice` is not a plain run of it. */
    at?: readonly number[],
  ) => {
    const indexOf = (k: number) => at?.[k] ?? offset + k
    // A reviewed change's lines arrive as unchanged ones and drop their word highlights.
    const linePieces = (k: number) => (slice[k]!.type === 'ctx' ? undefined : words.get(indexOf(k)))
    // A removed line is a line of the old text; every other line is one of the new text.
    const lineTokens = (line: DiffLine) => {
      const found =
        line.type === 'del'
          ? beforeTokens?.[(line.old ?? 0) - 1]
          : afterTokens?.[(line.cur ?? 0) - 1]
      return found && found.map((token) => token.text).join('') === line.text ? found : undefined
    }
    if (view === 'unified')
      return slice.map((line, k) => (
        <Fragment key={indexOf(k)}>
          <Row
            line={line}
            kept={keptRows}
            toggle={asToggle}
            pieces={linePieces(k)}
            tokens={lineTokens(line)}
            onComment={commentable}
            fade={reviewing}
          />
          {line.type === 'add' ? null : notesOn('old', line.old).map(note)}
          {line.type === 'del' ? null : notesOn('new', line.cur).map(note)}
        </Fragment>
      ))
    const pairs: Array<{ left?: number; right?: number }> = []
    let k = 0
    while (k < slice.length) {
      if (slice[k]!.type === 'ctx') {
        pairs.push({ left: k, right: k })
        k += 1
        continue
      }
      const dels: number[] = []
      const adds: number[] = []
      while (k < slice.length && slice[k]!.type !== 'ctx') {
        ;(slice[k]!.type === 'del' ? dels : adds).push(k)
        k += 1
      }
      for (let n = 0; n < Math.max(dels.length, adds.length); n += 1)
        pairs.push({ left: dels[n], right: adds[n] })
    }
    const cell = (pos: number | undefined, side: 'old' | 'new') =>
      pos === undefined ? (
        <span className="block bg-inset" aria-hidden="true" />
      ) : (
        <Row
          line={slice[pos]!}
          kept={keptRows}
          toggle={asToggle && side === 'new'}
          pieces={linePieces(pos)}
          tokens={lineTokens(slice[pos]!)}
          onComment={commentable}
          side={side}
          fade={reviewing}
        />
      )
    return pairs.map((pair) => {
      const left = pair.left === undefined ? undefined : slice[pair.left]
      const right = pair.right === undefined ? undefined : slice[pair.right]
      const leftNotes = left ? notesOn('old', left.old) : []
      const rightNotes = right ? notesOn('new', right.cur) : []
      return (
        <Fragment
          key={`${pair.left === undefined ? 'x' : indexOf(pair.left)}-${pair.right === undefined ? 'x' : indexOf(pair.right)}`}
        >
          <span className="grid grid-cols-2 divide-x divide-line-soft">
            {cell(pair.left, 'old')}
            {cell(pair.right, 'new')}
          </span>
          {leftNotes.length || rightNotes.length ? (
            <span className="grid grid-cols-2">
              <span>{leftNotes.map(note)}</span>
              <span>{rightNotes.map(note)}</span>
            </span>
          ) : null}
        </Fragment>
      )
    })
  }

  const reveal = reduced
    ? { duration: 0 }
    : { height: motionTokens.spring.smooth, opacity: { duration: motionTokens.duration.fast } }

  return (
    <section
      className={cn(
        'w-full max-w-full min-w-0 overflow-hidden rounded-panel border border-line bg-surface',
        className,
      )}
      aria-label={title ? `Changes to ${title}` : 'Changes'}
    >
      {header ? (
        <header className="flex min-h-11 items-center gap-3 border-b border-line-soft py-2 pr-4 pl-4">
          <FileText
            size={16}
            strokeWidth={1.75}
            className="flex-none text-ink-3"
            aria-hidden="true"
          />
          <span className="min-w-0 flex-1 truncate text-sm leading-body font-medium text-ink-2">
            {title}
          </span>
          {selectable && hunks.length > 0 ? (
            <span className="hidden flex-none text-xs text-ink-3 sm:inline">{t.hint}</span>
          ) : null}
          <span
            className={cn(mono, 'inline-flex flex-none items-center gap-2 text-xs tabular-nums')}
            aria-label={`${shownStat.added} added, ${shownStat.removed} removed`}
          >
            {reviewing ? (
              <>
                <span className="text-green" aria-hidden="true">
                  <RollingNumber value={shownStat.added} text={`+${shownStat.added}`} />
                </span>
                <span className="text-red" aria-hidden="true">
                  <RollingNumber value={shownStat.removed} text={`−${shownStat.removed}`} />
                </span>
              </>
            ) : (
              <>
                <span className="text-green" aria-hidden="true">
                  +{added}
                </span>
                <span className="text-red" aria-hidden="true">
                  −{removed}
                </span>
              </>
            )}
          </span>
        </header>
      ) : null}
      {/* Long diffs scroll inside the frame; keyboard users focus the area to scroll it. In review mode the
          lines take the keys, and the active change draws the focus ring in place of the frame. */}
      {/* oxlint-disable-next-line jsx-a11y/no-static-element-interactions -- the key handler and role="group" are set together, in review mode only */}
      <div
        ref={linesRef}
        className={cn(
          mono,
          'py-1.5 text-label leading-relaxed text-ink',
          maxHeight != null && 'overflow-auto',
          reviewing && 'group/lines focus-visible:[--focus-outline:transparent]',
        )}
        style={maxHeight != null ? { maxHeight } : undefined}
        // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- a capped diff scrolls, and a reviewed one takes the review keys
        tabIndex={maxHeight != null || reviewing ? 0 : undefined}
        role={reviewing ? 'group' : undefined}
        aria-label={
          reviewing ? (title ? `Review changes to ${title}` : 'Review changes') : undefined
        }
        aria-describedby={reviewing ? keysId : undefined}
        aria-keyshortcuts={reviewing ? 'J K A R U' : undefined}
        onKeyDown={reviewing ? onReviewKey : undefined}
      >
        {reviewing ? (
          <span id={keysId} className="sr-only">
            {t.keys}
          </span>
        ) : null}
        {lines.length === 0 ? (
          <p className="m-0 px-4 py-1 font-body text-sm text-ink-3">{t.empty}</p>
        ) : null}
        {segments.map((segment) => {
          if (segment.kind === 'line') {
            return (
              <Fragment key={segment.at}>
                {renderLines(lines.slice(segment.at, segment.at + 1), segment.at, true, false)}
              </Fragment>
            )
          }
          if (segment.kind === 'fold') {
            const count = segment.to - segment.from
            const expanded = open.has(segment.from)
            return (
              <div key={`fold-${segment.from}`}>
                <button
                  type="button"
                  aria-expanded={expanded}
                  onClick={() => toggleFold(segment.from)}
                  className="flex w-full cursor-pointer items-center gap-3 border-0 bg-transparent px-4 py-1 font-body text-xs text-ink-3 transition-colors duration-fast ease-standard hover:text-ink focus-visible:[--focus-outline-offset:-2px] motion-reduce:transition-none"
                >
                  <span className="h-px flex-1 bg-line" aria-hidden="true" />
                  {expanded ? t.hide(count) : t.unchanged(count)}
                  <span className="h-px flex-1 bg-line" aria-hidden="true" />
                </button>
                <AnimatePresence initial={false}>
                  {expanded ? (
                    <motion.div
                      className="overflow-hidden"
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={reveal}
                    >
                      {renderLines(
                        lines.slice(segment.from, segment.to),
                        segment.from,
                        true,
                        false,
                      )}
                    </motion.div>
                  ) : null}
                </AnimatePresence>
              </div>
            )
          }
          const { hunk } = segment
          if (reviewing) {
            const verdict = verdictOf(hunk.index)
            const here = hunk.index === active
            // A decided change keeps only the lines it leaves, as unchanged ones: the added lines once
            // accepted, the removed ones once rejected. The others fold away.
            const leaves: DiffLine[] = []
            const at: number[] = []
            lines.slice(hunk.start, hunk.end).forEach((line, k) => {
              if (verdict === 'pending') leaves.push(line)
              else if (line.type === (verdict === 'accepted' ? 'del' : 'add')) return
              else {
                const number = verdict === 'accepted' ? line.cur : line.old
                leaves.push({ type: 'ctx', text: line.text, old: number, cur: number })
              }
              at.push(hunk.start + k)
            })
            const hint = (key: string) => (
              <kbd
                aria-hidden="true"
                className={cn(
                  'hidden h-4 min-w-4 place-items-center rounded-chip bg-inset px-1 font-code text-micro leading-none text-ink-3 shadow-hairline',
                  here && 'group-focus-visible/lines:inline-grid',
                )}
              >
                {key}
              </kbd>
            )
            const swap: Transition = reduced
              ? { duration: 0 }
              : {
                  duration: motionTokens.duration.fast,
                  ease: [...motionTokens.ease.standard] as const,
                }
            return (
              <div
                key={`hunk-${hunk.start}`}
                data-change={hunk.index}
                onPointerDown={() => setActive(hunk.index)}
                className={cn(
                  'relative',
                  here &&
                    'group-focus-visible/lines:outline-2 group-focus-visible/lines:-outline-offset-2 group-focus-visible/lines:outline-accent',
                )}
              >
                <div className="flex min-h-9 items-center gap-2 border-y border-line-soft bg-inset py-1 pr-2 pl-4 font-body text-xs text-ink-3">
                  <span className="min-w-0 flex-1 truncate">
                    {t.heading(hunk.index + 1, hunks.length)}
                  </span>
                  <AnimatePresence mode="popLayout" initial={false}>
                    <motion.span
                      key={verdict === 'pending' ? 'ask' : verdict}
                      className="flex flex-none items-center gap-1"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={swap}
                    >
                      {verdict === 'pending' ? (
                        <>
                          <Button
                            size="xs"
                            variant="ghost"
                            onClick={() => decideByPress(hunk.index, 'rejected')}
                          >
                            <X size={14} strokeWidth={2} aria-hidden="true" />
                            {t.reject}
                            {hint('R')}
                          </Button>
                          <Button
                            size="xs"
                            variant="secondary"
                            onClick={() => decideByPress(hunk.index, 'accepted')}
                          >
                            <Check size={14} strokeWidth={2} aria-hidden="true" />
                            {t.accept}
                            {hint('A')}
                          </Button>
                        </>
                      ) : (
                        <>
                          <Button
                            size="xs"
                            variant="ghost"
                            onClick={() => decideByPress(hunk.index, 'pending')}
                          >
                            <Undo2 size={14} strokeWidth={2} aria-hidden="true" />
                            {t.undo}
                            {hint('U')}
                          </Button>
                          <StatusPill
                            tone={verdict === 'accepted' ? 'green' : 'neutral'}
                            icon={
                              verdict === 'accepted' ? (
                                <Check strokeWidth={2.5} />
                              ) : (
                                <X strokeWidth={2.5} />
                              )
                            }
                          >
                            {verdict === 'accepted' ? t.accepted : t.rejected}
                          </StatusPill>
                        </>
                      )}
                    </motion.span>
                  </AnimatePresence>
                </div>
                <AnimatePresence initial={false}>
                  {renderLines(leaves, hunk.start, true, false, at).map((row) => (
                    <motion.div
                      key={row.key}
                      className="overflow-hidden"
                      initial={reduced ? false : { height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={
                        reduced
                          ? { opacity: 0, transition: { duration: 0 } }
                          : { height: 0, opacity: 0 }
                      }
                      transition={reveal}
                    >
                      {row}
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            )
          }
          const on = isKept(hunk.index)
          const rows = renderLines(lines.slice(hunk.start, hunk.end), hunk.start, on, selectable)
          if (!selectable) {
            return (
              <div key={`hunk-${hunk.start}`} className={cn(!on && 'opacity-55')}>
                {rows}
              </div>
            )
          }
          return (
            <button
              key={`hunk-${hunk.start}`}
              type="button"
              aria-pressed={on}
              onClick={() => toggle(hunk.index)}
              className="relative block w-full cursor-pointer border-0 bg-transparent p-0 text-left text-inherit [font:inherit] hover:brightness-[0.97] focus-visible:[--focus-outline-offset:-2px] dark:hover:brightness-110"
            >
              <span className="sr-only">{t.change(hunk.index + 1, hunks.length)} </span>
              <span
                className={cn(
                  'block transition-opacity duration-fast ease-standard motion-reduce:transition-none',
                  !on && 'opacity-55',
                )}
              >
                {rows}
              </span>
              <span
                className={cn(
                  'absolute top-[3px] right-4 grid size-4 place-items-center rounded-chip transition-colors duration-fast ease-standard motion-reduce:transition-none',
                  on ? 'bg-accent text-on-accent' : 'bg-inset text-ink-3 shadow-hairline',
                )}
                aria-hidden="true"
              >
                <AnimatePresence initial={false}>
                  {on ? (
                    <motion.span
                      className="grid place-items-center"
                      initial={reduced ? false : { scale: 0.6, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      exit={
                        reduced
                          ? { opacity: 0, transition: { duration: 0 } }
                          : { scale: 0.6, opacity: 0 }
                      }
                      transition={reduced ? { duration: 0 } : motionTokens.spring.snappy}
                    >
                      <Check size={11} strokeWidth={3} />
                    </motion.span>
                  ) : null}
                </AnimatePresence>
              </span>
            </button>
          )
        })}
      </div>
    </section>
  )
}

export default DiffViewer
