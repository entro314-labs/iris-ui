'use client'

import { motion, useReducedMotion } from 'motion/react'
import type { Variants } from 'motion/react'
import { useState, useSyncExternalStore } from 'react'

import { motionTokens } from '@/lib/motion-tokens'
import { cn } from '@/lib/utils'

export interface RouteProgressProps {
  /**
   * A route change is under way. The bar creeps while this is true and completes when it turns
   * false.
   */
  pending: boolean
  /** The bar's accessible name while it shows. */
  label?: string
  /**
   * Its `aria-valuetext` while the route loads and as it completes, for an interface not in
   * English.
   */
  valueTexts?: { loading: string; loaded: string }
  /**
   * `fixed` pins the bar to the top of the window; `absolute` to the top of the nearest positioned
   * ancestor.
   */
  position?: 'fixed' | 'absolute'
  className?: string
}

type Phase = 'idle' | 'running' | 'done'

const defaultValueTexts = { loading: 'Loading', loaded: 'Loaded' }

/**
 * It creeps quickly to 40%, then slows toward 85% and waits there; finishing runs it to the end and
 * fades it out.
 */
const creep: Variants = {
  idle: { scaleX: 0, opacity: 0, transition: { duration: 0 } },
  running: {
    scaleX: [0, 0.4, 0.85],
    opacity: 1,
    transition: {
      scaleX: { duration: 2.4, times: [0, 0.3, 1], ease: [...motionTokens.ease.standard] },
      opacity: { duration: 0 },
    },
  },
  done: {
    scaleX: 1,
    opacity: 0,
    transition: {
      scaleX: { duration: motionTokens.duration.fast, ease: [...motionTokens.ease.enter] },
      opacity: {
        duration: motionTokens.duration.standard,
        delay: motionTokens.duration.instant,
        ease: 'linear',
      },
    },
  },
}
/** Reduced motion: a still, full bar while pending, gone at once when it is not. */
const still: Variants = {
  idle: { scaleX: 1, opacity: 0, transition: { duration: 0 } },
  running: { scaleX: 1, opacity: 1, transition: { duration: 0 } },
  done: { scaleX: 1, opacity: 0, transition: { duration: 0 } },
}
const subscribeHydration = () => () => {}

/**
 * A two-pixel bar at the top of the window that shows a route change is under way, so no click
 * looks ignored. It creeps toward 85% while `pending` is true, runs to the end and fades when it
 * turns false, and is hidden while idle. Under reduced motion it is a still bar while pending.
 */
export function RouteProgress({
  pending,
  label = 'Loading the next page',
  valueTexts = defaultValueTexts,
  position = 'fixed',
  className,
}: RouteProgressProps) {
  const prefersReduced = useReducedMotion()
  // Server and first client render agree on full motion; reduced motion applies once hydrated.
  const hydrated = useSyncExternalStore(
    subscribeHydration,
    () => true,
    () => false,
  )
  const reduced = Boolean(hydrated && prefersReduced)
  const [finishing, setFinishing] = useState(false)
  const [wasPending, setWasPending] = useState(pending)
  if (wasPending !== pending) {
    setWasPending(pending)
    setFinishing(!pending && !reduced)
  }
  const phase: Phase = pending ? 'running' : finishing ? 'done' : 'idle'
  const active = phase !== 'idle'

  return (
    <motion.div
      role={active ? 'progressbar' : undefined}
      aria-label={active ? label : undefined}
      aria-valuetext={
        active ? (phase === 'running' ? valueTexts.loading : valueTexts.loaded) : undefined
      }
      aria-hidden={active ? undefined : true}
      className={cn(
        'pointer-events-none inset-x-0 top-0 z-70 h-0.5 origin-left bg-accent',
        position === 'fixed' ? 'fixed' : 'absolute',
        className,
      )}
      variants={reduced ? still : creep}
      initial={false}
      animate={phase}
      onAnimationComplete={(definition) => {
        if (definition === 'done') setFinishing(false)
      }}
    />
  )
}

export default RouteProgress
