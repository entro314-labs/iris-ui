'use client'

import { CircleAlert, CircleCheck } from 'lucide-react'
import { AnimatePresence, MotionConfig, motion, useReducedMotion } from 'motion/react'
import type { TargetAndTransition, Transition } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import type { FocusEvent, KeyboardEvent, PointerEvent } from 'react'

import { motionTokens } from '@/lib/motion-tokens'
import { cn } from '@/lib/utils'
import { Button } from '@/registry/components/button/button'
import { ProgressRing } from '@/registry/components/progress-ring/progress-ring'
import { SlotText } from '@/registry/components/slot-text/slot-text'

export type StatusIslandTaskStatus = 'running' | 'done' | 'error'

export interface StatusIslandTask {
  id: string
  /** What is happening, such as "Backing up myroomie". */
  label: string
  /** A second part, shown dimmed after the label, such as "6.8 GiB". */
  detail?: string
  status: StatusIslandTaskStatus
  /** Share complete from 0 to 1 while running. Leave it out for work of unknown length. */
  progress?: number
  /** A follow-up such as Undo, Open or Retry. */
  action?: { label: string; onClick: () => void }
}

export interface StatusIslandProps {
  /** Work in flight, oldest first. The closed island shows the newest task. */
  tasks: StatusIslandTask[]
  /** Called when a finished task has been on screen for `dismissAfter`. Remove it from `tasks`. */
  onDismiss?: (id: string) => void
  /** Milliseconds a done task stays. The clock pauses while the island is open. */
  dismissAfter?: number
  className?: string
}

const ease = [...motionTokens.ease.standard] as [number, number, number, number]
const SWAP: Transition = { duration: motionTokens.duration.standard, ease }
/** Tasks that peek out behind the closed island. */
const MAX_PEEK = 2

function describe(task: StatusIslandTask) {
  return [task.label, task.detail].filter(Boolean).join(', ')
}

function TaskIcon({ task }: { task: StatusIslandTask }) {
  if (task.status === 'done')
    return (
      <CircleCheck
        size={16}
        strokeWidth={1.75}
        className="flex-none text-green"
        aria-hidden="true"
      />
    )
  if (task.status === 'error')
    return (
      <CircleAlert size={16} strokeWidth={1.75} className="flex-none text-red" aria-hidden="true" />
    )
  return (
    <span className="flex flex-none" aria-hidden="true">
      <ProgressRing
        size={16}
        tone="accent"
        progress={task.progress}
        indeterminate={task.progress === undefined}
      />
    </span>
  )
}

/**
 * The label, its detail and a trailing slot: the running percentage, or the action. Inside the
 * closed pill, which is itself a button, the action is drawn as a label and becomes a real button
 * in the open list.
 */
function TaskRow({ task, interactive }: { task: StatusIslandTask; interactive: boolean }) {
  const percent =
    task.status === 'running' && task.progress !== undefined
      ? Math.round(Math.min(1, Math.max(0, task.progress)) * 100)
      : null
  return (
    <span className="flex min-w-0 items-center gap-2.5">
      <TaskIcon task={task} />
      <span className="min-w-0 flex-1 truncate text-label leading-4">
        {task.label}
        {task.detail ? <span className="text-ink-2"> · {task.detail}</span> : null}
      </span>
      {task.action ? (
        interactive ? (
          <Button
            type="button"
            variant="secondary"
            size="xs"
            className="-my-1 flex-none"
            onClick={(event) => {
              event.stopPropagation()
              task.action?.onClick()
            }}
          >
            {task.action.label}
          </Button>
        ) : (
          <span className="-my-1 flex-none rounded-button bg-hover px-2.5 py-1 text-xs leading-body font-medium">
            {task.action.label}
          </span>
        )
      ) : percent !== null ? (
        <SlotText
          value={percent}
          format={(value) => `${value}%`}
          duration={motionTokens.duration.standard}
          stagger={0}
          spins={0}
          className="flex-none pl-3 text-xs text-ink-2"
        />
      ) : null}
    </span>
  )
}

/**
 * A pill that reports background work. It reshapes itself as tasks start, progress and finish,
 * shows the newest with the others peeking out behind it, and opens into a list of everything in
 * flight on hover, focus or tap. Status changes are announced politely; progress ticks are not.
 */
export function StatusIsland({
  tasks,
  onDismiss,
  dismissAfter = 4000,
  className,
}: StatusIslandProps) {
  const reduced = !!useReducedMotion()
  const [open, setOpen] = useState(false)
  const [announcement, setAnnouncement] = useState('')
  const doneAt = useRef(new Map<string, number>())
  const lastStatus = useRef(new Map<string, StatusIslandTaskStatus>())
  const islandRef = useRef<HTMLDivElement>(null)
  const pillRef = useRef<HTMLButtonElement>(null)
  const listRef = useRef<HTMLUListElement>(null)
  // The pill and the list swap places, so whichever held keyboard focus hands it to the other
  // instead of dropping it on the page.
  const focusList = useRef(false)
  const focusPill = useRef(false)
  const skipOpen = useRef(false)
  const current = tasks.at(-1)
  const behind = Math.min(tasks.length - 1, MAX_PEEK)
  const expanded = open && tasks.length > 0

  // Content swaps rise and blur in; reduced motion keeps only the fade.
  const blur = (px: number) => (reduced ? {} : { filter: `blur(${px}px)` })
  const enter = (y: number): TargetAndTransition => ({
    opacity: 0,
    y: reduced ? 0 : y,
    ...blur(motionTokens.blur.soft),
  })
  const shown: TargetAndTransition = { opacity: 1, y: 0, ...blur(0) }

  useEffect(() => {
    if (expanded && focusList.current) {
      focusList.current = false
      listRef.current?.focus({ preventScroll: true })
    } else if (!expanded && focusPill.current) {
      focusPill.current = false
      skipOpen.current = true
      pillRef.current?.focus({ preventScroll: true })
    }
  }, [expanded])

  // A tap anywhere else closes the list on touch screens.
  useEffect(() => {
    if (!expanded) return
    const close = (event: globalThis.PointerEvent) => {
      if (event.target instanceof Node && !islandRef.current?.contains(event.target)) setOpen(false)
    }
    document.addEventListener('pointerdown', close)
    return () => document.removeEventListener('pointerdown', close)
  }, [expanded])

  // Announce new tasks and status changes, not every progress tick.
  useEffect(() => {
    for (const task of tasks) {
      if (lastStatus.current.get(task.id) !== task.status) {
        lastStatus.current.set(task.id, task.status)
        setAnnouncement(describe(task))
      }
    }
    const ids = new Set(tasks.map((task) => task.id))
    for (const id of lastStatus.current.keys()) {
      if (!ids.has(id)) {
        lastStatus.current.delete(id)
        doneAt.current.delete(id)
      }
    }
  }, [tasks])

  // Finished tasks leave on their own, but never while someone is reading the list.
  useEffect(() => {
    if (!onDismiss || expanded) return
    const now = Date.now()
    const timers: number[] = []
    for (const task of tasks) {
      if (task.status !== 'done') continue
      const since = doneAt.current.get(task.id) ?? now
      doneAt.current.set(task.id, since)
      const left = Math.max(0, dismissAfter - (now - since))
      timers.push(window.setTimeout(() => onDismiss(task.id), left))
    }
    return () => {
      for (const timer of timers) window.clearTimeout(timer)
    }
  }, [tasks, expanded, onDismiss, dismissAfter])

  // Reading restarts the clock, so a task does not vanish as the pointer leaves.
  useEffect(() => {
    if (!expanded) return
    const now = Date.now()
    for (const id of doneAt.current.keys()) doneAt.current.set(id, now)
  }, [expanded])

  const onPointerEnter = (event: PointerEvent) => {
    if (event.pointerType === 'mouse') setOpen(true)
  }
  const onPointerLeave = (event: PointerEvent) => {
    if (event.pointerType === 'mouse') setOpen(false)
  }
  const onBlur = (event: FocusEvent<HTMLDivElement>) => {
    if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false)
  }
  const onFocus = (event: FocusEvent<HTMLDivElement>) => {
    if (skipOpen.current) {
      skipOpen.current = false
      return
    }
    const target: EventTarget = event.target
    if (target === pillRef.current) focusList.current = true
    setOpen(true)
  }
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key !== 'Escape') return
    focusPill.current = !!islandRef.current?.contains(document.activeElement)
    setOpen(false)
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className={cn('relative flex flex-col items-center font-body text-ink', className)}>
        <output className="sr-only" aria-live="polite">
          {announcement}
        </output>
        <AnimatePresence>
          {current ? (
            <motion.div
              key="island"
              className="relative isolate"
              initial={enter(8)}
              animate={shown}
              exit={enter(8)}
              transition={SWAP}
            >
              {/* Tasks waiting behind the newest one peek out above it. */}
              {Array.from({ length: behind }, (_, i) => (
                <motion.div
                  // oxlint-disable-next-line react/no-array-index-key -- the layers are positions, not tasks
                  key={i}
                  className="absolute inset-0 rounded-window bg-surface shadow-card"
                  style={{ zIndex: -1 - i }}
                  initial={false}
                  animate={{
                    opacity: expanded ? 0 : 1 - (i + 1) * 0.3,
                    y: expanded ? 0 : -(i + 1) * 5,
                    scale: 1 - (i + 1) * 0.06,
                  }}
                  transition={motionTokens.spring.morph}
                  aria-hidden="true"
                />
              ))}
              <motion.div
                ref={islandRef}
                layout
                className={cn(
                  'relative overflow-hidden bg-surface shadow-overlay',
                  // The pill and the list draw no ring of their own inside the clip; the island carries it.
                  'has-[[data-focus-target]:focus-visible]:outline-2 has-[[data-focus-target]:focus-visible]:outline-offset-2 has-[[data-focus-target]:focus-visible]:outline-(--focus-outline)',
                )}
                style={{ borderRadius: 'var(--radius-window)' }}
                transition={motionTokens.spring.morph}
                onFocus={onFocus}
                onBlur={onBlur}
                onKeyDown={onKeyDown}
                onPointerEnter={onPointerEnter}
                onPointerLeave={onPointerLeave}
              >
                {expanded ? (
                  <motion.ul
                    key="list"
                    ref={listRef}
                    layout="position"
                    className="m-0 flex w-80 max-w-[calc(100vw-2rem)] list-none flex-col gap-3.5 px-4 py-3.5 outline-none"
                    aria-label="Background tasks"
                    tabIndex={-1}
                    data-focus-target=""
                    initial={enter(0)}
                    animate={shown}
                    transition={{ ...SWAP, delay: 0.05 }}
                  >
                    {tasks.map((task) => (
                      <li key={task.id}>
                        <TaskRow task={task} interactive />
                      </li>
                    ))}
                  </motion.ul>
                ) : (
                  <button
                    ref={pillRef}
                    type="button"
                    className="flex h-10 max-w-[calc(100vw-2rem)] cursor-pointer items-center px-4 text-left [--focus-outline-width:0px]"
                    aria-expanded={false}
                    aria-label={`${describe(current)}. ${tasks.length} ${tasks.length === 1 ? 'task' : 'tasks'}, show all`}
                    data-focus-target=""
                    onClick={() => setOpen(true)}
                  >
                    <AnimatePresence initial={false} mode="popLayout">
                      <motion.span
                        key={`${current.id}-${current.status}`}
                        layout="position"
                        className="block min-w-48"
                        initial={enter(6)}
                        animate={shown}
                        exit={enter(-6)}
                        transition={SWAP}
                      >
                        <TaskRow task={current} interactive={false} />
                      </motion.span>
                    </AnimatePresence>
                  </button>
                )}
              </motion.div>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>
    </MotionConfig>
  )
}

export default StatusIsland
