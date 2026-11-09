'use client'

import {
  ArrowUp,
  Check,
  CornerDownLeft,
  GripVertical,
  ListPlus,
  Pencil,
  Play,
  Square,
  X,
} from 'lucide-react'
import { AnimatePresence, Reorder, motion, useDragControls, useReducedMotion } from 'motion/react'
import type { Transition } from 'motion/react'
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import type { KeyboardEvent } from 'react'

import { motionTokens } from '@/lib/motion-tokens'
import { cn } from '@/lib/utils'
import { Button } from '@/registry/components/button/button'

/** What the agent does with one message: the steps it shows while it works, then its reply. */
export interface MessageQueueResponse {
  /** One line per step, shown in turn while the agent works. */
  steps: string[]
  reply: string
}

/** A follow-up waiting for the agent. */
export interface QueuedMessage {
  id: string
  text: string
}

/** Text on the card. Leave out any key to keep its English default. */
export interface MessageQueueLabels {
  working: string
  idle: string
  /** Accessible name of the message field. */
  field: string
  placeholder: string
  /** Placeholder while the agent works, when Enter queues. */
  placeholderQueue: string
  send: string
  /** The send button's text while the agent works. */
  queue: string
  addToQueue: string
  stop: string
  queued: string
  paused: string
  resume: string
  clear: string
  edit: string
  editField: string
  sendNow: string
  sendNowHint: string
  remove: string
  /** Hint after the Enter key glyph while the agent works. */
  enterQueues: string
  /** Hint after the modifier and Enter glyphs while the agent works. */
  modEnterSends: string
  idleHint: string
}

const DEFAULT_LABELS: MessageQueueLabels = {
  working: 'Working',
  idle: 'Idle',
  field: 'Message the agent',
  placeholder: 'Ask the agent to do something…',
  placeholderQueue: 'Queue a follow-up…',
  send: 'Send',
  queue: 'Queue',
  addToQueue: 'Add to queue',
  stop: 'Stop the agent',
  queued: 'Queued',
  paused: 'Queue paused',
  resume: 'Resume',
  clear: 'Clear',
  edit: 'Edit',
  editField: 'Edit queued message',
  sendNow: 'Send now',
  sendNowHint: 'Stop the agent and send this now',
  remove: 'Remove from queue',
  enterQueues: 'to queue',
  modEnterSends: 'to send now',
  idleHint: 'The agent picks up queued messages when it finishes',
}

export interface MessageQueueProps {
  /** Shown in the header: the task or thread the agent works on. */
  title?: string
  /** The message the agent is working on when the card mounts. */
  initialPrompt?: string
  /** Follow-ups already waiting, in order. */
  initialQueue?: string[]
  /**
   * How the agent answers a message. Called when the message goes to the agent: straight away, from
   * the queue, or by Send now.
   */
  respond?: (text: string) => MessageQueueResponse
  /** Milliseconds each step of a run shows for. */
  stepMs?: number
  labels?: Partial<MessageQueueLabels>
  className?: string
}

interface UserEntry {
  id: string
  role: 'user'
  text: string
}

interface AgentEntry {
  id: string
  role: 'agent'
  steps: string[]
  reply: string
  step: number
  status: 'running' | 'done' | 'stopped'
  seconds: number
}

type Entry = UserEntry | AgentEntry

const DEMO: Record<string, MessageQueueResponse> = {
  'Add login to the workspace': {
    steps: [
      'Reading apps/web/src/app/sign-in/page.tsx',
      'Finding every getSession call',
      'Editing 5 files',
      'Running auth tests',
    ],
    reply:
      '/sign-in and /sign-up now open the workspace. I updated 5 files and the auth tests pass.',
  },
  'Also add a test for an expired session': {
    steps: ['Opening session.test.ts', 'Writing the expired session case', 'Running auth tests'],
    reply: 'Added a test that expires a session mid-request and checks for a 401. 14 of 14 pass.',
  },
  'Then move the task to review': {
    steps: ['Opening tasks/add-login.md', 'Setting status to review', 'Linking the new test'],
    reply: 'Add login is in review, with the expired session test linked in its history.',
  },
}

const DEMO_QUEUE = ['Also add a test for an expired session', 'Then move the task to review']

const demoRespond = (text: string): MessageQueueResponse =>
  DEMO[text] ?? {
    steps: ['Reading the thread', 'Making the change', 'Checking the result'],
    reply: 'Done. The tests still pass.',
  }

const APPLE = /Mac|iPhone|iPad/
/** The pause between one run ending and the next queued message going in, so the hand-off reads. */
const HANDOFF_MS = 450
const enter: Transition = {
  duration: motionTokens.duration.standard,
  ease: [...motionTokens.ease.enter],
}

/** The user's message and the agent's run that answers it. */
function startRun(
  text: string,
  respond: (text: string) => MessageQueueResponse,
  n: number,
): [UserEntry, AgentEntry] {
  return [
    { id: `u-${n}`, role: 'user', text },
    { id: `a-${n}`, role: 'agent', ...respond(text), step: 0, status: 'running', seconds: 0 },
  ]
}

const noSubscribe = () => () => {}

/** The modifier that sends now: the Command glyph on Apple devices, Ctrl elsewhere. */
function useModKey() {
  return useSyncExternalStore(
    noSubscribe,
    () => (APPLE.test(navigator.userAgent) ? '⌘' : 'Ctrl'),
    () => '⌘',
  )
}

function AgentBlock({ entry, reduced }: { entry: AgentEntry; reduced: boolean }) {
  const working = entry.status === 'running'
  const current = entry.steps[Math.min(entry.step, entry.steps.length - 1)]
  return (
    <div className="grid gap-1.5">
      <div className="flex h-5 items-center gap-2 text-xs leading-body text-ink-2">
        {working ? (
          <>
            <span
              aria-hidden="true"
              className="flex size-3.5 flex-none items-center justify-center"
            >
              <motion.span
                className="size-1.5 rounded-full bg-accent"
                animate={reduced ? undefined : { opacity: [0.35, 1, 0.35] }}
                // A breathing dot: one slow loop, not a token transition.
                transition={{ duration: 1.2, repeat: Infinity, ease: 'easeInOut' }}
              />
            </span>
            <span className="relative h-5 min-w-0 flex-1 overflow-hidden">
              <AnimatePresence initial={false} mode="popLayout">
                <motion.span
                  key={entry.step}
                  className="absolute inset-0 truncate leading-5"
                  initial={reduced ? { opacity: 0 } : { opacity: 0, y: 10, filter: 'blur(2px)' }}
                  animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                  exit={reduced ? { opacity: 0 } : { opacity: 0, y: -10, filter: 'blur(2px)' }}
                  transition={enter}
                >
                  {current}
                </motion.span>
              </AnimatePresence>
            </span>
            <span className="flex-none text-ink-3 tabular-nums">
              {entry.step + 1}/{entry.steps.length} · {entry.seconds}s
            </span>
          </>
        ) : (
          <>
            {entry.status === 'done' ? (
              <Check size={14} strokeWidth={2} aria-hidden="true" className="text-green" />
            ) : (
              <Square size={10} aria-hidden="true" className="fill-current" />
            )}
            <span>
              {entry.status === 'done'
                ? `${entry.steps.length} steps · ${entry.seconds}s`
                : `Stopped after ${entry.step} of ${entry.steps.length} steps`}
            </span>
          </>
        )}
      </div>
      <AnimatePresence initial={false}>
        {entry.status === 'done' ? (
          <motion.p
            className="m-0 text-label leading-body text-ink"
            initial={reduced ? { opacity: 0 } : { opacity: 0, filter: 'blur(3px)' }}
            animate={{ opacity: 1, filter: 'blur(0px)' }}
            transition={enter}
          >
            {entry.reply}
          </motion.p>
        ) : null}
      </AnimatePresence>
    </div>
  )
}

function QueueRow({
  message,
  index,
  count,
  next,
  progress,
  reduced,
  t,
  onEdit,
  onMove,
  onRemove,
  onSendNow,
  handleRef,
}: {
  message: QueuedMessage
  index: number
  count: number
  next: boolean
  progress: number
  reduced: boolean
  t: MessageQueueLabels
  onEdit: (text: string) => void
  onMove: (by: -1 | 1) => void
  onRemove: () => void
  onSendNow: () => void
  handleRef: (element: HTMLButtonElement | null) => void
}) {
  const controls = useDragControls()
  const [dragging, setDragging] = useState(false)
  const [editing, setEditing] = useState(false)
  const [value, setValue] = useState(message.text)
  const inputRef = useRef<HTMLInputElement>(null)
  const editRef = useRef<HTMLButtonElement>(null)
  /** Set once an edit ends, so the blur that follows cannot save it again. */
  const finished = useRef(false)

  useEffect(() => {
    if (!editing) return
    finished.current = false
    inputRef.current?.focus()
    inputRef.current?.select()
  }, [editing])

  /** Ends the edit. Escape passes `save: false`; keyboard exits put focus back on Edit. */
  const finish = (save: boolean, refocus: boolean) => {
    if (finished.current) return
    finished.current = true
    const text = value.trim()
    if (save && text) onEdit(text)
    else setValue(message.text)
    setEditing(false)
    if (refocus) requestAnimationFrame(() => editRef.current?.focus())
  }

  return (
    <Reorder.Item
      value={message}
      dragControls={controls}
      dragListener={false}
      dragMomentum={false}
      onDragStart={() => setDragging(true)}
      onDragEnd={() => setDragging(false)}
      initial={reduced ? { opacity: 0 } : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, transition: { duration: motionTokens.duration.exit } }}
      transition={reduced ? { duration: 0 } : motionTokens.spring.smooth}
      className={cn(
        'group/row relative flex h-9 min-w-0 items-center gap-1 overflow-hidden rounded-control bg-surface pr-1 pl-0.5 shadow-hairline transition-shadow duration-fast ease-standard',
        dragging && 'z-10 shadow-raised',
      )}
    >
      <button
        ref={handleRef}
        type="button"
        aria-label={`Move "${message.text}", position ${index + 1} of ${count}. Use the arrow keys to reorder.`}
        className="grid size-7 flex-none cursor-grab touch-none place-items-center rounded-button text-ink-3 transition-colors duration-fast ease-standard hover:bg-hover hover:text-ink active:cursor-grabbing"
        onPointerDown={(event) => controls.start(event)}
        onKeyDown={(event) => {
          if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
            event.preventDefault()
            onMove(event.key === 'ArrowUp' ? -1 : 1)
          }
        }}
      >
        <GripVertical size={14} strokeWidth={1.75} aria-hidden="true" />
      </button>
      {next ? (
        <motion.span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-px origin-left bg-accent"
          initial={false}
          animate={{ scaleX: progress, opacity: progress > 0 ? 1 : 0 }}
          transition={reduced ? { duration: 0 } : motionTokens.spring.smooth}
        />
      ) : null}
      <span className="w-3.5 flex-none text-center text-caption text-ink-3 tabular-nums">
        {index + 1}
      </span>
      {editing ? (
        <input
          ref={inputRef}
          aria-label={t.editField}
          value={value}
          onChange={(event) => setValue(event.target.value)}
          onBlur={() => finish(true, false)}
          onKeyDown={(event) => {
            if (event.nativeEvent.isComposing) return
            if (event.key === 'Enter') {
              event.preventDefault()
              finish(true, true)
            } else if (event.key === 'Escape') {
              event.preventDefault()
              finish(false, true)
            }
          }}
          className="h-7 min-w-0 flex-1 rounded-chip border-0 bg-field px-1.5 text-label-sm text-ink outline-none [@media(pointer:coarse)]:text-base"
        />
      ) : (
        <p className="m-0 min-w-0 flex-1 truncate px-1.5 text-label-sm leading-body text-ink">
          {message.text}
        </p>
      )}
      <div className="flex flex-none items-center transition-opacity duration-fast ease-standard [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-focus-within/row:opacity-100 [@media(hover:hover)]:group-hover/row:opacity-100">
        <Button
          ref={editRef}
          variant="ghost"
          size="xs"
          aria-label={t.edit}
          onClick={() => setEditing(true)}
        >
          <Pencil size={14} strokeWidth={1.75} aria-hidden="true" />
        </Button>
        <Button
          variant="ghost"
          size="xs"
          aria-label={t.sendNow}
          title={t.sendNowHint}
          onClick={onSendNow}
        >
          <ArrowUp size={14} strokeWidth={1.75} aria-hidden="true" />
        </Button>
        <Button variant="ghost" size="xs" aria-label={t.remove} onClick={onRemove}>
          <X size={14} strokeWidth={1.75} aria-hidden="true" />
        </Button>
      </div>
    </Reorder.Item>
  )
}

/**
 * A chat with an agent that keeps working while you type: Enter queues a follow-up, Cmd or Ctrl
 * Enter interrupts and sends it now. The queue sits above the composer, where rows can be dragged
 * or moved with the arrow keys, edited, sent now or removed. When a run ends the next message goes
 * in on its own; stopping the agent pauses the queue until you resume it.
 */
export function MessageQueue({
  title = 'Add login',
  initialPrompt = 'Add login to the workspace',
  initialQueue = DEMO_QUEUE,
  respond = demoRespond,
  stepMs = 1700,
  labels,
  className,
}: MessageQueueProps) {
  const t = { ...DEFAULT_LABELS, ...labels }
  const reduced = useReducedMotion() ?? false
  const counter = useRef(0)
  const nextId = () => (counter.current += 1)

  const [entries, setEntries] = useState<Entry[]>(() => [
    { id: 'u-0', role: 'user', text: initialPrompt },
    { id: 'a-0', role: 'agent', ...respond(initialPrompt), step: 0, status: 'running', seconds: 0 },
  ])
  const [queue, setQueue] = useState<QueuedMessage[]>(() =>
    initialQueue.map((text, i) => ({ id: `initial-${i}`, text })),
  )
  const [paused, setPaused] = useState(false)
  const [draft, setDraft] = useState('')
  const [announcement, setAnnouncement] = useState('')
  const moved = useRef<string | null>(null)
  const mod = useModKey()
  const scrollRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const handles = useRef(new Map<string, HTMLButtonElement>())

  const last = entries.at(-1)
  const running = last?.role === 'agent' && last.status === 'running'
  const runId = running ? last.id : null
  const runStep = running ? last.step : -1

  // Step the current run along.
  useEffect(() => {
    if (!runId) return
    const id = setTimeout(() => {
      setEntries((list) =>
        list.map((e) => {
          if (e.id !== runId || e.role !== 'agent') return e
          const step = e.step + 1
          return step >= e.steps.length ? { ...e, step, status: 'done' } : { ...e, step }
        }),
      )
    }, stepMs)
    return () => clearTimeout(id)
  }, [runId, runStep, stepMs])

  // A clock for the run, so "2/4 · 3s" keeps moving.
  useEffect(() => {
    if (!running) return
    const id = setInterval(() => {
      setEntries((list) =>
        list.map((e) =>
          e.role === 'agent' && e.status === 'running' ? { ...e, seconds: e.seconds + 1 } : e,
        ),
      )
    }, 1000)
    return () => clearInterval(id)
  }, [running])

  // When a run ends, the next queued message goes in.
  useEffect(() => {
    if (running || paused || queue.length === 0) return
    const id = setTimeout(() => {
      const [next, ...rest] = queue
      if (!next) return
      setQueue(rest)
      counter.current += 1
      const n = counter.current
      setEntries((list) => [...list, ...startRun(next.text, respond, n)])
    }, HANDOFF_MS)
    return () => clearTimeout(id)
  }, [running, paused, queue, respond])

  // Keep the newest activity in view.
  const entryCount = entries.length
  useEffect(() => {
    const el = scrollRef.current
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: reduced ? 'auto' : 'smooth' })
  }, [entryCount, runStep, reduced])

  // Reordering moves DOM nodes, which can drop focus: keep it on the handle that moved.
  useEffect(() => {
    const id = moved.current
    if (!id) return
    moved.current = null
    const handle = handles.current.get(id)
    if (handle && document.activeElement !== handle) handle.focus()
  }, [queue])

  /** Interrupts the run and sends this message straight away. */
  const sendNow = (text: string) => {
    const n = nextId()
    setPaused(false)
    setEntries((list) => [
      ...list.map((e) =>
        e.role === 'agent' && e.status === 'running' ? { ...e, status: 'stopped' as const } : e,
      ),
      ...startRun(text, respond, n),
    ])
  }

  const submit = (now: boolean) => {
    const text = draft.trim()
    if (!text) return
    setDraft('')
    if (running && !now) {
      setQueue((q) => [...q, { id: `q-${nextId()}`, text }])
      return
    }
    sendNow(text)
  }

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    // Enter that confirms an IME candidate must not send.
    if (event.nativeEvent.isComposing) return
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      submit(event.metaKey || event.ctrlKey)
    }
  }

  // Remove, Clear and Send now take their control away, so keyboard focus goes to the composer
  // rather than the page. Only from the keyboard: a tap should not raise the on-screen keyboard.
  const toComposer = () => {
    if (document.activeElement?.matches(':focus-visible'))
      inputRef.current?.focus({ preventScroll: true })
  }

  const move = (index: number, by: -1 | 1) => {
    const to = index + by
    const item = queue[index]
    if (!item || to < 0 || to >= queue.length) return
    const copy = [...queue]
    copy.splice(index, 1)
    copy.splice(to, 0, item)
    setQueue(copy)
    moved.current = item.id
    setAnnouncement(`Moved "${item.text}" to position ${to + 1}`)
  }

  const queueing = running && draft.trim().length > 0
  const mode: 'stop' | 'queue' | 'send' = queueing ? 'queue' : running ? 'stop' : 'send'
  const progress = running && last.steps.length > 0 ? (last.step + 1) / last.steps.length : 0
  const queuePaused = paused && !running

  return (
    <div
      className={cn(
        'flex w-full max-w-md min-w-0 flex-col rounded-card bg-surface shadow-card',
        className,
      )}
    >
      <header className="flex items-center gap-2 border-b border-line px-4 py-3">
        <h3 className="m-0 min-w-0 flex-1 truncate text-label font-medium text-ink">{title}</h3>
        <span className={cn('text-xs tabular-nums', running ? 'text-ink-2' : 'text-ink-3')}>
          {running ? t.working : t.idle}
        </span>
      </header>

      <div ref={scrollRef} className="h-72 overflow-y-auto overscroll-contain px-4 py-4">
        <div className="flex min-h-full flex-col justify-end gap-4">
          <AnimatePresence initial={false}>
            {entries.map((entry) => (
              <motion.div
                key={entry.id}
                initial={reduced ? { opacity: 0 } : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={enter}
              >
                {entry.role === 'user' ? (
                  <div className="flex justify-end">
                    <p className="m-0 max-w-[85%] rounded-window bg-hover px-3.5 py-2 text-label leading-body text-ink">
                      {entry.text}
                    </p>
                  </div>
                ) : (
                  <AgentBlock entry={entry} reduced={reduced} />
                )}
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </div>

      <div className="p-2 pt-0">
        <div className="rounded-card bg-field shadow-hairline">
          <AnimatePresence initial={false}>
            {queue.length > 0 ? (
              <motion.div
                className="overflow-hidden"
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={reduced ? { duration: 0 } : motionTokens.spring.smooth}
              >
                <div className="border-b border-line px-1.5 pt-1.5 pb-1">
                  <div className="flex h-7 items-center gap-1 pl-1.5 text-caption text-ink-2">
                    <span>
                      {queuePaused ? t.paused : t.queued}
                      <span className="ml-1 tabular-nums">{queue.length}</span>
                    </span>
                    {queuePaused ? (
                      <Button variant="quiet" size="xs" onClick={() => setPaused(false)}>
                        <Play
                          size={12}
                          strokeWidth={2}
                          aria-hidden="true"
                          className="fill-current"
                        />
                        {t.resume}
                      </Button>
                    ) : null}
                    <Button
                      variant="ghost"
                      size="xs"
                      className="ml-auto"
                      onClick={() => {
                        setQueue([])
                        toComposer()
                      }}
                    >
                      {t.clear}
                    </Button>
                  </div>
                  <Reorder.Group
                    axis="y"
                    values={queue}
                    onReorder={setQueue}
                    className="m-0 grid list-none gap-1 p-0"
                  >
                    <AnimatePresence initial={false}>
                      {queue.map((message, index) => (
                        <QueueRow
                          key={message.id}
                          message={message}
                          index={index}
                          count={queue.length}
                          next={index === 0}
                          progress={queuePaused ? 0 : progress}
                          reduced={reduced}
                          t={t}
                          onEdit={(text) =>
                            setQueue((q) =>
                              q.map((m) => (m.id === message.id ? { ...m, text } : m)),
                            )
                          }
                          onMove={(by) => move(index, by)}
                          onRemove={() => {
                            setQueue((q) => q.filter((m) => m.id !== message.id))
                            toComposer()
                          }}
                          onSendNow={() => {
                            setQueue((q) => q.filter((m) => m.id !== message.id))
                            sendNow(message.text)
                            toComposer()
                          }}
                          handleRef={(element) => {
                            if (element) handles.current.set(message.id, element)
                            else handles.current.delete(message.id)
                          }}
                        />
                      ))}
                    </AnimatePresence>
                  </Reorder.Group>
                </div>
              </motion.div>
            ) : null}
          </AnimatePresence>
          <span aria-live="polite" className="sr-only">
            {announcement}
          </span>
          <div className="flex items-end gap-2 p-2">
            <textarea
              ref={inputRef}
              aria-label={t.field}
              rows={1}
              value={draft}
              placeholder={running ? t.placeholderQueue : t.placeholder}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={onKeyDown}
              className="field-sizing-content max-h-28 min-h-8 flex-1 resize-none border-0 bg-transparent px-1.5 py-1.5 text-label leading-5 text-ink outline-none placeholder:text-ink-3 [@media(pointer:coarse)]:text-base"
            />
            <Button
              size="sm"
              variant={mode === 'stop' ? 'secondary' : 'primary'}
              aria-label={mode === 'stop' ? t.stop : mode === 'queue' ? t.addToQueue : t.send}
              disabled={mode !== 'stop' && !draft.trim()}
              onClick={
                mode === 'stop'
                  ? () => {
                      setEntries((list) =>
                        list.map((e) =>
                          e.role === 'agent' && e.status === 'running'
                            ? { ...e, status: 'stopped' }
                            : e,
                        ),
                      )
                      setPaused(queue.length > 0)
                    }
                  : () => submit(false)
              }
            >
              {mode === 'stop' ? (
                <Square size={12} aria-hidden="true" className="fill-current" />
              ) : mode === 'queue' ? (
                <>
                  <ListPlus size={14} strokeWidth={1.75} aria-hidden="true" />
                  {t.queue}
                </>
              ) : (
                <ArrowUp size={16} strokeWidth={2} aria-hidden="true" />
              )}
            </Button>
          </div>
        </div>
        <p className="m-0 flex h-7 items-center gap-1 px-2 text-caption text-ink-3">
          {running ? (
            <>
              <CornerDownLeft size={12} aria-hidden="true" />
              {t.enterQueues}
              <span className="mx-1" aria-hidden="true">
                ·
              </span>
              <kbd className="font-body">{mod}</kbd>
              <CornerDownLeft size={12} aria-hidden="true" />
              {t.modEnterSends}
            </>
          ) : (
            t.idleHint
          )}
        </p>
      </div>
    </div>
  )
}

export default MessageQueue
