'use client'

import { ArrowRight, Check } from 'lucide-react'
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from 'motion/react'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { KeyboardEvent, PointerEvent as ReactPointerEvent } from 'react'

import { haptic } from '@/lib/haptic'
import { motionTokens } from '@/lib/motion-tokens'
import { cn } from '@/lib/utils'
import { Spinner } from '@/registry/components/spinner/spinner'
import { TextShimmer } from '@/registry/components/text-shimmer/text-shimmer'

export interface SlideToConfirmProps {
  /** The instruction and the action, for example "Slide to restore backup". */
  label: string
  /** Shown once the slide completes, for example "Restoring". */
  confirmedLabel?: string
  /**
   * Called once when the handle reaches the end. Return a promise to hold the handle at the end
   * with a spinner until it settles: it resolves into the done state, and a rejection shakes the
   * track, shows `errorLabel` and returns the handle for another try.
   */
  onConfirm: () => void | PromiseLike<unknown>
  /**
   * Shown in place of the instruction while the promise from `onConfirm` runs, for example
   * "Restoring backup". Leave it out to keep only the spinner.
   */
  pendingLabel?: string
  /** Shown after the promise from `onConfirm` rejects; say what to do next. */
  errorLabel?: string
  /** Called with the rejection reason when the promise from `onConfirm` fails. */
  onError?: (reason: unknown) => void
  /**
   * Controls the done state. Set it back to false to reset the track; leave it undefined to let it
   * keep its own state.
   */
  confirmed?: boolean
  /**
   * Returns the handle to the start this many ms after the done state, for a step people repeat.
   * Leave it out to stay done. Ignored while `confirmed` is controlled.
   */
  resetAfter?: number
  /** `accent` fills the handle with the accent; `danger` is for an irreversible action. */
  tone?: 'neutral' | 'accent' | 'danger'
  disabled?: boolean
  className?: string
}

const HANDLE = 44
const PAD = 3
/** Short waits still show the spinner this long, so it never flashes for a frame. */
const MIN_PENDING = 300
/** How long the error label stays before the instruction returns. */
const ERROR_HOLD = 1600
/** A damped side-to-side shake in px, the "no" of a failed step. */
const SHAKE = [0, -5, 5, -3, 3, -1, 0]
/**
 * A press that moves less than this (px) is a tap; a tap nudges the handle this far to show the
 * way.
 */
const TAP_SLOP = 4
const NUDGE = 28
const nudgeOut = [...motionTokens.ease.enter] as [number, number, number, number]
const nudgeBack = [...motionTokens.ease.inOut] as [number, number, number, number]
const { spring, duration } = motionTokens

const handleTones = {
  neutral: 'bg-ink text-page',
  accent: 'bg-accent text-on-accent',
  danger: 'bg-red text-on-status',
} as const

const isThenable = (value: unknown): value is PromiseLike<unknown> =>
  typeof value === 'object' &&
  value !== null &&
  typeof (value as { then?: unknown }).then === 'function'

/** Release speed in px/s over the last 80ms of samples. */
function velocityOf(samples: Array<[number, number]>) {
  const last = samples.at(-1)
  if (!last) return 0
  const first = samples.find((sample) => last[0] - sample[0] <= 80) ?? last
  const elapsed = (last[0] - first[0]) / 1000
  return elapsed > 0 ? (last[1] - first[1]) / elapsed : 0
}

/**
 * A pill track with a handle to drag to its end, for a deliberate step such as restoring a backup
 * or going live. Short of the end it springs back. With the keyboard, ← and → move it and Enter or
 * End completes it.
 */
export function SlideToConfirm({
  label,
  confirmedLabel = 'Done',
  onConfirm,
  pendingLabel,
  errorLabel = 'Failed, slide to retry',
  onError,
  confirmed: confirmedProp,
  resetAfter,
  tone = 'neutral',
  disabled = false,
  className,
}: SlideToConfirmProps) {
  const reduced = useReducedMotion() ?? false
  const track = useRef<HTMLDivElement>(null)
  const [room, setRoom] = useState(0)
  const [inner, setInner] = useState(false)
  const done = confirmedProp ?? inner
  const [phase, setPhase] = useState<'idle' | 'pending' | 'error'>('idle')
  const pending = phase === 'pending'
  const busy = useRef(false)
  const run = useRef(0)
  const errorTimer = useRef(0)
  const [dragging, setDragging] = useState(false)
  const x = useMotionValue(0)
  const shake = useMotionValue(0)
  // Pulling back past the start squashes the handle against the wall instead of stopping it dead.
  const overpull = useMotionValue(0)
  const scaleX = useTransform(overpull, (value) => 1 - Math.min(0.08, Math.max(0, -value) / 110))
  const scaleY = useTransform(scaleX, (value) => 1 / value)
  const start = useRef({ pointer: 0, x: 0, moved: false })
  const samples = useRef<Array<[number, number]>>([])
  // The instruction fades as the handle passes over it; the fill follows the handle.
  const textOpacity = useTransform(x, (value) => (room ? 1 - Math.min(1, value / (room * 0.6)) : 1))
  const fillWidth = useTransform(x, (value) => value + HANDLE)
  const progress = useTransform(x, (value) => (room ? Math.round((value / room) * 100) : 0))
  const [now, setNow] = useState(0)
  useEffect(() => progress.on('change', setNow), [progress])

  useLayoutEffect(() => {
    const node = track.current
    if (!node) return
    const measure = () => setRoom(Math.max(0, node.clientWidth - HANDLE - PAD * 2))
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  // A promise that settles after unmount must not touch the gone track.
  useEffect(
    () => () => {
      run.current += 1
      window.clearTimeout(errorTimer.current)
    },
    [],
  )

  // Done holds the handle at the end; a reset from outside brings it home. A pending step keeps it at the end.
  useEffect(() => {
    if (done) x.jump(room)
    else if (!busy.current) void animate(x, 0, reduced ? { duration: 0 } : spring.smooth)
  }, [done, room, reduced, x])

  // An uncontrolled track rewinds on its own when asked to; the effect above brings the handle home.
  useEffect(() => {
    if (!done || resetAfter === undefined || confirmedProp !== undefined) return
    const timer = window.setTimeout(() => setInner(false), resetAfter)
    return () => window.clearTimeout(timer)
  }, [done, resetAfter, confirmedProp])

  const succeed = () => {
    busy.current = false
    setPhase('idle')
    if (confirmedProp === undefined) setInner(true)
  }
  const fail = (reason: unknown) => {
    busy.current = false
    setPhase('error')
    haptic([20, 60, 20])
    onError?.(reason)
    if (reduced) x.jump(0)
    else {
      void animate(shake, SHAKE, {
        duration: duration.considered,
        ease: [...motionTokens.ease.standard],
      })
      void animate(x, 0, { ...spring.smooth, delay: 0.2 })
    }
    window.clearTimeout(errorTimer.current)
    errorTimer.current = window.setTimeout(() => setPhase('idle'), ERROR_HOLD)
  }

  const complete = () => {
    if (done || busy.current) return
    window.clearTimeout(errorTimer.current)
    void animate(x, room, reduced ? { duration: 0 } : spring.snappy)
    haptic()
    let result: void | PromiseLike<unknown>
    try {
      result = onConfirm()
    } catch (err) {
      fail(err)
      return
    }
    if (!isThenable(result)) {
      setPhase('idle')
      if (confirmedProp === undefined) setInner(true)
      return
    }
    busy.current = true
    setPhase('pending')
    const id = ++run.current
    const startedAt = performance.now()
    const later = (then: () => void) =>
      window.setTimeout(
        () => {
          if (id === run.current) then()
        },
        Math.max(0, MIN_PENDING - (performance.now() - startedAt)),
      )
    void result.then(
      () => later(succeed),
      (err: unknown) => later(() => fail(err)),
    )
  }
  const release = (velocity: number, tapped: boolean) => {
    if (overpull.get() !== 0) void animate(overpull, 0, spring.snappy)
    // A tap shows which way to go: a short nudge toward the end that eases back.
    if (tapped) {
      if (!reduced)
        void animate(x, [x.get(), NUDGE, 0], {
          duration: duration.considered,
          times: [0, 0.35, 1],
          ease: [nudgeOut, nudgeBack],
        })
      return
    }
    if (x.get() >= room - 2) complete()
    // Only a backward throw carries into the return, so the spring never overshoots past the end.
    else
      void animate(
        x,
        0,
        reduced ? { duration: 0 } : { ...spring.smooth, velocity: Math.min(0, velocity) },
      )
  }

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (disabled || done || busy.current || event.button !== 0) return
    window.clearTimeout(errorTimer.current)
    setPhase('idle')
    event.currentTarget.setPointerCapture(event.pointerId)
    x.stop()
    start.current = { pointer: event.clientX, x: x.get(), moved: false }
    samples.current = [[event.timeStamp, x.get()]]
    setDragging(true)
  }
  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!dragging) return
    const delta = event.clientX - start.current.pointer
    if (Math.abs(delta) > TAP_SLOP) start.current.moved = true
    const raw = start.current.x + delta
    const next = Math.min(room, Math.max(0, raw))
    x.set(next)
    if (!reduced) overpull.set(Math.min(0, raw))
    samples.current.push([event.timeStamp, next])
    if (samples.current.length > 12) samples.current.shift()
  }
  const onPointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!dragging) return
    setDragging(false)
    samples.current.push([event.timeStamp, x.get()])
    const cancelled = event.type === 'pointercancel'
    release(cancelled ? 0 : velocityOf(samples.current), !cancelled && !start.current.moved)
  }
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (disabled || done || busy.current) return
    const step = room / 10
    if (event.key === 'Enter' || event.key === 'End') {
      event.preventDefault()
      complete()
    } else if (event.key === 'ArrowRight' || event.key === 'ArrowUp') {
      event.preventDefault()
      const next = Math.min(room, x.get() + step)
      x.set(next)
      if (next >= room) complete()
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowDown' || event.key === 'Home') {
      event.preventDefault()
      x.set(event.key === 'Home' ? 0 : Math.max(0, x.get() - step))
    }
  }

  const failed = phase === 'error'
  // The word that replaces the instruction once the handle has crossed it.
  const status = done
    ? { key: 'done', text: confirmedLabel, tone: 'text-ink' }
    : failed
      ? { key: 'error', text: errorLabel, tone: 'text-red' }
      : pending && pendingLabel
        ? { key: 'pending', text: pendingLabel, tone: 'text-ink-2' }
        : null
  return (
    <motion.div
      ref={track}
      className={cn(
        // The same pill tray as SegmentedControl: hover ground, hairline edge, the handle lifted inside.
        'relative isolate h-[50px] w-full max-w-80 overflow-hidden rounded-button border border-line bg-hover p-[3px] select-none',
        disabled && 'opacity-50',
        className,
      )}
      style={{ x: shake }}
    >
      <motion.span
        aria-hidden="true"
        className="absolute inset-y-[3px] left-[3px] -z-1 rounded-button bg-[color-mix(in_oklab,var(--control-on)_8%,transparent)]"
        style={{ width: fillWidth }}
      />
      <motion.span
        className="pointer-events-none absolute inset-0 grid place-items-center pl-[44px] text-sm font-medium"
        style={{ opacity: status ? 1 : textOpacity }}
      >
        {status ? (
          <motion.span
            key={status.key}
            className={status.tone}
            initial={reduced ? false : { opacity: 0, y: '0.3em' }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: duration.standard }}
          >
            {status.key === 'pending' ? <TextShimmer>{status.text}</TextShimmer> : status.text}
          </motion.span>
        ) : (
          <TextShimmer active={!disabled && !dragging && !pending}>{label}</TextShimmer>
        )}
      </motion.span>
      <motion.div
        role="slider"
        tabIndex={disabled || done ? -1 : 0}
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={done ? 100 : now}
        aria-valuetext={done ? confirmedLabel : `${now}%`}
        aria-disabled={disabled || undefined}
        aria-busy={pending || undefined}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onKeyDown={onKeyDown}
        style={{ x, scaleX, scaleY, originX: 0, width: HANDLE }}
        className={cn(
          'relative grid h-full touch-none place-items-center rounded-button shadow-resting transition-[background-color,color] duration-fast ease-standard motion-reduce:transition-none',
          handleTones[failed ? 'danger' : tone],
          disabled || done || pending
            ? 'cursor-default'
            : dragging
              ? 'cursor-grabbing'
              : 'cursor-grab',
        )}
      >
        {done ? (
          <Check size={18} strokeWidth={2} aria-hidden="true" />
        ) : pending ? (
          <Spinner size="sm" label={false} />
        ) : (
          <ArrowRight size={18} strokeWidth={2} aria-hidden="true" />
        )}
      </motion.div>
      <span className="sr-only" aria-live="polite">
        {pending ? (pendingLabel ?? 'Working') : failed ? errorLabel : done ? confirmedLabel : ''}
      </span>
    </motion.div>
  )
}

export default SlideToConfirm
