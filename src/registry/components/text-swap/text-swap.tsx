'use client'

import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import type { Variants } from 'motion/react'
import { Children, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'

import { motionTokens } from '@/lib/motion-tokens'
import { cn } from '@/lib/utils'

export interface TextSwapProps {
  /** The phrases to cycle through, in order. */
  children: ReactNode
  /** Seconds each phrase stays before the next one comes in. */
  interval?: number
  /** Stops on the current phrase while false. */
  play?: boolean
  /** Holds the current phrase while the pointer is over it or it has focus. */
  pauseOnHover?: boolean
  /** Called with the index of each phrase as it comes in. */
  onIndexChange?: (index: number) => void
  /** The element rendered. */
  as?: 'span' | 'p' | 'div' | 'strong' | 'em'
  className?: string
}

const { duration, ease, spring, blur } = motionTokens

/** The new phrase drops in from above while the old one sinks away, both through a short blur. */
const swap: Variants = {
  enter: { y: '-0.3em', opacity: 0, filter: `blur(${blur.subtle}px)` },
  center: { y: '0em', opacity: 1, filter: 'blur(0px)' },
  exit: {
    y: '0.3em',
    opacity: 0,
    filter: `blur(${blur.subtle}px)`,
    transition: { duration: duration.exit, ease: [...ease.standard] },
  },
}
const fade: Variants = {
  enter: { opacity: 0 },
  center: { opacity: 1 },
  exit: { opacity: 0, transition: { duration: duration.fast } },
}

/**
 * Cycles through a few short phrases in one place, such as the changing word in a headline. The box
 * takes the width of the phrase showing; reduced motion crossfades instead of moving.
 */
export function TextSwap({
  children,
  interval = 2.4,
  play = true,
  pauseOnHover = true,
  onIndexChange,
  as = 'span',
  className,
}: TextSwapProps) {
  const reduced = useReducedMotion() ?? false
  const items = Children.toArray(children)
  const [index, setIndex] = useState(0)
  const [held, setHeld] = useState(false)
  const count = items.length
  const notify = useRef(onIndexChange)
  useEffect(() => {
    notify.current = onIndexChange
  })

  useEffect(() => {
    if (!play || held || count < 2) return
    const timer = window.setInterval(() => {
      setIndex((current) => (current + 1) % count)
    }, interval * 1000)
    return () => window.clearInterval(timer)
  }, [play, held, interval, count])

  // Reported after the swap commits, so the callback runs once per phrase even in Strict Mode.
  const shownIndex = useRef(index)
  useEffect(() => {
    if (shownIndex.current === index) return
    shownIndex.current = index
    notify.current?.(index)
  }, [index])

  const Tag = motion[as]
  const hold = pauseOnHover
    ? {
        onPointerEnter: () => setHeld(true),
        onPointerLeave: () => setHeld(false),
        onFocus: () => setHeld(true),
        onBlur: () => setHeld(false),
      }
    : {}

  return (
    <span className={cn('relative inline-grid align-bottom', className)} {...hold}>
      <AnimatePresence initial={false} mode="popLayout">
        <Tag
          key={index}
          className="inline-block whitespace-nowrap [grid-area:1/1]"
          variants={reduced ? fade : swap}
          initial="enter"
          animate="center"
          exit="exit"
          transition={reduced ? { duration: duration.fast } : spring.smooth}
        >
          {items[index % Math.max(1, count)]}
        </Tag>
      </AnimatePresence>
    </span>
  )
}

export default TextSwap
