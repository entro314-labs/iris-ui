'use client'

import {
  Check,
  FolderOpen,
  Inbox,
  Minus,
  ScanFace,
  ShieldCheck,
  Split,
  Webhook,
} from 'lucide-react'
import { AnimatePresence, MotionConfig, motion } from 'motion/react'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'

import { motionTokens } from '@/lib/motion-tokens'
import { cn } from '@/lib/utils'
import { Button } from '@/registry/components/button/button'

import { ActionLink, heroDescription, heroScreen, heroShell, heroTitle } from './hero-content'
import type { HeroAction } from './hero-content'
import { ease, heroGroup, heroRise, useHeroReducedMotion } from './hero-motion'

type NodeId = 'trigger' | 'checks' | 'policy' | 'queue' | 'case' | 'webhook'
type Status = 'idle' | 'running' | 'done' | 'skipped'

/**
 * Sample OpsisID sessions. Each one runs the same flow; the policy table decides whether a person
 * reviews it.
 */
const EVENTS = [
  {
    purpose: 'rental_lister',
    country: 'GR',
    checks: '3 passed, 1 running',
    decision: 'Review: property link',
    routed: true,
    caseId: 'Case 482',
    total: 412,
    ms: { checks: 118, policy: 2, queue: 164, case: 231, webhook: 58 },
  },
  {
    purpose: 'rental_seeker',
    country: 'PL',
    checks: 'Email and phone passed',
    decision: 'Approved at level 0',
    routed: false,
    caseId: '',
    total: 171,
    ms: { checks: 96, policy: 1, queue: 0, case: 0, webhook: 61 },
  },
  {
    purpose: 'aml_cdd',
    country: 'GR',
    checks: 'Sanctions check passed',
    decision: 'Review: decision case',
    routed: true,
    caseId: 'Case 483',
    total: 436,
    ms: { checks: 131, policy: 2, queue: 149, case: 244, webhook: 66 },
  },
] as const
type RelayEvent = (typeof EVENTS)[number]

/**
 * One run in phases. Odd phases run a step, even phases carry the data along the edges out of it;
 * the last phase holds the finished run on screen before the next event arrives. Durations in
 * milliseconds.
 */
const PHASES = [900, 420, 380, 640, 380, 360, 440, 760, 2800]
const DONE = PHASES.length - 1
const STEPS: Record<NodeId, [start: number, end: number]> = {
  trigger: [1, 2],
  checks: [3, 4],
  policy: [5, 6],
  queue: [7, 8],
  case: [7, 8],
  webhook: [7, 8],
}
const ACTIONS = ['queue', 'case', 'webhook'] as const

function statusOf(id: NodeId, phase: number, event: RelayEvent): Status {
  const [start, end] = STEPS[id]
  if ((id === 'queue' || id === 'case') && !event.routed && phase >= 6) return 'skipped'
  return phase < start ? 'idle' : phase < end ? 'running' : 'done'
}

/**
 * The graph is drawn at a fixed size and scaled to its column, like a screenshot, so it never
 * reflows mid run.
 */
interface Box {
  x: number
  y: number
  w: number
  h: number
}
const LAYOUTS = {
  wide: {
    width: 640,
    height: 524,
    summary: 480,
    nodes: {
      trigger: { x: 170, y: 0, w: 300, h: 60 },
      checks: { x: 170, y: 112, w: 300, h: 60 },
      policy: { x: 170, y: 224, w: 300, h: 60 },
      queue: { x: 0, y: 356, w: 200, h: 84 },
      case: { x: 220, y: 356, w: 200, h: 84 },
      webhook: { x: 440, y: 356, w: 200, h: 84 },
    } as Record<NodeId, Box>,
  },
  narrow: {
    width: 344,
    height: 316,
    summary: 0,
    nodes: {
      trigger: { x: 0, y: 0, w: 344, h: 52 },
      checks: { x: 0, y: 78, w: 344, h: 52 },
      policy: { x: 0, y: 156, w: 344, h: 52 },
      queue: { x: 0, y: 244, w: 108, h: 72 },
      case: { x: 118, y: 244, w: 108, h: 72 },
      webhook: { x: 236, y: 244, w: 108, h: 72 },
    } as Record<NodeId, Box>,
  },
}
type Layout = (typeof LAYOUTS)[keyof typeof LAYOUTS]

const EDGES: Array<{ from: NodeId; to: NodeId; phase: number }> = [
  { from: 'trigger', to: 'checks', phase: 2 },
  { from: 'checks', to: 'policy', phase: 4 },
  { from: 'policy', to: 'queue', phase: 6 },
  { from: 'policy', to: 'case', phase: 6 },
  { from: 'policy', to: 'webhook', phase: 6 },
]

function edgePath(layout: Layout, from: NodeId, to: NodeId) {
  const a = layout.nodes[from],
    b = layout.nodes[to]
  const x1 = a.x + a.w / 2,
    y1 = a.y + a.h,
    x2 = b.x + b.w / 2,
    y2 = b.y
  const mid = (y2 - y1) / 2
  return `M ${x1} ${y1} C ${x1} ${y1 + mid} ${x2} ${y2 - mid} ${x2} ${y2}`
}

const RESULTS: Record<(typeof ACTIONS)[number], (event: RelayEvent) => string> = {
  queue: (event) => `Queued in ${event.ms.queue} ms`,
  case: (event) => `${event.caseId} in ${event.ms.case} ms`,
  webhook: (event) => `Delivered in ${event.ms.webhook} ms`,
}

const glyph = 'text-ink-2'
const STATUS_LABEL: Record<Status, string> = {
  idle: 'Waiting',
  running: 'Running',
  done: 'Done',
  skipped: 'Skipped',
}
const mono = 'font-code'
const spinner =
  'block size-[13px] flex-none animate-[spin_.7s_linear_infinite] rounded-full border-[1.5px] border-[color-mix(in_oklab,var(--accent)_22%,transparent)] border-t-accent motion-reduce:animate-none'

export interface HeroRelayProps {
  primaryAction?: HeroAction
  secondaryAction?: HeroAction
  animateIn?: boolean
  className?: string
}

const DEFAULT_SECONDARY_ACTION: NonNullable<HeroRelayProps['secondaryAction']> = {
  label: 'Read the docs',
  doneLabel: 'Opening docs',
}
const DEFAULT_PRIMARY_ACTION: NonNullable<HeroRelayProps['primaryAction']> = {
  label: 'Ask for a quote',
  doneLabel: 'Request sent',
}

/**
 * Split hero, one full screen: the copy beside a live flow graph on a dotted canvas. Sample OpsisID
 * sessions arrive on their own and run the flow node by node; the data draws along each edge, the
 * policy table decides which actions run, and every step reports its time. "Send test session" runs
 * the next sample at once. The run pauses off screen, and under reduced motion each event shows its
 * finished run without playing.
 */
export function HeroRelay({
  primaryAction = DEFAULT_PRIMARY_ACTION,
  secondaryAction = DEFAULT_SECONDARY_ACTION,
  animateIn = true,
  className,
}: HeroRelayProps) {
  const item = heroRise
  const reduced = useHeroReducedMotion()
  const root = useRef<HTMLElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const [mode, setMode] = useState<keyof typeof LAYOUTS>('wide')
  const [scale, setScale] = useState(1)
  const [run, setRun] = useState({ index: 0, count: 2418, phase: 0 })
  const [visible, setVisible] = useState(false)

  useLayoutEffect(() => {
    const node = stage.current
    if (!node) return
    const measure = () => {
      const width = node.clientWidth
      const next = width < 520 ? 'narrow' : 'wide'
      setMode(next)
      setScale(Math.min(1, width / LAYOUTS[next].width))
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  // The run only plays while the hero is on screen and the tab is visible.
  useEffect(() => {
    const node = root.current
    if (!node) return
    let onScreen = false
    const sync = () => setVisible(onScreen && document.visibilityState === 'visible')
    const io = new IntersectionObserver(([entry]) => {
      if (!entry) return
      onScreen = entry.isIntersecting
      sync()
    })
    io.observe(node)
    document.addEventListener('visibilitychange', sync)
    return () => {
      io.disconnect()
      document.removeEventListener('visibilitychange', sync)
    }
  }, [])

  useEffect(() => {
    if (reduced || !visible) return
    const timer = window.setTimeout(
      () =>
        setRun((current) =>
          current.phase < DONE
            ? { ...current, phase: current.phase + 1 }
            : { index: (current.index + 1) % EVENTS.length, count: current.count + 1, phase: 0 },
        ),
      PHASES[run.phase],
    )
    return () => window.clearTimeout(timer)
  }, [run.phase, run.index, reduced, visible])

  const sendTest = () =>
    setRun((current) => ({
      index: (current.index + 1) % EVENTS.length,
      count: current.count + 1,
      phase: 1,
    }))

  const layout = LAYOUTS[mode]
  const event = EVENTS[run.index]!
  // Reduced motion: every event is shown as its finished run; the button moves to the next one at once.
  const phase = reduced ? DONE : run.phase
  const status = (id: NodeId) => statusOf(id, phase, event)
  const narrow = mode === 'narrow'

  // Reduced motion: Motion skips every transform (rise, tilt entrance); opacity still fades briefly.
  // The whole hero is a workflow canvas: a dot grid fills the screen, strongest behind the graph, and the copy sits on its quiet side.
  return (
    <MotionConfig reducedMotion="user">
      <section
        ref={root}
        className={cn(
          heroShell,
          heroScreen,
          'isolate grid items-center bg-[color-mix(in_oklab,var(--accent)_2%,var(--page))]',
          '[--dot:color-mix(in_oklab,var(--ink)_13%,transparent)] [--node-shadow:0_1px_1px_rgb(20_24_40/.04),0_8px_24px_-12px_rgb(20_24_40/.14)] [--wire:color-mix(in_oklab,var(--ink)_17%,transparent)]',
          'dark:[--dot:color-mix(in_oklab,var(--ink)_17%,transparent)] dark:[--node-shadow:inset_0_1px_0_color-mix(in_oklab,var(--ink)_7%,transparent),0_12px_32px_-14px_rgb(0_0_0/.7)] dark:[--wire:color-mix(in_oklab,var(--ink)_20%,transparent)]',
          "before:pointer-events-none before:absolute before:inset-0 before:-z-1 before:bg-[radial-gradient(circle_at_1px_1px,var(--dot)_1px,transparent_1.5px)] before:[mask-image:radial-gradient(70%_80%_at_72%_52%,#000_30%,transparent_85%)] before:bg-[length:22px_22px] before:content-[''] @max-[900px]/hero:before:[mask-image:radial-gradient(90%_60%_at_50%_78%,#000_30%,transparent_85%)]",
          className,
        )}
      >
        <div className="mx-auto box-border grid w-full max-w-[1320px] grid-cols-[minmax(0,.92fr)_minmax(0,1fr)] items-center gap-16 px-10 pt-[clamp(88px,12svh,120px)] pb-12 @max-[900px]/hero:grid-cols-[minmax(0,1fr)] @max-[900px]/hero:gap-10 @max-[560px]/hero:gap-8 @max-[560px]/hero:px-4 @max-[560px]/hero:pt-20 @max-[560px]/hero:pb-6">
          <motion.div
            className="grid justify-items-start gap-5 text-left @max-[560px]/hero:gap-4"
            variants={heroGroup}
            initial={animateIn ? 'hidden' : false}
            animate="shown"
          >
            <motion.h1
              variants={item}
              className={cn(
                'text-[length:clamp(2.5rem,1.2rem+4.6cqi,4.5rem)]',
                heroTitle,
                'max-w-[12ch]',
              )}
            >
              Identity checks, decided by your policy
            </motion.h1>
            <motion.p variants={item} className={cn(heroDescription, 'max-w-[500px]')}>
              OpsisID verifies people by eID or by ID document and selfie, then your policy table
              decides. Cases that need a person go to your review queue, and every decision returns
              by signed webhook.
            </motion.p>
            <motion.div
              variants={item}
              className="mt-3 flex flex-wrap gap-3 @max-[560px]/hero:mt-1 @max-[560px]/hero:w-full @max-[560px]/hero:*:flex-auto"
            >
              <ActionLink action={primaryAction} kind="primary" />
              <ActionLink action={secondaryAction} kind="secondary" />
            </motion.div>
            <motion.p variants={item} className="m-0 text-(length:--text-sm) text-ink-3">
              EU only. A model never decides a case.
            </motion.p>
          </motion.div>

          <motion.div
            className="grid min-w-0 justify-items-center gap-4 @max-[560px]/hero:gap-3"
            initial={animateIn ? { opacity: 0, y: 24 } : false}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, ease: ease.enter, delay: 0.28 }}
          >
            <div className="flex w-[min(100%,640px)] items-center justify-between gap-3">
              <span
                className={cn(
                  'inline-flex min-w-0 items-center gap-2 text-[13px] text-ink-2',
                  mono,
                )}
              >
                <i
                  className="size-[7px] flex-none rounded-full bg-ink-3 transition-[background-color] duration-standard ease-standard data-on:bg-green motion-reduce:transition-none"
                  data-on={visible || reduced || undefined}
                  aria-hidden="true"
                />
                policy 2026-10-14.1
              </span>
              <Button variant="secondary" size="sm" onClick={sendTest}>
                Send test session
              </Button>
            </div>
            <div
              ref={stage}
              className="relative w-[min(100%,640px)]"
              style={{ height: layout.height * scale }}
            >
              <figure
                className="absolute top-0 left-1/2 m-0 origin-top -translate-x-1/2"
                aria-label={`OpsisID flow, sample session for ${event.purpose}`}
                style={{ width: layout.width, height: layout.height, transform: `scale(${scale})` }}
              >
                <svg
                  className="absolute inset-0 overflow-visible"
                  width={layout.width}
                  height={layout.height}
                  viewBox={`0 0 ${layout.width} ${layout.height}`}
                  aria-hidden="true"
                >
                  {EDGES.map((edge) => {
                    const d = edgePath(layout, edge.from, edge.to)
                    const skipped = status(edge.to) === 'skipped'
                    const lit = phase >= edge.phase && !skipped
                    return (
                      <g key={`${edge.from}-${edge.to}`}>
                        <path
                          d={d}
                          className={cn(
                            'fill-none stroke-(--wire) stroke-[1.25]',
                            skipped && 'opacity-70 [stroke-dasharray:3_4]',
                          )}
                          data-skipped={skipped || undefined}
                        />
                        <motion.path
                          d={d}
                          className="fill-none stroke-accent stroke-[1.75] [stroke-linecap:round]"
                          initial={false}
                          animate={{ pathLength: lit ? 1 : 0, opacity: lit ? 1 : 0 }}
                          transition={
                            lit && !reduced
                              ? {
                                  pathLength: {
                                    duration: PHASES[edge.phase]! / 1000,
                                    ease: ease.inOut,
                                  },
                                  opacity: { duration: 0.08 },
                                }
                              : { duration: 0 }
                          }
                        />
                      </g>
                    )
                  })}
                </svg>

                <RelayNode
                  box={layout.nodes.trigger}
                  status={status('trigger')}
                  icon={
                    <ScanFace size={16} strokeWidth={1.75} className={glyph} aria-hidden="true" />
                  }
                  title="Session submitted"
                  sub={`${event.purpose}, ${event.country}`}
                />
                <RelayNode
                  box={layout.nodes.checks}
                  status={status('checks')}
                  icon={
                    <ShieldCheck
                      size={16}
                      strokeWidth={1.75}
                      className={glyph}
                      aria-hidden="true"
                    />
                  }
                  title="Run the checks"
                  sub={status('checks') === 'done' ? event.checks : 'Email, phone, name and ID'}
                  meta={`${event.ms.checks} ms`}
                />
                <RelayNode
                  box={layout.nodes.policy}
                  status={status('policy')}
                  icon={<Split size={17} strokeWidth={1.75} className={glyph} aria-hidden="true" />}
                  title="Policy table"
                  sub={status('policy') === 'done' ? event.decision : 'Decision'}
                  meta={`${event.ms.policy} ms`}
                />
                {ACTIONS.map((id) => {
                  const s = status(id)
                  const copy = {
                    queue: {
                      icon: (
                        <Inbox size={16} strokeWidth={1.75} className={glyph} aria-hidden="true" />
                      ),
                      title: narrow ? 'Queue' : 'Add to review queue',
                      waiting: 'Rentals GR',
                    },
                    case: {
                      icon: (
                        <FolderOpen
                          size={16}
                          strokeWidth={1.75}
                          className={glyph}
                          aria-hidden="true"
                        />
                      ),
                      title: narrow ? 'Case' : 'Open a case',
                      waiting: 'Reviewer',
                    },
                    webhook: {
                      icon: (
                        <Webhook
                          size={16}
                          strokeWidth={1.75}
                          className={glyph}
                          aria-hidden="true"
                        />
                      ),
                      title: narrow ? 'Webhook' : 'Send signed webhook',
                      waiting: 'Opsisid-Signature',
                    },
                  }[id]
                  const sub =
                    s === 'skipped'
                      ? 'Skipped'
                      : s === 'done'
                        ? narrow
                          ? `${event.ms[id]} ms`
                          : RESULTS[id](event)
                        : s === 'running'
                          ? 'Running'
                          : narrow
                            ? 'Waiting'
                            : copy.waiting
                  return (
                    <RelayNode
                      key={id}
                      box={layout.nodes[id]}
                      compact
                      status={s}
                      icon={copy.icon}
                      title={copy.title}
                      sub={sub}
                    />
                  )
                })}

                {!narrow && (
                  <div
                    className="absolute left-0 flex h-11 items-center justify-between gap-3 border-t border-line-soft px-0.5 text-[13px] text-ink-3"
                    style={{ top: layout.summary, width: layout.width }}
                  >
                    <span className="inline-flex items-center gap-3">
                      <code
                        className={cn(
                          'rounded-chip border border-line-soft bg-surface px-[7px] py-px text-(length:--text-xs) text-ink-2',
                          mono,
                        )}
                      >
                        {event.purpose}
                      </code>
                      <span>
                        Session{' '}
                        <span className="tabular-nums">{run.count.toLocaleString('en-US')}</span>
                      </span>
                    </span>
                    <AnimatePresence mode="popLayout" initial={false}>
                      <motion.span
                        key={
                          phase === DONE ? `done-${run.count}` : phase === 0 ? 'waiting' : 'running'
                        }
                        className={cn(
                          'inline-flex items-center gap-[7px]',
                          phase === DONE && 'text-ink [&_svg]:text-green',
                        )}
                        data-done={phase === DONE || undefined}
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -6 }}
                        transition={{ duration: motionTokens.duration.fast, ease: ease.standard }}
                      >
                        {phase === DONE ? (
                          <>
                            <Check size={14} strokeWidth={2} aria-hidden="true" />
                            <span>
                              Completed in <span className="tabular-nums">{event.total} ms</span>
                            </span>
                          </>
                        ) : phase === 0 ? (
                          'Waiting for the next event'
                        ) : (
                          <>
                            <i className={spinner} aria-hidden="true" />
                            Running
                          </>
                        )}
                      </motion.span>
                    </AnimatePresence>
                  </div>
                )}
              </figure>
            </div>
          </motion.div>
        </div>
      </section>
    </MotionConfig>
  )
}

function RelayNode({
  box,
  status,
  icon,
  title,
  sub,
  meta,
  compact = false,
}: {
  box: Box
  status: Status
  icon: ReactNode
  title: string
  sub: string
  meta?: string
  compact?: boolean
}) {
  // A node: what the step is, what it found, and its state. The running step takes the accent; compact nodes (the three
  // actions) put the icon and state on top and the name and its result under them.
  return (
    <div
      className={cn(
        'absolute flex items-center gap-3 rounded-[14px] border border-line bg-surface px-3.5 text-[13px] leading-[1.3] shadow-(--node-shadow) transition-[border-color,opacity,background-color] duration-standard ease-standard motion-reduce:transition-none',
        status === 'running' &&
          'border-[color-mix(in_oklab,var(--accent)_70%,var(--line))] bg-[color-mix(in_oklab,var(--accent)_4%,var(--surface))]',
        status === 'skipped' && 'opacity-50 shadow-none',
        compact &&
          'grid grid-cols-[1fr_auto] grid-rows-[auto_auto] content-center gap-x-1 gap-y-2 px-3.5 @max-[560px]/hero:gap-y-1.5 @max-[560px]/hero:px-2.5',
      )}
      data-status={status}
      data-compact={compact || undefined}
      style={{ left: box.x, top: box.y, width: box.w, height: box.h }}
    >
      <span className="grid size-5 flex-none place-items-center">{icon}</span>
      <span className={cn('grid min-w-0 flex-1', compact && 'col-span-full')}>
        <strong className="truncate font-medium">{title}</strong>
        <small className="truncate text-(length:--text-xs) text-ink-3">{sub}</small>
      </span>
      <span
        className={cn('grid flex-none justify-items-end', compact && 'col-start-2 row-start-1')}
      >
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span
            key={status}
            className="inline-flex items-center gap-1.5"
            initial={{ opacity: 0, scale: 0.6 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.6 }}
            transition={motionTokens.spring.snappy}
          >
            {status === 'running' ? (
              <i className={spinner} aria-hidden="true" />
            ) : status === 'done' ? (
              <>
                {meta && (
                  <span className="text-(length:--text-xs) text-ink-3 tabular-nums">{meta}</span>
                )}
                <Check size={14} strokeWidth={2} className="text-green" aria-hidden="true" />
              </>
            ) : status === 'skipped' ? (
              <Minus size={14} strokeWidth={2} className="text-ink-3" aria-hidden="true" />
            ) : (
              <i
                className="block size-2.5 rounded-full border-[1.5px] border-(--wire)"
                aria-hidden="true"
              />
            )}
            <span className="sr-only">{STATUS_LABEL[status]}</span>
          </motion.span>
        </AnimatePresence>
      </span>
    </div>
  )
}

export default HeroRelay
