'use client'

import { ChevronLeft, ChevronRight, Pencil } from 'lucide-react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useEffect, useMemo, useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'

import { motionTokens } from '@/lib/motion-tokens'
import { cn } from '@/lib/utils'
import { Button } from '@/registry/components/button/button'
import { TextShimmer } from '@/registry/components/text-shimmer/text-shimmer'
import { Tooltip } from '@/registry/components/tooltip/tooltip'

/** One message on one branch. Messages that share a parent are versions of each other: a fork. */
export interface BranchMessage {
  id: string
  role: 'user' | 'assistant'
  text: string
  /** Id of the message this one answers or follows. Leave it out for a first message. */
  parent?: string
}

/** Text on the card. Leave out any key to keep its English default. */
export interface ChatBranchesLabels {
  branch: string
  branches: string
  /** Accessible name of the branch map. */
  map: string
  you: string
  reply: string
  edit: string
  previous: string
  next: string
  editHint: string
  cancel: string
  send: string
  thinking: string
  /** The reply when `reply` throws or rejects. */
  failed: string
}

const DEFAULT_LABELS: ChatBranchesLabels = {
  branch: 'branch',
  branches: 'branches',
  map: 'Branches',
  you: 'You asked',
  reply: 'Reply',
  edit: 'Edit message',
  previous: 'Previous version',
  next: 'Next version',
  editHint: 'Sending starts a new branch',
  cancel: 'Cancel',
  send: 'Send',
  thinking: 'Thinking',
  failed: 'That did not go through. Edit the message to try again.',
}

export interface ChatBranchesProps {
  /** Heading over the conversation. */
  title?: string
  /** Every message on every branch. The first child of each message is the branch shown first. */
  messages?: BranchMessage[]
  /**
   * Answers an edited message, which becomes a new branch. May return a promise; the reply shows a
   * thinking line until it settles, then types out.
   */
  reply?: (prompt: string) => string | Promise<string>
  labels?: Partial<ChatBranchesLabels>
  className?: string
}

interface Node {
  id: string
  role: 'root' | 'user' | 'assistant'
  text: string
  parent: string | null
  children: string[]
}

type Tree = Record<string, Node>
type Control = 'prev' | 'next' | 'edit'

const ROOT = 'root'
/* Rail geometry in px: one row per depth, one lane per branch, padding round the drawing. */
const ROW = 30
const LANE = 18
const PAD = 12
const WORD_GAP = /(\s+)/
/** Content timing: two words every 45 ms reads as a reply typing out. */
const WORD_MS = 45

const DEMO_MESSAGES: BranchMessage[] = [
  { id: 'u1', role: 'user', text: 'Write a LinkedIn post about our Q3 launch.' },
  {
    id: 'a1',
    role: 'assistant',
    parent: 'u1',
    text: 'Q3 is out. Polaris now writes from what your team has approved, flags any claim your material cannot back, and takes each piece through review, scheduling and publishing.\nThe Q3 launch announcement has the full list.',
  },
  { id: 'u2', role: 'user', parent: 'a1', text: 'Make it shorter.' },
  {
    id: 'a2',
    role: 'assistant',
    parent: 'u2',
    text: 'Q3 is out: Polaris writes from what your team has approved and flags any claim it cannot back. Details in the Q3 launch announcement.',
  },
  { id: 'u2b', role: 'user', parent: 'a1', text: 'Lead with the review flow.' },
  {
    id: 'a2b',
    role: 'assistant',
    parent: 'u2b',
    text: 'Every draft now goes through review before it is scheduled. Polaris flags any claim your material cannot back, so approvers see first what needs a source.',
  },
  { id: 'u1b', role: 'user', text: 'Write a LinkedIn post about the FairRent API launch.' },
  {
    id: 'a1b',
    role: 'assistant',
    parent: 'u1b',
    text: 'The FairRent API is live. Send a rent and get a fairness score back, with grade A starting at 85.',
  },
]

const TRAILING_STOP = /[.!?]+$/

const demoReply = (prompt: string) => {
  const quoted = prompt.replace(TRAILING_STOP, '')
  const short = quoted.length > 48 ? `${quoted.slice(0, 48)}…` : quoted
  return `Here is a version built around “${short}”. It keeps to the facts in the Q3 launch announcement, so no claim needs a new source.`
}

function buildTree(messages: BranchMessage[]): Tree {
  const tree: Tree = { [ROOT]: { id: ROOT, role: 'root', text: '', parent: null, children: [] } }
  for (const m of messages)
    tree[m.id] = { id: m.id, role: m.role, text: m.text, parent: m.parent ?? ROOT, children: [] }
  for (const m of messages) tree[m.parent ?? ROOT]?.children.push(m.id)
  return tree
}

/** Follow the picked child at every fork, from the top down to a leaf. */
function pathOf(tree: Tree, picked: Record<string, number>) {
  const path: string[] = []
  let node = tree[ROOT]
  while (node && node.children.length > 0) {
    const next = node.children[Math.min(picked[node.id] ?? 0, node.children.length - 1)]
    if (!next) break
    path.push(next)
    node = tree[next]
  }
  return path
}

/** Rows by depth; a first child keeps its parent's lane, later ones branch off to the right. */
function layout(tree: Tree) {
  const pos: Record<string, { row: number; lane: number }> = {}
  let lanes = 1
  let rows = 1
  const visit = (id: string, row: number, lane: number) => {
    pos[id] = { row, lane }
    rows = Math.max(rows, row + 1)
    tree[id]?.children.forEach((child, i) => {
      if (i === 0) visit(child, row + 1, lane)
      else {
        visit(child, row + 1, lanes)
        lanes += 1
      }
    })
  }
  visit(ROOT, 0, 0)
  return { pos, lanes, rows }
}

function EditBox({
  initial,
  t,
  onCancel,
  onSubmit,
}: {
  initial: string
  t: ChatBranchesLabels
  onCancel: () => void
  onSubmit: (text: string) => void
}) {
  const [draft, setDraft] = useState(initial)
  const ref = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    const el = ref.current
    el?.focus()
    el?.setSelectionRange(el.value.length, el.value.length)
  }, [])

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    // Enter that confirms an IME candidate must not send.
    if (event.nativeEvent.isComposing) return
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      onSubmit(draft)
    } else if (event.key === 'Escape') onCancel()
  }

  return (
    <div className="w-full max-w-[85%] rounded-card bg-hover p-2">
      <textarea
        ref={ref}
        aria-label={t.edit}
        rows={2}
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        onKeyDown={onKeyDown}
        className="block w-full resize-none border-0 bg-transparent px-1.5 py-1 text-sm leading-body text-ink outline-none [@media(pointer:coarse)]:text-base"
      />
      <div className="mt-1 flex items-center justify-between gap-2">
        <p className="m-0 pl-1.5 text-caption text-ink-2">{t.editHint}</p>
        <div className="flex gap-1.5">
          <Button variant="ghost" size="xs" onClick={onCancel}>
            {t.cancel}
          </Button>
          <Button size="xs" disabled={!draft.trim()} onClick={() => onSubmit(draft)}>
            {t.send}
          </Button>
        </div>
      </div>
    </div>
  )
}

function MessageView({
  node,
  siblings,
  editing,
  focus,
  lit,
  words,
  t,
  onEdit,
  onCancel,
  onFocused,
  onSubmit,
  onStep,
}: {
  node: Node
  siblings: string[]
  editing: boolean
  /** Takes focus on mount: the pager arrow or Edit that brought this message here. */
  focus?: Control
  lit: boolean
  /** Words shown while the reply types out; -1 while it is still being written. */
  words?: number
  t: ChatBranchesLabels
  onFocused: () => void
  onEdit: () => void
  onCancel: () => void
  onSubmit: (text: string) => void
  onStep: (by: -1 | 1) => void
}) {
  const editRef = useRef<HTMLButtonElement>(null)
  const prevRef = useRef<HTMLButtonElement>(null)
  const nextRef = useRef<HTMLButtonElement>(null)
  const wasEditing = useRef(editing)

  useEffect(() => {
    if (!focus) return
    // At the first or last version that arrow is disabled, so the other one takes focus.
    const order =
      focus === 'edit'
        ? [editRef]
        : [focus === 'prev' ? prevRef : nextRef, focus === 'prev' ? nextRef : prevRef, editRef]
    order
      .map((ref) => ref.current)
      .find((button) => button && !button.disabled)
      ?.focus({ preventScroll: true })
    onFocused()
  }, [focus, onFocused])

  // Cancelling unmounts the text box, so focus goes back to Edit.
  useEffect(() => {
    if (wasEditing.current && !editing) editRef.current?.focus()
    wasEditing.current = editing
  }, [editing])

  if (node.role === 'assistant') {
    if (words === -1)
      return <TextShimmer className="text-sm leading-body text-ink-2">{t.thinking}</TextShimmer>
    const text =
      words === undefined ? node.text : node.text.split(WORD_GAP).slice(0, words).join('')
    return (
      <p
        className={cn(
          'm-0 -mx-2 rounded-control px-2 py-1 text-sm leading-body whitespace-pre-line text-ink transition-colors duration-fast ease-standard',
          lit && 'bg-hover',
        )}
      >
        {text}
        {words === undefined ? null : (
          <span
            aria-hidden="true"
            className="ml-0.5 inline-block h-3.5 w-1.5 translate-y-0.5 rounded-mark bg-ink"
          />
        )}
      </p>
    )
  }

  const index = siblings.indexOf(node.id)
  return (
    <div className="group flex flex-col items-end gap-1">
      {editing ? (
        <EditBox initial={node.text} t={t} onCancel={onCancel} onSubmit={onSubmit} />
      ) : (
        <p
          className={cn(
            'm-0 max-w-[85%] rounded-window bg-hover px-3.5 py-2 text-sm leading-body text-ink transition-colors duration-fast ease-standard',
            lit && 'bg-hover-2',
          )}
        >
          {node.text}
        </p>
      )}
      {editing ? null : (
        <div className="flex h-7 items-center gap-0.5 text-ink-3">
          <Button
            ref={editRef}
            variant="ghost"
            size="xs"
            aria-label={t.edit}
            className="opacity-0 transition-[opacity,color,background-color] group-hover:opacity-100 focus-visible:opacity-100 [@media(hover:none)]:opacity-100"
            onClick={onEdit}
          >
            <Pencil size={14} strokeWidth={1.75} aria-hidden="true" />
          </Button>
          {siblings.length > 1 ? (
            <>
              <Button
                ref={prevRef}
                variant="ghost"
                size="xs"
                aria-label={t.previous}
                disabled={index === 0}
                onClick={() => onStep(-1)}
              >
                <ChevronLeft size={14} strokeWidth={1.75} aria-hidden="true" />
              </Button>
              <span className="min-w-7 text-center font-code text-caption text-ink-2 tabular-nums">
                {index + 1}/{siblings.length}
              </span>
              <Button
                ref={nextRef}
                variant="ghost"
                size="xs"
                aria-label={t.next}
                disabled={index === siblings.length - 1}
                onClick={() => onStep(1)}
              >
                <ChevronRight size={14} strokeWidth={1.75} aria-hidden="true" />
              </Button>
            </>
          ) : null}
        </div>
      )}
    </div>
  )
}

function Rail({
  tree,
  map,
  path,
  hover,
  reduced,
  t,
  onHover,
  onPick,
}: {
  tree: Tree
  map: ReturnType<typeof layout>
  path: string[]
  hover: string | null
  reduced: boolean
  t: ChatBranchesLabels
  onHover: (id: string | null) => void
  onPick: (id: string) => void
}) {
  const on = new Set([ROOT, ...path])
  const width = PAD * 2 + (map.lanes - 1) * LANE
  const height = PAD * 2 + (map.rows - 1) * ROW
  const at = (id: string) => ({
    x: PAD + (map.pos[id]?.lane ?? 0) * LANE,
    y: PAD + (map.pos[id]?.row ?? 0) * ROW,
  })
  const nodes = Object.values(tree)
  const edges = nodes.flatMap((n) => n.children.map((child) => ({ from: n.id, to: child })))
  const draw = reduced ? { duration: 0 } : motionTokens.spring.smooth

  return (
    <nav
      aria-label={t.map}
      className="relative w-[76px] flex-none [scrollbar-width:none] overflow-auto border-l border-line bg-canvas sm:w-[92px]"
    >
      <div className="relative mx-auto" style={{ width, height }}>
        <svg aria-hidden="true" className="block overflow-visible" width={width} height={height}>
          {edges.map(({ from, to }) => {
            const a = at(from)
            const b = at(to)
            const lit = on.has(from) && on.has(to)
            const d =
              a.x === b.x
                ? `M ${a.x} ${a.y} L ${b.x} ${b.y}`
                : `M ${a.x} ${a.y} C ${a.x} ${a.y + ROW * 0.7} ${b.x} ${b.y - ROW * 0.7} ${b.x} ${b.y}`
            return (
              <motion.path
                key={`${from}-${to}`}
                d={d}
                className={cn(
                  'fill-none transition-[stroke] duration-standard ease-standard',
                  lit ? 'stroke-accent' : 'stroke-line-strong',
                )}
                strokeWidth={lit ? 1.75 : 1.25}
                initial={{ pathLength: 0, opacity: 0 }}
                animate={{ pathLength: 1, opacity: 1 }}
                transition={draw}
              />
            )
          })}
          {nodes.map((n) => {
            const p = at(n.id)
            const lit = on.has(n.id)
            return (
              <motion.circle
                key={n.id}
                cx={p.x}
                cy={p.y}
                r={n.role === 'root' ? 2.5 : 3.5}
                strokeWidth={1.5}
                className={cn(
                  'transition-[fill,stroke] duration-standard ease-standard',
                  lit ? 'stroke-accent' : 'stroke-line-strong',
                  n.role === 'assistant'
                    ? lit
                      ? 'fill-accent'
                      : 'fill-line-strong'
                    : 'fill-canvas',
                )}
                initial={reduced ? false : { scale: 0.5, opacity: 0 }}
                animate={{ scale: hover === n.id && !reduced ? 1.45 : 1, opacity: 1 }}
                transition={reduced ? { duration: 0 } : motionTokens.spring.snappy}
              />
            )
          })}
        </svg>
        {nodes
          .filter((n) => n.role !== 'root')
          .map((n) => {
            const p = at(n.id)
            return (
              <Tooltip
                key={n.id}
                side="left"
                content={
                  <span className="grid gap-0.5">
                    <span className="text-xs font-medium">
                      {n.role === 'user' ? t.you : t.reply}
                    </span>
                    <span className="line-clamp-3 text-xs text-tooltip-muted">{n.text}</span>
                  </span>
                }
              >
                <button
                  type="button"
                  aria-current={on.has(n.id) ? 'step' : undefined}
                  aria-label={`${n.role === 'user' ? t.you : t.reply}: ${n.text.slice(0, 60)}`}
                  className="absolute size-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-0 bg-transparent p-0 outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                  style={{ left: p.x, top: p.y }}
                  onClick={() => onPick(n.id)}
                  onFocus={() => onHover(n.id)}
                  onBlur={() => onHover(null)}
                  onPointerEnter={() => onHover(n.id)}
                  onPointerLeave={() => onHover(null)}
                />
              </Tooltip>
            )
          })}
      </div>
    </nav>
  )
}

const slide = {
  from: (dir: number) => ({ opacity: 0, x: dir * 18 }),
  in: { opacity: 1, x: 0 },
  out: (dir: number) => ({ opacity: 0, x: dir * -18 }),
}
const fade = { from: { opacity: 0 }, in: { opacity: 1 }, out: { opacity: 0 } }

/**
 * A conversation whose messages can be edited into new branches. Editing a message of yours sends
 * it as a new version beside the old one; a pager under the message steps through its versions, and
 * a rail on the right maps every branch, with the one on screen drawn in the accent. Pressing a
 * point on the rail jumps to that branch; hovering it previews the message.
 */
export function ChatBranches({
  title = 'Q3 launch post',
  messages = DEMO_MESSAGES,
  reply = demoReply,
  labels,
  className,
}: ChatBranchesProps) {
  const t = { ...DEFAULT_LABELS, ...labels }
  const reduced = useReducedMotion() ?? false
  const [tree, setTree] = useState(() => buildTree(messages))
  const [picked, setPicked] = useState<Record<string, number>>({})
  const [dir, setDir] = useState(1)
  const [hover, setHover] = useState<string | null>(null)
  const [editing, setEditing] = useState<string | null>(null)
  /** The reply typing out: its id and how many words show, or -1 while it is still being written. */
  const [writing, setWriting] = useState<{ id: string; words: number } | null>(null)
  // Switching version or sending an edit swaps the message, and the button pressed goes with it:
  // this is the control to focus in its replacement.
  const [refocus, setRefocus] = useState<{ id: string; control: Control } | null>(null)
  const scrollRef = useRef<HTMLDivElement>(null)
  const count = useRef(0)

  const path = useMemo(() => pathOf(tree, picked), [tree, picked])
  const map = useMemo(() => layout(tree), [tree])
  const leaves = Object.values(tree).filter((n) => n.children.length === 0 && n.id !== ROOT).length

  // Type a new branch's reply out, two words at a time.
  useEffect(() => {
    if (!writing || writing.words < 0) return
    const total = tree[writing.id]?.text.split(WORD_GAP).length ?? 0
    const id = setTimeout(
      () =>
        setWriting(writing.words + 2 >= total ? null : { ...writing, words: writing.words + 2 }),
      WORD_MS,
    )
    return () => clearTimeout(id)
  }, [writing, tree])

  // Keep the newest message in view while a reply types out.
  useEffect(() => {
    const el = scrollRef.current
    if (writing && el) el.scrollTo({ top: el.scrollHeight })
  }, [writing])

  /** Points every fork above `id` at it, so the chat shows that branch. */
  const show = (id: string, by?: number) => {
    const lane = (n?: string) => (n ? (map.pos[n]?.lane ?? 0) : 0)
    setDir(by ?? (lane(id) >= lane(path.at(-1)) ? 1 : -1))
    setPicked((current) => {
      const next = { ...current }
      let child = id
      let parent = tree[id]?.parent ?? null
      while (parent) {
        next[parent] = tree[parent]?.children.indexOf(child) ?? 0
        child = parent
        parent = tree[parent]?.parent ?? null
      }
      return next
    })
  }

  const step = (id: string, by: -1 | 1) => {
    const siblings = tree[tree[id]?.parent ?? ROOT]?.children ?? []
    const next = siblings[siblings.indexOf(id) + by]
    if (!next) return
    show(next, by)
    setRefocus({ id: next, control: by < 0 ? 'prev' : 'next' })
  }

  const setReply = (id: string, text: string) => {
    setTree((current) => {
      const node = current[id]
      return node ? { ...current, [id]: { ...node, text } } : current
    })
    setWriting(reduced ? null : { id, words: 0 })
  }

  const submitEdit = (id: string, text: string) => {
    setEditing(null)
    const trimmed = text.trim()
    const parent = tree[id]?.parent ?? ROOT
    const parentNode = tree[parent]
    if (!trimmed || trimmed === tree[id]?.text || !parentNode) return
    count.current += 1
    const user = `edit-${count.current}`
    const answer = `${user}-reply`
    setTree((current) => ({
      ...current,
      [parent]: { ...parentNode, children: [...parentNode.children, user] },
      [user]: { id: user, role: 'user', text: trimmed, parent, children: [answer] },
      [answer]: { id: answer, role: 'assistant', text: '', parent: user, children: [] },
    }))
    setPicked((p) => ({ ...p, [parent]: parentNode.children.length }))
    setDir(1)
    setWriting({ id: answer, words: -1 })
    setRefocus({ id: user, control: 'edit' })
    // A plain or a promised reply both land here; a throw or a rejection answers with `failed`.
    Promise.resolve()
      .then(async () => reply(trimmed))
      .then(
        (answerText) => setReply(answer, answerText),
        () => setReply(answer, t.failed),
      )
  }

  return (
    <div
      className={cn(
        'flex h-[460px] w-full max-w-xl min-w-0 flex-col overflow-hidden rounded-card bg-surface shadow-card',
        className,
      )}
    >
      <header className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
        <h3 className="m-0 min-w-0 truncate text-label font-medium text-ink">{title}</h3>
        <p className="m-0 flex-none text-xs text-ink-2 tabular-nums">
          {leaves} {leaves === 1 ? t.branch : t.branches}
        </p>
      </header>

      <div className="relative flex min-h-0 flex-1">
        <div ref={scrollRef} className="min-w-0 flex-1 overflow-y-auto overscroll-contain p-4">
          <ol className="m-0 grid list-none gap-4 p-0">
            <AnimatePresence custom={dir} initial={false} mode="popLayout">
              {path.map((id) => {
                const node = tree[id]
                if (!node) return null
                return (
                  <motion.li
                    key={id}
                    custom={dir}
                    variants={reduced ? fade : slide}
                    initial="from"
                    animate="in"
                    exit="out"
                    transition={{
                      duration: reduced
                        ? motionTokens.duration.instant
                        : motionTokens.duration.standard,
                      ease: [...motionTokens.ease.enter],
                    }}
                    onPointerEnter={() => setHover(id)}
                    onPointerLeave={() => setHover(null)}
                  >
                    <MessageView
                      node={node}
                      siblings={tree[node.parent ?? ROOT]?.children ?? []}
                      editing={editing === id}
                      focus={refocus?.id === id ? refocus.control : undefined}
                      lit={hover === id}
                      words={writing?.id === id ? writing.words : undefined}
                      t={t}
                      onEdit={() => setEditing(id)}
                      onCancel={() => setEditing(null)}
                      onFocused={() => setRefocus(null)}
                      onSubmit={(text) => submitEdit(id, text)}
                      onStep={(by) => step(id, by)}
                    />
                  </motion.li>
                )
              })}
            </AnimatePresence>
          </ol>
        </div>
        <Rail
          tree={tree}
          map={map}
          path={path}
          hover={hover}
          reduced={reduced}
          t={t}
          onHover={setHover}
          onPick={show}
        />
      </div>
    </div>
  )
}

export default ChatBranches
