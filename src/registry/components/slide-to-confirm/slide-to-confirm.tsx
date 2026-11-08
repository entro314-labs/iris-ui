'use client'

import { ArrowRight, Check } from 'lucide-react'
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from 'motion/react'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { KeyboardEvent, PointerEvent as ReactPointerEvent } from 'react'

import { haptic } from '@/lib/haptic'
import { motionTokens } from '@/lib/motion-tokens'
import { cn } from '@/lib/utils'
import { TextShimmer } from '@/registry/components/text-shimmer/text-shimmer'

export interface SlideToConfirmProps {
  /** The instruction and the action, for example "Slide to restore backup". */
  label: string
  /** Shown once the slide completes, for example "Restoring". */
  confirmedLabel?: string
  /** Called once when the handle reaches the end. */
  onConfirm: () => void
  /**
   * Controls the done state. Set it back to false to reset the track; leave it undefined to let it
   * keep its own state.
   */
  confirmed?: boolean
  /** `accent` fills the handle with the accent; `danger` is for an irreversible action. */
  tone?: 'neutral' | 'accent' | 'danger'
  disabled?: boolean
  className?: string
}

const HANDLE = 44
const PAD = 3
const { spring, duration } = motionTokens

const handleTones = {
  neutral: 'bg-ink text-page',
  accent: 'bg-accent text-on-accent',
  danger: 'bg-red text-on-status',
} as const

/**
 * A pill track with a handle to drag to its end, for a deliberate step such as restoring a backup
 * or going live. Short of the end it springs back. With the keyboard, ← and → move it and Enter or
 * End completes it.
 */
export function SlideToConfirm({
  label,
  confirmedLabel = 'Done',
  onConfirm,
  confirmed: confirmedProp,
  tone = 'neutral',
  disabled = false,
  className,
}: SlideToConfirmProps) {
  const reduced = useReducedMotion() ?? false
  const track = useRef<HTMLDivElement>(null)
  const [room, setRoom] = useState(0)
  const [inner, setInner] = useState(false)
  const done = confirmedProp ?? inner
  const [dragging, setDragging] = useState(false)
  const x = useMotionValue(0)
  const start = useRef({ pointer: 0, x: 0 })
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

  // Done holds the handle at the end; a reset from outside brings it home.
  useEffect(() => {
    if (done) x.jump(room)
    else void animate(x, 0, reduced ? { duration: 0 } : spring.smooth)
  }, [done, room, reduced, x])

  const complete = () => {
    if (done) return
    void animate(x, room, reduced ? { duration: 0 } : spring.snappy)
    haptic()
    if (confirmedProp === undefined) setInner(true)
    onConfirm()
  }
  const release = () => {
    if (x.get() >= room - 2) complete()
    else void animate(x, 0, reduced ? { duration: 0 } : spring.smooth)
  }

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (disabled || done || event.button !== 0) return
    event.currentTarget.setPointerCapture(event.pointerId)
    start.current = { pointer: event.clientX, x: x.get() }
    setDragging(true)
  }
  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!dragging) return
    x.set(Math.min(room, Math.max(0, start.current.x + event.clientX - start.current.pointer)))
  }
  const onPointerUp = () => {
    if (!dragging) return
    setDragging(false)
    release()
  }
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (disabled || done) return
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

  return (
    <div
      ref={track}
      className={cn(
        // The same pill tray as SegmentedControl: hover ground, hairline edge, the handle lifted inside.
        'relative isolate h-[50px] w-full max-w-80 overflow-hidden rounded-button border border-line bg-hover p-[3px] select-none',
        disabled && 'opacity-50',
        className,
      )}
    >
      <motion.span
        aria-hidden="true"
        className="absolute inset-y-[3px] left-[3px] -z-1 rounded-button bg-[color-mix(in_oklab,var(--control-on)_8%,transparent)]"
        style={{ width: fillWidth }}
      />
      <motion.span
        className="pointer-events-none absolute inset-0 grid place-items-center pl-[44px] text-sm font-medium"
        style={{ opacity: done ? 1 : textOpacity }}
      >
        {done ? (
          <motion.span
            key="done"
            className="text-ink"
            initial={reduced ? false : { opacity: 0, y: '0.3em' }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: duration.standard }}
          >
            {confirmedLabel}
          </motion.span>
        ) : (
          <TextShimmer active={!disabled && !dragging}>{label}</TextShimmer>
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
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onKeyDown={onKeyDown}
        style={{ x, width: HANDLE }}
        className={cn(
          'relative grid h-full touch-none place-items-center rounded-button shadow-resting',
          handleTones[tone],
          disabled || done ? 'cursor-default' : dragging ? 'cursor-grabbing' : 'cursor-grab',
        )}
      >
        {done ? (
          <Check size={18} strokeWidth={2} aria-hidden="true" />
        ) : (
          <ArrowRight size={18} strokeWidth={2} aria-hidden="true" />
        )}
      </motion.div>
    </div>
  )
}

export default SlideToConfirm
