'use client'

import { Check, Pause, Play, RotateCcw } from 'lucide-react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'

import { motionTokens } from '@/lib/motion-tokens'
import { cn } from '@/lib/utils'
import { Button } from '@/registry/components/button/button'
import { Tooltip } from '@/registry/components/tooltip/tooltip'

export type AgentLaneTool = 'think' | 'search' | 'read' | 'write'

/** One step an agent took, placed on the run's clock. */
export interface AgentLaneStep {
  tool: AgentLaneTool
  label: string
  /** Seconds from the start of the run. */
  start: number
  end: number
  /** What came back, shown once the step is done. */
  result?: string
}

/** One agent's row. */
export interface AgentLane {
  id: string
  name: string
  steps: AgentLaneStep[]
  /** One line a sub-agent hands back to the lead, shown once its lane finishes. */
  summary?: string
}

/** Text on the card. Leave out any key to keep its English default. */
export interface AgentLanesLabels {
  ready: string
  /** Before the run time once the run ends: "Done in 13.6s". */
  doneIn: string
  /** After the count of sub-agents still running: "2 agents working". */
  agentWorking: string
  agentsWorking: string
  /** While only the lead runs. */
  lead: string
  play: string
  pause: string
  replay: string
  /** Accessible name of the scrubber. */
  runTime: string
  notStarted: string
  waiting: string
  tools: Record<AgentLaneTool, string>
}

const DEFAULT_LABELS: AgentLanesLabels = {
  ready: 'Ready',
  doneIn: 'Done in',
  agentWorking: 'agent working',
  agentsWorking: 'agents working',
  lead: 'Lead agent',
  play: 'Play',
  pause: 'Pause',
  replay: 'Replay run',
  runTime: 'Run time',
  notStarted: 'Not started yet',
  waiting: 'Waiting for results…',
  tools: { think: 'Thinking', search: 'Search', read: 'Read', write: 'Write' },
}

export interface AgentLanesProps {
  /** The question the run answers, shown as the card's heading. */
  task?: string
  /** The first lane is the lead; the others are sub-agents it hands work to. */
  lanes?: AgentLane[]
  /** The lead's final answer, written out during its last step. */
  answer?: string
  labels?: Partial<AgentLanesLabels>
  className?: string
}

const DEMO_LANES: AgentLane[] = [
  {
    id: 'lead',
    name: 'Lead',
    steps: [
      {
        tool: 'think',
        label: 'Split the question',
        start: 0,
        end: 1.4,
        result: 'Three parts: speed, cost and what the Search spec needs.',
      },
      { tool: 'write', label: 'Write the decision', start: 10.4, end: 13.6 },
    ],
  },
  {
    id: 'benchmarks',
    name: 'Benchmarks',
    summary: 'A cell wakes in 308 ms at p50',
    steps: [
      {
        tool: 'search',
        label: 'CapyDB published benchmarks',
        start: 1.6,
        end: 3.3,
        result: '6 benchmark tables',
      },
      {
        tool: 'read',
        label: 'Benchmarks reference',
        start: 3.3,
        end: 5.5,
        result: 'Wake p50 308 ms, pooled p95 24.2 ms at 32 clients',
      },
      { tool: 'think', label: 'Compare with the index load', start: 5.5, end: 6.8 },
    ],
  },
  {
    id: 'pricing',
    name: 'Pricing',
    summary: 'Ship covers it at $15.99/mo',
    steps: [
      { tool: 'search', label: 'CapyDB plans', start: 1.7, end: 2.9, result: '3 plans' },
      {
        tool: 'read',
        label: 'Plan limits',
        start: 2.9,
        end: 4.5,
        result: 'Ship: 10 GiB, 30 connections, 5 previews',
      },
      {
        tool: 'read',
        label: 'notdocs project usage',
        start: 4.5,
        end: 6.2,
        result: '3.1 GiB of 10 GiB, 12 of 30 connections',
      },
      { tool: 'think', label: 'Check the headroom', start: 6.2, end: 9.6 },
    ],
  },
  {
    id: 'spec',
    name: 'Spec',
    summary: 'The Search spec is still a draft',
    steps: [
      { tool: 'search', label: 'Search spec', start: 1.8, end: 2.8, result: '1 document' },
      {
        tool: 'read',
        label: 'docs/specs/search.md',
        start: 2.8,
        end: 4.6,
        result: 'Draft, owned by stelios',
      },
      { tool: 'think', label: 'List what the index needs', start: 4.6, end: 5.4 },
    ],
  },
]

const DEMO_ANSWER =
  'Use CapyDB. The Ship plan at $15.99/mo covers the 3.1 GiB index with room up to 10 GiB, and a cell wakes in 308 ms at p50. The Search spec is still a draft, so I recorded this as a proposed decision: Use CapyDB for the hosted index.'

/** Chart series, in order, so the four tools read as one categorical set in both themes. */
const TOOL_FILL: Record<AgentLaneTool, string> = {
  search: 'bg-series-1',
  read: 'bg-series-2',
  think: 'bg-series-3',
  write: 'bg-series-4',
}
const TOOL_ORDER: AgentLaneTool[] = ['search', 'read', 'think', 'write']
/* Lane height and the scrubber's tick spacing: layout px and seconds. */
const LANE_H = 36
const TICK = 2
/** The pause after the card first scrolls into view before the run starts, so it reads as a start. */
const START_DELAY_MS = 500

const clamp01 = (n: number) => Math.min(1, Math.max(0, n))
const formatTime = (s: number) => `${s.toFixed(1)}s`
const laneEnd = (lane: AgentLane) => lane.steps.at(-1)?.end ?? 0
const laneStart = (lane: AgentLane) => lane.steps[0]?.start ?? 0

function LaneLabel({
  lane,
  lead,
  active,
  started,
  finished,
  reduced,
  onSelect,
}: {
  lane: AgentLane
  lead: boolean
  active: boolean
  started: boolean
  finished: boolean
  reduced: boolean
  onSelect: () => void
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onSelect}
      className={cn(
        '-ml-1.5 flex h-7 max-w-full items-center gap-1.5 rounded-button border-0 bg-transparent px-2 text-left text-xs leading-none transition-[color,background-color,opacity] duration-fast ease-standard',
        active ? 'bg-hover font-medium text-ink' : 'text-ink-2 hover:text-ink',
        !started && 'opacity-52',
      )}
    >
      <span className="relative flex size-3.5 flex-none items-center justify-center">
        <AnimatePresence initial={false} mode="popLayout">
          {finished ? (
            <motion.span
              key="done"
              className="flex size-3.5 items-center justify-center rounded-full bg-green text-on-status"
              initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.5 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={reduced ? { duration: 0 } : motionTokens.spring.snappy}
            >
              <Check size={10} strokeWidth={3} aria-hidden="true" />
            </motion.span>
          ) : (
            <motion.span
              key="dot"
              className={cn('size-2 rounded-full', lead ? 'bg-ink' : 'border-[1.5px] border-ink-3')}
              exit={{ opacity: 0 }}
            />
          )}
        </AnimatePresence>
      </span>
      <span className="truncate">{lane.name}</span>
    </button>
  )
}

function StepBar({
  step,
  now,
  total,
  t,
  onSelect,
}: {
  step: AgentLaneStep
  now: number
  total: number
  t: AgentLanesLabels
  onSelect: () => void
}) {
  const progress = clamp01((now - step.start) / (step.end - step.start))
  if (progress <= 0) return null
  const finished = now >= step.end
  return (
    <Tooltip
      content={
        <span className="grid w-48 gap-0.5 text-xs">
          <span className="flex items-center justify-between gap-2 text-tooltip-muted">
            <span>{t.tools[step.tool]}</span>
            <span className="font-code tabular-nums">
              {formatTime(Math.min(now, step.end) - step.start)}
            </span>
          </span>
          <span className="font-medium">{step.label}</span>
          {step.result ? (
            <span className="text-tooltip-muted">{finished ? step.result : t.waiting}</span>
          ) : null}
        </span>
      }
    >
      <button
        type="button"
        aria-label={`${t.tools[step.tool]}: ${step.label}`}
        onClick={onSelect}
        className="absolute top-1/2 h-4 -translate-y-1/2 rounded-chip border-0 bg-transparent px-px outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        style={{
          left: `${(step.start / total) * 100}%`,
          width: `${((step.end - step.start) / total) * 100}%`,
        }}
      >
        <span
          className={cn('block h-full rounded-mark', TOOL_FILL[step.tool])}
          // A clip, not a width, keeps the fill off layout and its corners round.
          style={{ clipPath: `inset(0 ${(1 - progress) * 100}% 0 0 round 2px)` }}
        />
      </button>
    </Tooltip>
  )
}

/** Lines from the lead out to each sub-agent, and back when they report. */
function Connectors({
  lead,
  subs,
  now,
  total,
}: {
  lead: AgentLane
  subs: AgentLane[]
  now: number
  total: number
}) {
  const ref = useRef<SVGSVGElement>(null)
  const [width, setWidth] = useState(0)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    // clientWidth on an <svg> reads 0 in some engines; the observed box does not.
    const observer = new ResizeObserver(([entry]) => setWidth(entry?.contentRect.width ?? 0))
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  const fork = lead.steps[0]?.end ?? 0
  const join = lead.steps.at(-1)?.start ?? total
  const xAt = (time: number) => (time / total) * width
  const yAt = (lane: number) => lane * LANE_H + LANE_H / 2
  const reach = (from: number, to: number) => clamp01((now - from) / (to - from))
  const top = yAt(0)
  const fx = xAt(fork)
  const jx = xAt(join)

  return (
    <svg
      ref={ref}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
    >
      {width > 0 ? (
        <>
          {/* The lead waits on its sub-agents between handing off and writing. */}
          <line
            className="stroke-line-strong"
            strokeDasharray="2 3"
            x1={fx}
            x2={xAt(Math.min(Math.max(now, fork), join))}
            y1={top}
            y2={top}
          />
          {subs.map((lane, i) => {
            const y = yAt(i + 1)
            const sx = xAt(laneStart(lane) || fork)
            const ex = xAt(laneEnd(lane))
            return (
              <g key={lane.id} className="fill-none stroke-ink-3">
                <path
                  d={`M ${fx} ${top} C ${fx + 6} ${top} ${fx + 2} ${y} ${sx} ${y}`}
                  pathLength={1}
                  strokeDasharray="1 1"
                  strokeDashoffset={1 - reach(fork, fork + 0.2)}
                />
                <path
                  d={`M ${ex} ${y} C ${jx - 18} ${y} ${jx - 12} ${top} ${jx} ${top}`}
                  pathLength={1}
                  strokeDasharray="1 1"
                  strokeDashoffset={1 - reach(join - 0.35, join)}
                />
              </g>
            )
          })}
        </>
      ) : null}
    </svg>
  )
}

function Scrubber({
  now,
  total,
  t,
  onScrub,
}: {
  now: number
  total: number
  t: AgentLanesLabels
  onScrub: (time: number) => void
}) {
  const ticks = Array.from({ length: Math.floor(total / TICK) + 1 }, (_, i) => i * TICK)
  return (
    <div className="relative min-w-0 flex-1 pt-1 pb-3">
      <div className="relative h-4 font-code text-micro text-ink-3 tabular-nums">
        {ticks.map((tick) => (
          <span
            key={tick}
            className="absolute -translate-x-1/2 first:translate-x-0"
            style={{ left: `${(tick / total) * 100}%` }}
          >
            {tick}s
          </span>
        ))}
      </div>
      <input
        type="range"
        aria-label={t.runTime}
        aria-valuetext={formatTime(now)}
        min={0}
        max={total}
        step={0.1}
        value={now}
        onChange={(event) => onScrub(Number(event.target.value))}
        className="peer absolute inset-x-0 -top-1 h-6 w-full cursor-ew-resize opacity-0"
      />
      {/* The range input is invisible, so its focus ring lives on the knob. */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -top-[3px] size-[7px] -translate-x-1/2 rounded-full bg-ink peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent"
        style={{ left: `${(now / total) * 100}%` }}
      />
    </div>
  )
}

function Transcript({
  lane,
  lead,
  now,
  answer,
  reduced,
  t,
}: {
  lane: AgentLane
  lead: boolean
  now: number
  answer: string
  reduced: boolean
  t: AgentLanesLabels
}) {
  const steps = lane.steps.filter((s) => now >= s.start)
  const writing = lead ? lane.steps.at(-1) : undefined
  const written =
    writing && now >= writing.start
      ? answer.slice(
          0,
          Math.round(
            answer.length * clamp01((now - writing.start) / (writing.end - writing.start)),
          ),
        )
      : ''

  return (
    <div className="min-h-[148px] border-t border-line px-4 py-3">
      <div className="mb-2 flex items-center justify-between gap-3">
        <p className="m-0 min-w-0 text-caption text-ink-2">
          {lane.name}
          {lane.summary && now >= laneEnd(lane) ? (
            <span className="text-ink"> · {lane.summary}</span>
          ) : null}
        </p>
        <ul className="m-0 hidden flex-none list-none items-center gap-3 p-0 text-micro text-ink-2 sm:flex">
          {TOOL_ORDER.map((tool) => (
            <li key={tool} className="flex items-center gap-1">
              <span className={cn('h-2 w-3 rounded-mark', TOOL_FILL[tool])} />
              {t.tools[tool]}
            </li>
          ))}
        </ul>
      </div>
      {written ? (
        <p className="m-0 text-label leading-body text-ink">
          {written}
          {now < (writing?.end ?? 0) ? (
            <span
              aria-hidden="true"
              className="ml-0.5 inline-block h-3 w-1.5 translate-y-0.5 rounded-mark bg-ink"
            />
          ) : null}
        </p>
      ) : (
        <ol className="m-0 grid list-none gap-1.5 p-0">
          {steps.length === 0 ? <li className="text-xs text-ink-3">{t.notStarted}</li> : null}
          {steps.map((step) => {
            const finished = now >= step.end
            return (
              <li key={`${step.label}-${step.start}`} className="flex items-baseline gap-2 text-xs">
                <motion.span
                  aria-hidden="true"
                  className={cn(
                    'size-1.5 flex-none -translate-y-px rounded-full',
                    finished ? 'bg-line-strong' : 'bg-accent',
                  )}
                  animate={finished || reduced ? { opacity: 1 } : { opacity: [0.35, 1, 0.35] }}
                  // A breathing dot on the step in flight: one slow loop, not a token transition.
                  transition={
                    finished || reduced
                      ? { duration: 0 }
                      : { duration: 1.2, repeat: Infinity, ease: 'easeInOut' }
                  }
                />
                <span className="w-14 flex-none text-ink-3">{t.tools[step.tool]}</span>
                <span className="min-w-0 text-ink-2">
                  {step.label}
                  {finished && step.result ? (
                    <span className="text-ink-3"> → {step.result}</span>
                  ) : null}
                </span>
              </li>
            )
          })}
        </ol>
      )}
    </div>
  )
}

/**
 * A lead agent and the sub-agents it hands work to, as lanes on one clock. Each step is a bar that
 * fills as it runs, coloured by tool; dotted lines show the hand-off out and the reports back. The
 * run plays once the card scrolls into view and can be paused, replayed or scrubbed; pressing a
 * lane shows its steps and results below, and the lead's lane writes out the answer.
 */
export function AgentLanes({
  task = 'Should notdocs use CapyDB for the hosted index?',
  lanes = DEMO_LANES,
  answer = DEMO_ANSWER,
  labels,
  className,
}: AgentLanesProps) {
  const t = { ...DEFAULT_LABELS, ...labels }
  const reduced = useReducedMotion() ?? false
  const total = Math.max(0.1, ...lanes.flatMap((l) => l.steps.map((s) => s.end)))
  const [now, setNow] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [selected, setSelected] = useState(lanes[0]?.id ?? '')
  const nowRef = useRef(0)
  const rootRef = useRef<HTMLDivElement>(null)
  // The run plays only while the card is on screen: it starts the first time it scrolls into view
  // and holds its place while scrolled away.
  const [visible, setVisible] = useState(false)
  const [seen, setSeen] = useState(false)

  useEffect(() => {
    nowRef.current = now
  }, [now])

  useEffect(() => {
    const el = rootRef.current
    if (!el) return
    const observer = new IntersectionObserver(([entry]) => {
      const inView = entry?.isIntersecting ?? false
      setVisible(inView)
      if (inView) setSeen(true)
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  // Start once first seen; reduced motion shows the finished run instead.
  useEffect(() => {
    if (!seen) return
    const id = setTimeout(
      () => (reduced ? setNow(total) : setPlaying(true)),
      reduced ? 0 : START_DELAY_MS,
    )
    return () => clearTimeout(id)
  }, [reduced, total, seen])

  useEffect(() => {
    if (!(playing && visible)) return
    let frame = 0
    let last = performance.now()
    const tick = (time: number) => {
      const next = Math.min(total, nowRef.current + (time - last) / 1000)
      last = time
      nowRef.current = next
      setNow(next)
      if (next >= total) {
        setPlaying(false)
        return
      }
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [playing, visible, total])

  const lead = lanes[0]
  if (!lead) return null
  const subs = lanes.slice(1)
  const done = now >= total
  const running = subs.filter((l) => now >= laneStart(l) && now < laneEnd(l)).length
  const status = done
    ? `${t.doneIn} ${formatTime(total)}`
    : running > 0
      ? `${running} ${running === 1 ? t.agentWorking : t.agentsWorking} · ${formatTime(now)}`
      : now === 0
        ? t.ready
        : `${t.lead} · ${formatTime(now)}`

  const toggle = () => {
    if (done) {
      setNow(0)
      nowRef.current = 0
      setPlaying(true)
    } else setPlaying((p) => !p)
  }

  return (
    <div
      ref={rootRef}
      className={cn('w-full max-w-2xl min-w-0 rounded-card bg-surface shadow-card', className)}
    >
      <header className="flex items-start justify-between gap-4 border-b border-line px-4 py-3">
        <div className="min-w-0">
          <p className="m-0 text-caption text-ink-2 tabular-nums">{status}</p>
          <h3 className="m-0 mt-0.5 text-label leading-body font-medium text-ink">{task}</h3>
        </div>
        <Button
          variant="secondary"
          size="sm"
          aria-label={done ? t.replay : playing ? t.pause : t.play}
          onClick={toggle}
        >
          {done ? (
            <RotateCcw size={14} strokeWidth={1.75} aria-hidden="true" />
          ) : playing ? (
            <Pause size={14} strokeWidth={1.75} aria-hidden="true" />
          ) : (
            <Play size={14} strokeWidth={1.75} aria-hidden="true" />
          )}
        </Button>
      </header>

      <div className="px-4 pt-4">
        <div className="flex">
          <ul className="m-0 w-[84px] flex-none list-none p-0 sm:w-28">
            {lanes.map((lane, i) => (
              <li key={lane.id} style={{ height: LANE_H }}>
                <LaneLabel
                  lane={lane}
                  lead={i === 0}
                  active={selected === lane.id}
                  started={now >= laneStart(lane)}
                  finished={i > 0 && now >= laneEnd(lane)}
                  reduced={reduced}
                  onSelect={() => setSelected(lane.id)}
                />
              </li>
            ))}
          </ul>

          <div className="relative min-w-0 flex-1">
            <Connectors lead={lead} subs={subs} now={now} total={total} />
            {lanes.map((lane) => (
              <div
                key={lane.id}
                className="relative border-b border-dashed border-line-soft last:border-b-0"
                style={{ height: LANE_H }}
              >
                {lane.steps.map((step) => (
                  <StepBar
                    key={`${step.label}-${step.start}`}
                    step={step}
                    now={now}
                    total={total}
                    t={t}
                    onSelect={() => setSelected(lane.id)}
                  />
                ))}
              </div>
            ))}
            {/* Moved with translate, not left, so the playhead skips layout on every frame. The
                full-width layer makes its % the track's, and the clip keeps it from widening the page. */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 -right-px left-0 overflow-hidden"
            >
              <div className="h-full" style={{ translate: `${(now / total) * 100}% 0` }}>
                <div className="h-full w-px bg-ink" />
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center">
          <span className="w-[84px] flex-none sm:w-28" />
          <Scrubber
            now={now}
            total={total}
            t={t}
            onScrub={(time) => {
              setPlaying(false)
              nowRef.current = time
              setNow(time)
            }}
          />
        </div>
      </div>

      <Transcript
        lane={lanes.find((l) => l.id === selected) ?? lead}
        lead={selected === lead.id}
        now={now}
        answer={answer}
        reduced={reduced}
        t={t}
      />
    </div>
  )
}

export default AgentLanes
