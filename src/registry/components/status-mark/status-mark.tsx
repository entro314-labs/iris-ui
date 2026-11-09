'use client'

import { animate, motion, useMotionValue, useReducedMotion } from 'motion/react'
import type { Transition } from 'motion/react'
import { useEffect } from 'react'

import { motionTokens } from '@/lib/motion-tokens'
import { cn } from '@/lib/utils'

/** Where a job stands: waiting, running, finished, failed, or stopped before it finished. */
export type StatusMarkStatus = 'pending' | 'running' | 'done' | 'failed' | 'cancelled'

export interface StatusMarkProps {
  status?: StatusMarkStatus
  /**
   * Share done from 0 to 1 while `running`, clamped: the ring fills to it. Leave it out for work of
   * unknown length, and an arc turns instead.
   */
  progress?: number
  /**
   * What screen readers hear, in place of the state word ("In progress, 40%"). Pass `false` when a
   * word beside the mark already says it.
   */
  label?: string | false
  /** Width and height in px. */
  size?: number
  className?: string
}

const { duration, ease, spring } = motionTokens

const words: Record<StatusMarkStatus, string> = {
  pending: 'Pending',
  running: 'In progress',
  done: 'Completed',
  failed: 'Failed',
  cancelled: 'Cancelled',
}
const tones: Record<StatusMarkStatus, string> = {
  pending: 'text-ink-3',
  running: 'text-accent',
  done: 'text-green',
  failed: 'text-red',
  cancelled: 'text-ink-3',
}

/**
 * At rest the ring is eight short dashes. Lengths are shares of the circle (Motion normalises the
 * path to 1), so one dash and its gap make an eighth.
 */
const DASHES = 8
const DASH = 0.3 / DASHES
const GAP = 0.7 / DASHES
/** The share of the circle the turning arc covers while the length of the work is unknown. */
const ARC = 0.68
/** Seconds per turn of the arc: slower than Spinner, so a row of running marks reads as calm. */
const TURN = 1.1
const CHECK = 'M7.5 12.25 10.5 15.25 16.75 8.75'
const CROSS = 'M8.5 8.5 15.5 15.5M15.5 8.5 8.5 15.5'

const morph: Transition = { duration: duration.standard, ease: [...ease.inOut] }
/** Reduced motion: slower than a turn of the arc, so a still mark reads as waiting rather than busy. */
const breathe: Transition = { duration: 1.4, ease: [...ease.inOut], repeat: Infinity }

/**
 * An icon-sized mark for where a job stands. Dashes close into a turning arc when it starts, the
 * arc fills with progress, and the ring closes around a drawn check or cross when it ends.
 */
export function StatusMark({
  status = 'pending',
  progress,
  label,
  size = 20,
  className,
}: StatusMarkProps) {
  const reduced = useReducedMotion() ?? false
  const running = status === 'running'
  const determinate = running && progress !== undefined && Number.isFinite(progress)
  const indeterminate = running && !determinate
  const share = determinate ? Math.min(1, Math.max(0, progress)) : 0
  const closed = status === 'done' || status === 'failed'
  const [length, spacing] = indeterminate
    ? [ARC, 1 - ARC]
    : determinate
      ? [share, 1 - share]
      : closed
        ? [1, 0]
        : [DASH, GAP]

  // How far the pattern has travelled round the ring, in turns.
  const offset = useMotionValue(0)
  useEffect(() => {
    if (reduced) {
      offset.jump(0)
      return
    }
    const from = offset.get()
    if (indeterminate) {
      const spin = animate(offset, [from, from + 1], {
        duration: TURN,
        ease: 'linear',
        repeat: Infinity,
      })
      return () => spin.stop()
    }
    // Rolls on to the next place where the pattern looks as it does at rest: a whole turn for a
    // filling arc, which starts at the top, an eighth for the dashes. Then resets, unseen.
    const unit = determinate ? 1 : 1 / DASHES
    let live = true
    const roll = animate(offset, Math.ceil(from / unit - 1e-6) * unit, spring.snappy)
    void roll.then(() => {
      if (live) offset.jump(0)
    })
    return () => {
      live = false
      roll.stop()
    }
  }, [indeterminate, determinate, reduced, offset])

  const spoken =
    label === undefined
      ? words[status] + (determinate ? `, ${Math.round(share * 100)}%` : '')
      : label
  const show = (mark: 'check' | 'cross') =>
    mark === 'check' ? status === 'done' : status === 'failed' || status === 'cancelled'
  // The check or cross waits for the ring to close, then draws; it erases at once when it goes.
  const draw = (visible: boolean): Transition =>
    reduced
      ? { pathLength: { duration: 0 }, opacity: { duration: duration.fast } }
      : visible
        ? {
            pathLength: {
              delay: duration.instant,
              duration: duration.standard,
              ease: [...ease.enter],
            },
            opacity: { delay: duration.instant, duration: 0 },
          }
        : {
            pathLength: { duration: duration.fast, ease: [...ease.standard] },
            opacity: { delay: duration.fast, duration: 0 },
          }

  return (
    <span
      role={spoken === false ? undefined : 'img'}
      aria-label={spoken === false ? undefined : spoken}
      aria-hidden={spoken === false ? true : undefined}
      data-status={status}
      className={cn(
        'inline-flex flex-none align-middle transition-colors duration-fast ease-standard motion-reduce:transition-none',
        tones[status],
        className,
      )}
      style={{ width: size, height: size }}
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        className="size-full overflow-visible"
        aria-hidden="true"
      >
        <g transform="rotate(-90 12 12)" strokeWidth={2} stroke="currentColor">
          {/* A faint track under a running arc, and a faint fill inside a closed ring. */}
          <motion.circle
            cx={12}
            cy={12}
            r={9}
            fill="currentColor"
            initial={false}
            animate={{ strokeOpacity: running ? 0.18 : 0, fillOpacity: closed ? 0.08 : 0 }}
            transition={{ duration: duration.fast }}
          />
          <motion.circle
            cx={12}
            cy={12}
            r={9}
            strokeLinecap="round"
            style={{ pathOffset: offset }}
            initial={false}
            animate={{
              pathLength: length,
              pathSpacing: spacing,
              opacity: reduced && indeterminate ? [1, 0.45, 1] : 1,
            }}
            transition={{
              default: reduced ? { duration: 0 } : morph,
              opacity: reduced && indeterminate ? breathe : { duration: duration.fast },
            }}
          />
        </g>
        {(['check', 'cross'] as const).map((mark) => (
          <motion.path
            key={mark}
            d={mark === 'check' ? CHECK : CROSS}
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={false}
            animate={{ pathLength: show(mark) ? 1 : 0, opacity: show(mark) ? 1 : 0 }}
            transition={draw(show(mark))}
          />
        ))}
      </svg>
    </span>
  )
}

export default StatusMark
