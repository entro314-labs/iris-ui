'use client'

import { AnimatePresence, motion, stagger as delayEach, useReducedMotion } from 'motion/react'
import type { Transition, Variants } from 'motion/react'
import { Children, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'

import { motionTokens } from '@/lib/motion-tokens'
import { cn } from '@/lib/utils'

/**
 * How a phrase comes in: `drop` falls in through a short blur, `slide` rolls up from below as in a
 * slot, `flip` turns over on its top edge, `scale` grows in while the old phrase swells away.
 */
export type TextSwapEffect = 'drop' | 'slide' | 'flip' | 'scale'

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
  /** How each phrase comes in and the last one leaves. */
  effect?: TextSwapEffect
  /**
   * Moves a text phrase in pieces, one after another, instead of as one block. Phrases that are not
   * plain strings always move as one block.
   */
  stagger?: 'characters' | 'words'
  /** The element rendered. */
  as?: 'span' | 'p' | 'div' | 'strong' | 'em'
  className?: string
}

const { duration, ease, spring, blur, stagger: step } = motionTokens
const leave: Transition = { duration: duration.exit, ease: [...ease.standard] }

/** The new phrase drops in from above while the old one sinks away, both through a short blur. */
const swap: Variants = {
  enter: { y: '-0.3em', opacity: 0, filter: `blur(${blur.subtle}px)` },
  center: { y: '0em', opacity: 1, filter: 'blur(0px)' },
  exit: {
    y: '0.3em',
    opacity: 0,
    filter: `blur(${blur.subtle}px)`,
    transition: leave,
  },
}
const fade: Variants = {
  enter: { opacity: 0 },
  center: { opacity: 1 },
  exit: { opacity: 0, transition: { duration: duration.fast } },
}
// The flip turns in a shallow 3D space: 480px of perspective keeps a short word from bulging toward the reader.
const depth = { transformPerspective: 480 }
const effects: Record<TextSwapEffect, Variants> = {
  drop: swap,
  slide: {
    enter: { y: '100%', opacity: 0 },
    center: { y: '0%', opacity: 1 },
    exit: { y: '-100%', opacity: 0, transition: leave },
  },
  flip: {
    enter: { rotateX: -90, opacity: 0, ...depth },
    center: { rotateX: 0, opacity: 1, ...depth },
    exit: {
      rotateX: 90,
      opacity: 0,
      ...depth,
      transition: { duration: duration.exit, ease: [...ease.exit] },
    },
  },
  scale: {
    enter: { scale: 0.4, opacity: 0 },
    center: { scale: 1, opacity: 1 },
    exit: { scale: 1.6, opacity: 0, transition: leave },
  },
}
/**
 * Each piece turns about an axis just behind the text, so a flipped letter swings over rather than
 * spinning flat on its centre line.
 */
const flipPiece = 'origin-[50%_50%_-0.45em] backface-hidden'
/**
 * The slide is clipped above and below, with a feather of room so descenders and the fading edges
 * stay visible; the exiting phrase can still overhang sideways while the box narrows.
 */
const slideFrame =
  '-my-(--feather) overflow-x-visible overflow-y-clip mask-[linear-gradient(to_bottom,transparent,#000_var(--feather),#000_calc(100%-var(--feather)),transparent)] mask-no-clip mask-repeat-x py-(--feather) [--feather:.2em]'

/** Splits a phrase into the pieces that move one after another; spaces travel with the words. */
function piecesOf(text: string, by: 'characters' | 'words') {
  return by === 'words' ? text.split(/(\s+)/).filter(Boolean) : Array.from(text)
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
  effect = 'drop',
  stagger,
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

  const phrase = items[index % Math.max(1, count)]
  const variants = reduced ? fade : effects[effect]
  const transition = reduced ? { duration: duration.fast } : spring.smooth
  const pieces =
    stagger && !reduced && typeof phrase === 'string' ? piecesOf(phrase, stagger) : null
  // Keeps the whole run of pieces within about 0.35s, however long the phrase.
  const gap = pieces
    ? Math.min(stagger === 'words' ? step.word : step.char, 0.35 / pieces.length)
    : 0
  const flip = effect === 'flip' && !reduced

  return (
    <span
      className={cn(
        'relative inline-grid align-bottom',
        effect === 'slide' && !reduced && slideFrame,
        className,
      )}
      {...hold}
    >
      {pieces && <span className="sr-only">{phrase}</span>}
      <AnimatePresence initial={false} mode="popLayout">
        {pieces ? (
          <Tag
            key={index}
            aria-hidden="true"
            className="inline-block whitespace-nowrap [grid-area:1/1]"
            initial="enter"
            animate="center"
            exit="exit"
            variants={{
              center: { transition: { delayChildren: delayEach(gap) } },
              exit: { transition: { delayChildren: delayEach(gap) } },
            }}
          >
            {pieces.map((piece, at) => (
              <motion.span
                // oxlint-disable-next-line react/no-array-index-key -- a phrase is fixed while shown; repeated letters need their place
                key={at}
                className={cn('inline-block whitespace-pre', flip && flipPiece)}
                variants={variants}
                transition={transition}
              >
                {piece}
              </motion.span>
            ))}
          </Tag>
        ) : (
          <Tag
            key={index}
            className={cn('inline-block whitespace-nowrap [grid-area:1/1]', flip && flipPiece)}
            variants={variants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={transition}
          >
            {phrase}
          </Tag>
        )}
      </AnimatePresence>
    </span>
  )
}

export default TextSwap
