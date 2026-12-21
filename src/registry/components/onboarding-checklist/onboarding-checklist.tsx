'use client'

import { ArrowRight, ChevronUp } from 'lucide-react'
import { AnimatePresence, motion, useIsPresent, useReducedMotion } from 'motion/react'
import type { Transition, Variants } from 'motion/react'
import { useEffect, useId, useReducer, useRef, useState, useSyncExternalStore } from 'react'
import type { KeyboardEvent, ReactNode } from 'react'

import { motionTokens } from '@/lib/motion-tokens'
import { cn } from '@/lib/utils'
import { Button } from '@/registry/components/button/button'

interface OnboardingStepBase {
  id: string
  title: string
  description?: string
  /**
   * Whether the person can tick the step by hand with its check. Defaults to true, or to false when
   * the checklist is controlled with `completed`, where completion comes from your data.
   */
  manual?: boolean
}

/** A step done in place: its button runs `onAction`, or there is no button at all. */
interface OnboardingActionStep extends OnboardingStepBase {
  /** Label of the button that does the step. */
  actionLabel?: string
  /**
   * Runs the step. Resolve to check it off; throw an Error to keep it open and show the error's
   * message. In a controlled checklist, resolving asks for the step through `onCompletedChange`.
   */
  onAction?: () => void | Promise<void>
  href?: never
}

/** A step done elsewhere in the app: its button is a link there. */
interface OnboardingLinkStep extends OnboardingStepBase {
  /** Label of the link, such as "Open billing". */
  actionLabel: string
  /** Where the step is done. Rendered with the app's link component (IrisProvider). */
  href: string
  onAction?: never
}

export type OnboardingStep = OnboardingActionStep | OnboardingLinkStep

/**
 * A getting started checklist for a new account or workspace. The ring and count follow every
 * check, finished steps strike through and fold into a completed row that opens again, and the next
 * step opens and takes focus. Use it for a short, one time setup of three to eight steps; use a
 * step form when the order is strict.
 */
export interface OnboardingChecklistProps {
  title: string
  /** Title once every step is done. */
  doneTitle?: string
  steps: OnboardingStep[]
  /**
   * The ids of the steps that are done, for completion that comes from your data. Steps are then
   * not ticked by hand unless they set `manual`; a tick or a finished action asks through
   * `onCompletedChange`, and the list changes when `completed` does.
   */
  completed?: string[]
  defaultCompleted?: string[]
  /** Called with the done ids after every change, or with the requested ids when controlled. */
  onCompletedChange?: (completed: string[]) => void
  defaultHidden?: boolean
  onHiddenChange?: (hidden: boolean) => void
  className?: string
}

interface State {
  done: string[]
  settled: string[]
  expanded: string | null
  pending: string[]
  errors: Record<string, string>
  groupOpen: boolean
  hidden: boolean
  message: string
}
type Action =
  | {
      type: 'check' | 'uncheck' | 'settle' | 'expand' | 'start'
      id: string
      steps: OnboardingStep[]
    }
  | { type: 'fail'; id: string; message: string }
  | { type: 'finish'; id: string }
  | { type: 'group' | 'hide' }

/** How long a checked step stays in place, struck through, before it folds into the completed row. */
const SETTLE_MS = 720
const enter = [...motionTokens.ease.enter] as [number, number, number, number]
const standard = [...motionTokens.ease.standard] as [number, number, number, number]
const subscribe = () => () => {}
/**
 * False on the server and during hydration, so reduced motion never changes the first client
 * render.
 */
const useHydrated = () =>
  useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  )

const ordered = (ids: string[], steps: OnboardingStep[]) =>
  steps.map((step) => step.id).filter((id) => ids.includes(id))
const without = (ids: string[], id: string) => ids.filter((item) => item !== id)
const omit = (errors: Record<string, string>, id: string) =>
  Object.fromEntries(Object.entries(errors).filter(([key]) => key !== id))
const titleOf = (steps: OnboardingStep[], id: string) =>
  steps.find((step) => step.id === id)?.title ?? 'Step'
const srOnly = 'absolute size-px overflow-hidden whitespace-nowrap [clip-path:inset(50%)]'
const stepRow =
  'grid grid-cols-[40px_minmax(0,1fr)] gap-x-3 rounded-panel px-3 py-1 transition-[background-color] duration-standard ease-standard motion-reduce:transition-none'
const softHover = 'hover:bg-[color-mix(in_oklab,var(--hover)_60%,transparent)]'
/**
 * The strike is a one pixel line of the text color that draws across, line by line when a title
 * wraps; unchecking wipes it back quickly.
 */
const titleText = (done: boolean) =>
  cn(
    'bg-[linear-gradient(currentColor,currentColor)] bg-position-[0_60%] bg-no-repeat transition-[background-size,color] motion-reduce:transition-none',
    done
      ? 'bg-size-[100%_1px] text-ink-3 delay-[80ms,0s] duration-[var(--duration-considered),var(--duration-standard)] ease-[var(--ease-enter),var(--ease-standard)]'
      : 'bg-size-[0%_1px] duration-[var(--duration-fast),var(--duration-standard)] ease-standard',
  )

function init({
  steps,
  completed,
  hidden,
}: {
  steps: OnboardingStep[]
  completed: string[]
  hidden: boolean
}): State {
  const done = ordered(completed, steps)
  return {
    done,
    settled: done,
    expanded: steps.find((step) => !done.includes(step.id))?.id ?? null,
    pending: [],
    errors: {},
    groupOpen: false,
    hidden,
    message: '',
  }
}

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'check': {
      if (state.done.includes(action.id)) return state
      const done = ordered([...state.done, action.id], action.steps)
      const total = action.steps.length
      return {
        ...state,
        done,
        pending: without(state.pending, action.id),
        errors: omit(state.errors, action.id),
        message:
          done.length === total
            ? `All ${total} steps done.`
            : `${titleOf(action.steps, action.id)} done. ${done.length} of ${total} complete.`,
      }
    }
    case 'uncheck': {
      if (!state.done.includes(action.id)) return state
      const done = without(state.done, action.id)
      return {
        ...state,
        done,
        settled: without(state.settled, action.id),
        expanded: state.expanded ?? action.id,
        message: `${titleOf(action.steps, action.id)} marked as not done. ${done.length} of ${action.steps.length} complete.`,
      }
    }
    case 'settle': {
      if (!state.done.includes(action.id) || state.settled.includes(action.id)) return state
      let expanded = state.expanded
      // The step that just finished hands the open panel to the next unfinished step, wrapping to the top.
      if (expanded === action.id) {
        const order = action.steps.map((step) => step.id),
          start = order.indexOf(action.id)
        expanded =
          order
            .map((_, offset) => order[(start + offset + 1) % order.length])
            .find((id) => !state.done.includes(id!)) ?? null
      }
      return { ...state, settled: ordered([...state.settled, action.id], action.steps), expanded }
    }
    case 'expand':
      return { ...state, expanded: state.expanded === action.id ? null : action.id }
    case 'start':
      return {
        ...state,
        pending: [...without(state.pending, action.id), action.id],
        errors: omit(state.errors, action.id),
      }
    case 'finish':
      return { ...state, pending: without(state.pending, action.id) }
    case 'fail':
      return {
        ...state,
        pending: without(state.pending, action.id),
        errors: { ...state.errors, [action.id]: action.message },
        message: action.message,
      }
    case 'group':
      return { ...state, groupOpen: !state.groupOpen }
    case 'hide':
      return { ...state, hidden: !state.hidden }
  }
}

/**
 * Rows open and close their height on a spring that never overshoots; closing is a little quicker
 * than opening.
 */
const collapse = (reduced: boolean) => ({
  initial: { height: 0, opacity: 0 },
  animate: {
    height: 'auto',
    opacity: 1,
    transition: reduced
      ? { height: { duration: 0 }, opacity: { duration: motionTokens.duration.fast } }
      : {
          height: motionTokens.spring.smooth,
          opacity: { duration: motionTokens.duration.standard, ease: enter, delay: 0.04 },
        },
  },
  exit: {
    height: 0,
    opacity: 0,
    transition: reduced
      ? { duration: 0 }
      : {
          height: motionTokens.spring.snappy,
          opacity: { duration: motionTokens.duration.fast, ease: standard },
        },
  },
})
const rise: Variants = {
  enter: (direction: number) => ({
    opacity: 0,
    y: `${0.3 * direction}em`,
    filter: `blur(${motionTokens.blur.soft}px)`,
  }),
  center: {
    opacity: 1,
    y: '0em',
    filter: 'blur(0px)',
    transition: { duration: motionTokens.duration.standard, ease: enter },
  },
  exit: (direction: number) => ({
    opacity: 0,
    y: `${-0.3 * direction}em`,
    filter: `blur(${motionTokens.blur.subtle}px)`,
    transition: { duration: motionTokens.duration.fast, ease: standard },
  }),
}
const fade: Variants = {
  enter: { opacity: 0 },
  center: { opacity: 1, transition: { duration: motionTokens.duration.fast } },
  exit: { opacity: 0, transition: { duration: motionTokens.duration.instant } },
}
const roll: Variants = {
  enter: (direction: number) => ({
    opacity: 0,
    y: `${0.45 * direction}em`,
    filter: `blur(${motionTokens.blur.subtle}px)`,
  }),
  center: {
    opacity: 1,
    y: '0em',
    filter: 'blur(0px)',
    transition: {
      y: motionTokens.spring.snappy,
      opacity: { duration: motionTokens.duration.fast },
      filter: { duration: motionTokens.duration.fast },
    },
  },
  exit: (direction: number) => ({
    opacity: 0,
    y: `${-0.45 * direction}em`,
    filter: `blur(${motionTokens.blur.subtle}px)`,
    transition: { duration: motionTokens.duration.fast, ease: standard },
  }),
}
const iconSwap = (reduced: boolean) =>
  reduced
    ? {
        initial: { opacity: 0 },
        animate: { opacity: 1, transition: { duration: motionTokens.duration.fast } },
        exit: { opacity: 0, transition: { duration: motionTokens.duration.instant } },
      }
    : {
        initial: { opacity: 0, scale: 0.6, filter: `blur(${motionTokens.blur.subtle}px)` },
        animate: {
          opacity: 1,
          scale: 1,
          filter: 'blur(0px)',
          transition: {
            scale: motionTokens.spring.snappy,
            opacity: { duration: motionTokens.duration.fast, ease: enter },
            filter: { duration: motionTokens.duration.fast, ease: enter },
          },
        },
        exit: {
          opacity: 0,
          scale: 0.6,
          filter: `blur(${motionTokens.blur.subtle}px)`,
          transition: { duration: motionTokens.duration.instant, ease: standard },
        },
      }

/** Every label the slot can show sits invisibly underneath, so a swap never changes the slot's size. */
function SwapText({
  text,
  options,
  reduced,
}: {
  text: string
  options: string[]
  reduced: boolean
}) {
  return (
    <span className="relative inline-grid max-w-full align-top" aria-hidden="true">
      {options.map((option) => (
        <span key={option} className="invisible [grid-area:1/1]">
          {option}
        </span>
      ))}
      <AnimatePresence mode="popLayout" initial={false} custom={1}>
        <motion.span
          key={text}
          className="[grid-area:1/1]"
          custom={1}
          variants={reduced ? fade : rise}
          initial="enter"
          animate="center"
          exit="exit"
        >
          {text}
        </motion.span>
      </AnimatePresence>
    </span>
  )
}

/** Digits turn in the direction the count moved, one column per place value. */
function RollingNumber({ value, reduced }: { value: number; reduced: boolean }) {
  const [track, setTrack] = useState({ value, direction: 1 })
  if (track.value !== value) setTrack({ value, direction: value > track.value ? 1 : -1 })
  const digits = String(value).split('')
  return (
    <span className="inline-flex tabular-nums" aria-hidden="true">
      <AnimatePresence initial={false} custom={track.direction}>
        {digits.map((digit, index) => (
          <motion.span
            key={digits.length - 1 - index}
            className="relative inline-block overflow-x-clip"
            initial={{ width: 0, opacity: 0 }}
            animate={{ width: 'auto', opacity: 1 }}
            exit={{ width: 0, opacity: 0 }}
            transition={
              reduced
                ? { duration: 0 }
                : {
                    width: motionTokens.spring.morph,
                    opacity: { duration: motionTokens.duration.fast },
                  }
            }
          >
            <AnimatePresence mode="popLayout" initial={false} custom={track.direction}>
              <motion.span
                key={digit}
                className="inline-block"
                custom={track.direction}
                variants={reduced ? fade : roll}
                initial="enter"
                animate="center"
                exit="exit"
              >
                {digit}
              </motion.span>
            </AnimatePresence>
          </motion.span>
        ))}
      </AnimatePresence>
    </span>
  )
}

/**
 * The arc fills on a spring as steps are checked; once every step is done a tick draws in its
 * center.
 */
function ProgressRing({ done, total, reduced }: { done: number; total: number; reduced: boolean }) {
  const ratio = total ? done / total : 0
  const complete = total > 0 && done === total
  return (
    <span
      className="relative grid size-10 text-accent"
      role="progressbar"
      aria-label="Setup progress"
      aria-valuemin={0}
      aria-valuemax={total}
      aria-valuenow={done}
      aria-valuetext={`${done} of ${total} steps done`}
    >
      <svg className="size-10 [grid-area:1/1]" viewBox="0 0 40 40" fill="none" aria-hidden="true">
        <circle className="stroke-line" cx="20" cy="20" r="17" strokeWidth={3} />
        <g transform="rotate(-90 20 20)">
          <motion.circle
            className="stroke-accent"
            cx="20"
            cy="20"
            r="17"
            strokeWidth={3}
            strokeLinecap="round"
            initial={false}
            animate={{ pathLength: ratio, opacity: ratio > 0 ? 1 : 0 }}
            transition={
              reduced
                ? { duration: 0 }
                : {
                    pathLength: motionTokens.spring.morph,
                    opacity: { duration: motionTokens.duration.instant },
                  }
            }
          />
        </g>
      </svg>
      <AnimatePresence initial={false}>
        {complete ? (
          <motion.svg
            key="tick"
            className="size-10 [grid-area:1/1]"
            viewBox="0 0 40 40"
            fill="none"
            aria-hidden="true"
            {...iconSwap(reduced)}
          >
            <motion.path
              d="M13.5 20.5 18 25l8.5-9.5"
              stroke="currentColor"
              strokeWidth={2.25}
              strokeLinecap="round"
              strokeLinejoin="round"
              initial={reduced ? false : { pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: motionTokens.duration.standard, ease: enter, delay: 0.12 }}
            />
          </motion.svg>
        ) : null}
      </AnimatePresence>
    </span>
  )
}

/**
 * The fill grows from the center while the tick draws from its short stroke; unchecking retracts
 * both quickly.
 */
function CheckButton({
  checked,
  labelledBy,
  onToggle,
  reduced,
}: {
  checked: boolean
  labelledBy: string
  /** Without it the check only shows the state: the step's title carries it for assistive tech. */
  onToggle?: () => void
  reduced: boolean
}) {
  const quick: Transition = { duration: motionTokens.duration.fast, ease: standard }
  const mark = (
    <span
      className={cn(
        'relative block size-[22px] rounded-full border-[1.5px] bg-surface transition-[border-color,scale] duration-[var(--duration-fast),var(--duration-spring)] ease-[var(--ease-standard),var(--ease-spring)] group-active/check:scale-92 group-active/check:duration-[var(--duration-fast),var(--duration-instant)] group-active/check:ease-standard motion-reduce:transition-none motion-reduce:group-active/check:scale-100',
        checked ? 'border-accent' : 'border-line-strong group-hover/check:border-ink-3',
      )}
      aria-hidden="true"
    >
      <motion.span
        className="absolute inset-[-1.5px] rounded-[inherit] bg-accent"
        initial={false}
        animate={{ scale: checked ? 1 : 0.6, opacity: checked ? 1 : 0 }}
        transition={
          reduced
            ? { duration: 0 }
            : {
                scale: motionTokens.spring.snappy,
                opacity: {
                  duration: checked ? motionTokens.duration.instant : motionTokens.duration.fast,
                },
              }
        }
      />
      <svg className="absolute inset-[-1.5px] size-[22px]" viewBox="0 0 22 22" fill="none">
        <motion.path
          d="M6.75 11.25 9.75 14.25 15.25 8.25"
          stroke="currentColor"
          strokeWidth={1.75}
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={false}
          animate={{ pathLength: checked ? 1 : 0, opacity: checked ? 1 : 0 }}
          transition={
            reduced
              ? { duration: 0 }
              : checked
                ? {
                    pathLength: {
                      duration: motionTokens.duration.standard,
                      ease: enter,
                      delay: 0.05,
                    },
                    opacity: { duration: 0.05, delay: 0.05 },
                  }
                : { pathLength: quick, opacity: quick }
          }
        />
      </svg>
    </span>
  )
  if (!onToggle)
    return (
      <span className="grid size-10 place-items-center text-on-accent" data-check-state="">
        {mark}
      </span>
    )
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-labelledby={labelledBy}
      className="group/check grid size-10 cursor-pointer place-items-center rounded-full border-0 bg-transparent p-0 text-on-accent [-webkit-tap-highlight-color:transparent]"
      data-check=""
      onClick={onToggle}
    >
      {mark}
    </button>
  )
}

function ActionIcon({ state, reduced }: { state: 'idle' | 'pending' | 'done'; reduced: boolean }) {
  const icon: ReactNode =
    state === 'pending' ? (
      <span className="size-3.5 animate-onboarding-checklist-spin rounded-full border-[1.5px] border-current border-r-transparent motion-reduce:animate-none" />
    ) : state === 'done' ? (
      <svg
        width={16}
        height={16}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <motion.path
          d="M5 12.5l4.5 4.5L19 7.5"
          initial={reduced ? false : { pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: motionTokens.duration.standard, ease: enter, delay: 0.05 }}
        />
      </svg>
    ) : (
      <ArrowRight size={16} strokeWidth={1.75} />
    )
  return (
    <span className="grid size-4 place-items-center" aria-hidden="true">
      <AnimatePresence initial={false}>
        <motion.span
          key={state}
          className="grid size-4 place-items-center [grid-area:1/1]"
          {...iconSwap(reduced)}
        >
          {icon}
        </motion.span>
      </AnimatePresence>
    </span>
  )
}

interface StepItemProps {
  step: OnboardingStep
  baseId: string
  done: boolean
  expanded: boolean
  pending: boolean
  error?: string
  reduced: boolean
  /** Left out when the step is not ticked by hand. */
  onToggle?: () => void
  onExpand: () => void
  onRun: () => void
}

function StepItem({
  step,
  baseId,
  done,
  expanded,
  pending,
  error,
  reduced,
  onToggle,
  onExpand,
  onRun,
}: StepItemProps) {
  const present = useIsPresent()
  const titleId = `${baseId}-${step.id}-title`,
    panelId = `${baseId}-${step.id}-panel`
  const actionState = done ? 'done' : pending ? 'pending' : 'idle'
  // A leaving step is inert, so neither Tab nor the arrow keys land on it while it folds away.
  return (
    <motion.li
      className="overflow-hidden"
      data-step={step.id}
      data-done={done || undefined}
      data-current={expanded || undefined}
      data-leaving={present ? undefined : ''}
      inert={!present}
      {...collapse(reduced)}
    >
      <div className={cn(stepRow, expanded ? 'bg-hover' : softHover)}>
        <CheckButton checked={done} labelledBy={titleId} onToggle={onToggle} reduced={reduced} />
        <div className="grid min-w-0">
          <button
            type="button"
            className="flex min-h-10 w-full cursor-pointer items-center rounded-control border-0 bg-transparent p-0 text-left text-(length:--text-sm) leading-body font-medium text-ink [-webkit-tap-highlight-color:transparent]"
            data-title=""
            aria-expanded={expanded}
            aria-controls={panelId}
            onClick={onExpand}
          >
            <span id={titleId} className={titleText(done)}>
              {step.title}
            </span>
            {onToggle ? null : <span className={srOnly}>{done ? '(done)' : '(to do)'}</span>}
          </button>
          <AnimatePresence initial={false}>
            {expanded ? (
              <motion.section
                key="panel"
                id={panelId}
                aria-labelledby={titleId}
                className="overflow-hidden"
                {...collapse(reduced)}
              >
                <div className="px-0 pt-0 pb-3">
                  {step.description ? (
                    <p className="mx-0 -mt-1 mb-0 max-w-[46ch] text-(length:--text-sm) leading-body text-ink-2">
                      {step.description}
                    </p>
                  ) : null}
                  <AnimatePresence initial={false}>
                    {error ? (
                      <motion.div key="error" className="overflow-hidden" {...collapse(reduced)}>
                        <p
                          className="m-0 pt-2 text-(length:--text-sm) leading-body text-red"
                          role="alert"
                        >
                          {error}
                        </p>
                      </motion.div>
                    ) : null}
                  </AnimatePresence>
                  {step.href !== undefined ? (
                    <Button href={step.href} size="sm" className="mt-3 pr-3 pl-4" data-primary="">
                      {step.actionLabel}
                      <ActionIcon state={done ? 'done' : 'idle'} reduced={reduced} />
                    </Button>
                  ) : step.actionLabel ? (
                    <Button
                      type="button"
                      size="sm"
                      className="mt-3 pr-3 pl-4 aria-disabled:not-aria-busy:cursor-default"
                      data-primary=""
                      aria-disabled={actionState !== 'idle' || undefined}
                      aria-busy={pending || undefined}
                      onClick={onRun}
                    >
                      {step.actionLabel}
                      <ActionIcon state={actionState} reduced={reduced} />
                    </Button>
                  ) : null}
                </div>
              </motion.section>
            ) : null}
          </AnimatePresence>
        </div>
      </div>
    </motion.li>
  )
}

function CompletedItem({
  step,
  baseId,
  reduced,
  onToggle,
}: {
  step: OnboardingStep
  baseId: string
  reduced: boolean
  onToggle?: () => void
}) {
  const present = useIsPresent()
  const titleId = `${baseId}-${step.id}-done`
  return (
    <motion.li
      className="overflow-hidden"
      data-completed-step={step.id}
      data-done=""
      inert={!present}
      {...collapse(reduced)}
    >
      <div className={cn(stepRow, softHover)}>
        <CheckButton checked labelledBy={titleId} onToggle={onToggle} reduced={reduced} />
        <span className="flex min-h-10 min-w-0 items-center text-(length:--text-sm) leading-body font-medium">
          <span id={titleId} className={titleText(true)}>
            {step.title}
          </span>
          {onToggle ? null : <span className={srOnly}>(done)</span>}
        </span>
      </div>
    </motion.li>
  )
}

const DEFAULT_DEFAULT_COMPLETED: NonNullable<OnboardingChecklistProps['defaultCompleted']> = []

export function OnboardingChecklist({
  title,
  doneTitle = 'You’re all set',
  steps,
  completed: completedProp,
  defaultCompleted = DEFAULT_DEFAULT_COMPLETED,
  onCompletedChange,
  defaultHidden = false,
  onHiddenChange,
  className,
}: OnboardingChecklistProps) {
  const baseId = useId()
  const hydrated = useHydrated()
  const prefersReduced = useReducedMotion()
  const reduced = hydrated && !!prefersReduced
  const [state, dispatch] = useReducer(
    reducer,
    { steps, completed: completedProp ?? defaultCompleted, hidden: defaultHidden },
    init,
  )
  const controlled = completedProp !== undefined
  const root = useRef<HTMLElement>(null)
  const timers = useRef(new Map<string, ReturnType<typeof setTimeout>>())
  const focusRequest = useRef<'next' | { id: string } | null>(null)
  const reportCompleted = useRef(onCompletedChange)
  const reported = useRef(state.done)
  /** The latest done ids, for an action that resolves after later renders. */
  const latestDone = useRef(state.done)
  /** A step reopened from the completed row while controlled, which takes focus once the app agrees. */
  const reopening = useRef<string | null>(null)

  useEffect(() => {
    reportCompleted.current = onCompletedChange
    latestDone.current = state.done
  })
  // Uncontrolled, every change is reported. Controlled, the app already knows: only requests are reported, from the handlers.
  useEffect(() => {
    if (reported.current === state.done) return
    reported.current = state.done
    if (!controlled) reportCompleted.current?.(state.done)
  }, [state.done, controlled])
  useEffect(() => {
    const pending = timers.current
    return () => pending.forEach(clearTimeout)
  }, [])
  // Focus moves after the commit that mounts its target: the next step's action, or the step reopened from the completed row.
  useEffect(() => {
    const request = focusRequest.current,
      node = root.current
    if (!request || !node) return
    focusRequest.current = null
    let target: HTMLElement | null = null
    if (request === 'next') {
      const next = state.expanded
        ? node.querySelector<HTMLElement>(`[data-step="${state.expanded}"]:not([data-leaving])`)
        : null
      target =
        next?.querySelector<HTMLElement>('[data-primary]') ??
        next?.querySelector<HTMLElement>('[data-title]') ??
        node.querySelector<HTMLElement>('[data-group-toggle]')
    } else
      target = node.querySelector<HTMLElement>(
        `[data-step="${request.id}"]:not([data-leaving]) [data-check]`,
      )
    target?.focus({ preventScroll: true })
  })

  function check(id: string) {
    dispatch({ type: 'check', id, steps })
    if (timers.current.has(id)) return
    timers.current.set(
      id,
      setTimeout(() => {
        timers.current.delete(id)
        if (root.current?.querySelector(`[data-step="${id}"]`)?.contains(document.activeElement))
          focusRequest.current = 'next'
        dispatch({ type: 'settle', id, steps })
      }, SETTLE_MS),
    )
  }

  function uncheck(id: string, fromGroup: boolean) {
    clearTimeout(timers.current.get(id))
    timers.current.delete(id)
    if (fromGroup) focusRequest.current = { id }
    dispatch({ type: 'uncheck', id, steps })
  }

  // Controlled, the list follows `completed` through the same check and uncheck as a tick, so a step done elsewhere still strikes
  // through and folds away.
  const completedKey = completedProp ? ordered(completedProp, steps).join('\n') : null
  useEffect(() => {
    if (completedKey === null) return
    const next = completedKey ? completedKey.split('\n') : []
    for (const id of next) if (!latestDone.current.includes(id)) check(id)
    for (const id of latestDone.current)
      if (!next.includes(id)) uncheck(id, reopening.current === id)
    reopening.current = null
    // check and uncheck read the latest steps through the reducer; the effect runs when the completed ids change.
  }, [completedKey]) // eslint-disable-line react-hooks/exhaustive-deps

  /** Whether a step's check toggles it. */
  const manual = (step: OnboardingStep) => step.manual ?? !controlled

  /** A tick by hand: applied at once, or asked of the app when controlled. */
  function toggle(id: string, fromGroup: boolean) {
    const isDone = state.done.includes(id)
    if (!controlled) {
      if (isDone) uncheck(id, fromGroup)
      else check(id)
      return
    }
    if (isDone && fromGroup) reopening.current = id
    reportCompleted.current?.(
      isDone ? without(state.done, id) : ordered([...state.done, id], steps),
    )
  }

  async function run(step: OnboardingStep) {
    if (!step.onAction || state.pending.includes(step.id) || state.done.includes(step.id)) return
    dispatch({ type: 'start', id: step.id, steps })
    try {
      await step.onAction()
      if (!controlled) check(step.id)
      else {
        dispatch({ type: 'finish', id: step.id })
        const done = latestDone.current
        if (!done.includes(step.id)) reportCompleted.current?.(ordered([...done, step.id], steps))
      }
    } catch (err) {
      dispatch({
        type: 'fail',
        id: step.id,
        message: err instanceof Error && err.message ? err.message : 'That didn’t work. Try again.',
      })
    }
  }

  function toggleHidden() {
    dispatch({ type: 'hide' })
    onHiddenChange?.(!state.hidden)
  }

  /** Up and Down walk the step titles, Home and End jump to the first and last. */
  function navigate(event: KeyboardEvent<HTMLUListElement>) {
    const target = event.target as HTMLElement
    if (
      !target.matches('[data-title]') ||
      !['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)
    )
      return
    const titles = Array.from(
      event.currentTarget.querySelectorAll<HTMLElement>('li:not([data-leaving]) [data-title]'),
    )
    const index = titles.indexOf(target)
    const next =
      event.key === 'Home'
        ? 0
        : event.key === 'End'
          ? titles.length - 1
          : (index + (event.key === 'ArrowDown' ? 1 : -1) + titles.length) % titles.length
    event.preventDefault()
    titles[next]?.focus()
  }

  const total = steps.length,
    doneCount = state.done.length,
    allDone = total > 0 && doneCount === total
  const open = steps.filter((step) => !state.settled.includes(step.id))
  const completed = steps.filter((step) => state.settled.includes(step.id))
  const titleId = `${baseId}-title`,
    bodyId = `${baseId}-body`,
    groupId = `${baseId}-completed`
  const bodyTransition: Transition = reduced
    ? { duration: 0 }
    : state.hidden
      ? {
          height: motionTokens.spring.smooth,
          opacity: { duration: motionTokens.duration.fast, ease: standard },
        }
      : {
          height: motionTokens.spring.smooth,
          opacity: { duration: motionTokens.duration.standard, ease: enter, delay: 0.05 },
        }

  return (
    <section
      ref={root}
      className={cn(
        '@container w-full min-w-0 rounded-surface border border-line bg-surface text-ink',
        className,
      )}
      aria-labelledby={titleId}
      data-complete={allDone || undefined}
      data-hidden={state.hidden || undefined}
    >
      <div className="grid grid-cols-[40px_minmax(0,1fr)_auto] items-center gap-x-3 p-5">
        <ProgressRing done={doneCount} total={total} reduced={reduced} />
        <div className="grid min-w-0 gap-px">
          <h3
            id={titleId}
            className="m-0 font-body text-(length:--text-base) leading-body font-medium tracking-body text-ink"
          >
            <span className={srOnly}>{allDone ? doneTitle : title}</span>
            <SwapText
              text={allDone ? doneTitle : title}
              options={[title, doneTitle]}
              reduced={reduced}
            />
          </h3>
          <p className="m-0 text-(length:--text-sm) leading-body text-ink-3">
            <span className={srOnly}>
              {doneCount} of {total} done
            </span>
            <span className="inline-flex items-baseline" aria-hidden="true">
              <RollingNumber value={doneCount} reduced={reduced} />
              &nbsp;of {total} done
            </span>
          </p>
        </div>
        <button
          type="button"
          className="inline-flex min-h-control-sm cursor-pointer items-center justify-center gap-1 rounded-button border-0 bg-transparent py-0 pr-2.5 pl-3.5 text-(length:--text-sm) font-medium text-ink-2 transition-[background-color,color] duration-fast ease-standard [-webkit-tap-highlight-color:transparent] hover:bg-hover hover:text-ink active:bg-hover active:text-ink motion-reduce:transition-none @max-[380px]:w-control-sm @max-[380px]:p-0"
          aria-expanded={!state.hidden}
          aria-controls={bodyId}
          onClick={toggleHidden}
        >
          <span className="@max-[380px]:hidden">
            <SwapText
              text={state.hidden ? 'Show' : 'Hide'}
              options={['Hide', 'Show']}
              reduced={reduced}
            />
          </span>
          <span className={srOnly}>{state.hidden ? 'Show' : 'Hide'} checklist</span>
          <motion.span
            className="grid place-items-center"
            aria-hidden="true"
            initial={false}
            animate={{ rotate: state.hidden ? 180 : 0 }}
            transition={reduced ? { duration: 0 } : motionTokens.spring.snappy}
          >
            <ChevronUp size={16} strokeWidth={1.75} />
          </motion.span>
        </button>
      </div>
      <motion.div
        id={bodyId}
        className="overflow-hidden"
        initial={false}
        animate={state.hidden ? { height: 0, opacity: 0 } : { height: 'auto', opacity: 1 }}
        transition={bodyTransition}
        inert={state.hidden}
      >
        <div className="border-t border-line p-2">
          {/* oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- delegated arrow-key navigation between the step title buttons */}
          <ul
            className="m-0 list-none p-0"
            aria-label="Steps to do"
            aria-hidden={open.length ? undefined : true}
            onKeyDown={navigate}
          >
            <AnimatePresence initial={false}>
              {open.map((step) => (
                <StepItem
                  key={step.id}
                  step={step}
                  baseId={baseId}
                  done={state.done.includes(step.id)}
                  expanded={state.expanded === step.id}
                  pending={state.pending.includes(step.id)}
                  error={state.errors[step.id]}
                  reduced={reduced}
                  onToggle={manual(step) ? () => toggle(step.id, false) : undefined}
                  onExpand={() => dispatch({ type: 'expand', id: step.id, steps })}
                  onRun={async () => run(step)}
                />
              ))}
            </AnimatePresence>
          </ul>
          <AnimatePresence initial={false}>
            {completed.length ? (
              <motion.div key="completed" className="overflow-hidden" {...collapse(reduced)}>
                <button
                  type="button"
                  className="mt-0.5 grid min-h-11 w-full cursor-pointer grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 rounded-panel border-0 bg-transparent py-0 pr-3 pl-16 text-left text-(length:--text-sm) font-medium text-ink-2 transition-[background-color,color] duration-fast ease-standard [-webkit-tap-highlight-color:transparent] hover:bg-[color-mix(in_oklab,var(--hover)_60%,transparent)] hover:text-ink motion-reduce:transition-none"
                  data-group-toggle=""
                  aria-expanded={state.groupOpen}
                  aria-controls={groupId}
                  onClick={() => dispatch({ type: 'group' })}
                >
                  <span className={srOnly}>{completed.length} completed</span>
                  <span className="inline-flex items-baseline" aria-hidden="true">
                    <RollingNumber value={completed.length} reduced={reduced} />
                    &nbsp;completed
                  </span>
                  <motion.span
                    className="grid place-items-center"
                    aria-hidden="true"
                    initial={false}
                    animate={{ rotate: state.groupOpen ? 0 : 180 }}
                    transition={reduced ? { duration: 0 } : motionTokens.spring.snappy}
                  >
                    <ChevronUp size={16} strokeWidth={1.75} />
                  </motion.span>
                </button>
                <AnimatePresence initial={false}>
                  {state.groupOpen ? (
                    <motion.div
                      key="list"
                      id={groupId}
                      className="overflow-hidden"
                      {...collapse(reduced)}
                    >
                      <ul className="m-0 list-none p-0" aria-label="Completed steps">
                        <AnimatePresence initial={false}>
                          {completed.map((step) => (
                            <CompletedItem
                              key={step.id}
                              step={step}
                              baseId={baseId}
                              reduced={reduced}
                              onToggle={manual(step) ? () => toggle(step.id, true) : undefined}
                            />
                          ))}
                        </AnimatePresence>
                      </ul>
                    </motion.div>
                  ) : null}
                </AnimatePresence>
              </motion.div>
            ) : null}
          </AnimatePresence>
        </div>
      </motion.div>
      <output className={srOnly}>{state.message}</output>
    </section>
  )
}

export default OnboardingChecklist
